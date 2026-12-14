// services, features, and other libraries
import { Array, Option, Predicate, Record, pipe } from "effect";
import { msg } from "gt-i18n";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { inlineText } from "@/domain/helpers";

// types
import type { ImageFacts, PageIdentity, Localizer, Translate } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList, ExperiencePageMetadata } from "@/features/experience/domain/models";
import type { PageContent } from "./page-content";

type JsonLdValue = string | number | boolean | null | JsonLdObject | ReadonlyArray<JsonLdValue>;

export interface JsonLdObject {
  readonly [property: string]: JsonLdValue | undefined;
}

interface JsonLdNode extends JsonLdObject {
  readonly "@type"?: string;
  readonly "@id"?: string;
}

interface JsonLdEntity extends JsonLdNode {
  readonly "@id": string;
}

type JsonLdEntities = ReadonlyArray<JsonLdEntity>;
type SiteEntities = readonly [JsonLdEntity, JsonLdEntity];

interface PageContentGraph {
  readonly entities: JsonLdEntities;
  readonly person?: JsonLdObject;
}

type PageNodeType = "WebPage" | "ContactPage" | "CollectionPage" | "ProfilePage";
type PageGraphIdentity = PageIdentity & Localizer;

interface PageNodeInput extends PageGraphIdentity {
  readonly nodeType: PageNodeType;
  readonly breadcrumb?: boolean;
  readonly mainEntity?: JsonLdNode | ReadonlyArray<JsonLdNode>;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly hasPart?: ReadonlyArray<JsonLdNode>;
  readonly relatedLinks?: ReadonlyArray<string>;
}

// constants
import {
  AVATAR,
  CONTACT_EMAIL,
  HOME_COUNTRY,
  HOME_LOCALITY,
  HOME_LOCATION,
  HOME_URL,
  JOB_TITLE,
  KNOWS_ABOUT,
  PERSON_DESCRIPTION,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
} from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";
import { HOME_PATH, STATIC_PAGES } from "@/domain/pages";

const WEBSITE_ID = `${HOME_URL}#website`;
const PERSON_ID = `${HOME_URL}#person`;
// Cached graphs share immutable references instead of allocating the same site relationships for every page
const WEBSITE_REFERENCE = { "@id": WEBSITE_ID } as const;
const PERSON_REFERENCE = { "@id": PERSON_ID } as const;
// The two overview collection fragments, owned beside the collections that name them
const EXPERIENCE_LIST_ID = `${HOME_URL}#experience-list`;
const PORTFOLIO_LIST_ID = `${HOME_URL}#portfolio-list`;
// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

// Preserve the required identity while omitting optional fields a builder did not publish
const definedEntity = ({ "@id": id, ...fields }: JsonLdEntity): JsonLdEntity => ({ "@id": id, ...Record.filter(fields, Predicate.isNotUndefined) });

const imageObject = ({ src, width, height }: Pick<ImageFacts, "src" | "width" | "height">) => ({ "@type": "ImageObject", url: src, width, height }) as const;
const AVATAR_IMAGE = imageObject(AVATAR);

// Page-specific relationships join the site Person directly instead of allocating a duplicate entity and merging the graph
const buildSiteEntities = (translate: Translate): SiteEntities => {
  const name = translate(SITE_NAME);

  return [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name,
      description: translate(SITE_DESCRIPTION),
      url: HOME_URL,
      inLanguage: SITE_LANGUAGES,
      mainEntity: PERSON_REFERENCE,
      author: PERSON_REFERENCE,
      publisher: PERSON_REFERENCE,
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name,
      description: translate(PERSON_DESCRIPTION),
      url: HOME_URL,
      image: AVATAR_IMAGE,
      email: CONTACT_EMAIL,
      jobTitle: translate(JOB_TITLE),
      knowsAbout: Array.map(KNOWS_ABOUT, (topic) => translate(topic)),
      knowsLanguage: SITE_LANGUAGES,
      address: POSTAL_ADDRESS,
      homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
      sameAs: SOCIAL_LINKS,
    },
  ];
};

const breadcrumb = (translate: Translate, url: string, name: string): JsonLdEntity => ({
  "@type": "BreadcrumbList",
  "@id": `${url}#breadcrumb`,
  itemListElement: [
    { "@type": "ListItem", position: 1, name: translate(STATIC_PAGES[HOME_PATH].label), item: HOME_URL },
    { "@type": "ListItem", position: 2, name, item: url },
  ],
});

const entityReferences = (entities: JsonLdEntities): ReadonlyArray<JsonLdNode> => Array.map(entities, ({ "@id": id }) => ({ "@id": id }));

// Builds the page node and its breadcrumb trail from the canonical identity every other surface cites
const pageEntities = ({
  nodeType,
  canonical,
  title,
  description,
  language,
  translate,
  breadcrumb: trail = true,
  mainEntity,
  primaryImageOfPage,
  hasPart,
  relatedLinks,
}: PageNodeInput): JsonLdEntities => [
  definedEntity({
    "@type": nodeType,
    "@id": canonical,
    url: canonical,
    name: title,
    description,
    inLanguage: language,
    isPartOf: WEBSITE_REFERENCE,
    breadcrumb: trail ? { "@id": `${canonical}#breadcrumb` } : undefined,
    mainEntity,
    primaryImageOfPage,
    hasPart: hasPart?.length ? hasPart : undefined,
    relatedLink: relatedLinks?.length ? relatedLinks : undefined,
  }),
  ...(trail ? [breadcrumb(translate, canonical, title)] : []),
];

const experienceCollections = (localizer: Localizer, experienceList: ExperienceList): JsonLdEntities => {
  const { translate } = localizer;
  const [employment, projects] = partitionExperiences(experienceList);

  return Array.flatMap(
    [
      [EXPERIENCE_LIST_ID, msg("Experience"), employment],
      [PORTFOLIO_LIST_ID, msg("Portfolio Projects"), projects],
    ] as const,
    ([id, name, experiences]) =>
      Array.match(experiences, {
        onEmpty: () => [],
        onNonEmpty: (entries) => [
          {
            "@type": "Collection",
            "@id": id,
            name: translate(name),
            inLanguage: localizer.language,
            hasPart: Array.map(entries, (experience) => {
              const { canonical, title } = experiencePageReference(experience, localizer);
              return { "@type": "WebPage", "@id": canonical, url: canonical, name: title };
            }),
          },
        ],
      })
  );
};

const overviewGraph = (identity: PageGraphIdentity, experienceList: ExperienceList): PageContentGraph => {
  const collections = experienceCollections(identity, experienceList);

  return {
    entities: [
      ...pageEntities({
        ...identity,
        nodeType: "ProfilePage",
        breadcrumb: false,
        mainEntity: PERSON_REFERENCE,
        hasPart: entityReferences(collections),
      }),
      ...collections,
    ],
  };
};

const educationGraph = (identity: PageGraphIdentity, educationList: EducationList): PageContentGraph => {
  const schoolEntities: JsonLdEntities = Array.map(educationList, ({ name, info, location }, index) => ({
    "@type": "EducationalOrganization",
    "@id": `${identity.canonical}#school-${index + 1}`,
    name,
    description: inlineText(info),
    address: location,
    alumni: PERSON_REFERENCE,
  }));
  const schoolReferences = entityReferences(schoolEntities);
  const hasSchools = Array.isReadonlyArrayNonEmpty(schoolReferences);

  return {
    entities: [
      ...pageEntities({
        ...identity,
        nodeType: "CollectionPage",
        mainEntity: hasSchools ? schoolReferences : undefined,
      }),
      ...schoolEntities,
    ],
    person: hasSchools ? { alumniOf: schoolReferences } : undefined,
  };
};

const contactGraph = (identity: PageGraphIdentity): PageContentGraph => {
  const contactPointId = `${identity.canonical}#contact-point`;

  return {
    entities: [
      ...pageEntities({
        ...identity,
        nodeType: "ContactPage",
        mainEntity: PERSON_REFERENCE,
      }),
      {
        "@type": "ContactPoint",
        "@id": contactPointId,
        contactType: "author",
        url: identity.canonical,
        email: CONTACT_EMAIL,
        availableLanguage: SITE_LANGUAGES,
      },
    ],
    person: { contactPoint: { "@id": contactPointId } },
  };
};

const experienceGraph = (identity: PageGraphIdentity, experience: Experience, metadata: ExperiencePageMetadata): PageContentGraph => {
  const { canonical, description } = identity;
  const { role, company } = experience;
  const { screenshot, imageAlt, keywords, links } = metadata;
  const employment = experience.kind === "employment";
  const subjectId = `${canonical}#${employment ? "organization-role" : "project"}`;
  const primaryImageId = `${canonical}#primary-image`;
  const pageReference = { "@id": canonical } as const;
  const subjectReference = { "@id": subjectId } as const;
  const primaryImage: JsonLdEntity = {
    ...imageObject(screenshot),
    "@id": primaryImageId,
    caption: imageAlt,
  };
  const primaryImageReference = { "@id": primaryImageId } as const;

  const repository = Option.getOrUndefined(links.repository);
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const subject: JsonLdEntity = employment
    ? {
        "@type": "EmployeeRole",
        "@id": subjectId,
        roleName: inlineText(role),
        description,
        member: PERSON_REFERENCE,
        mainEntityOfPage: pageReference,
      }
    : definedEntity({
        "@type": repository === undefined ? "CreativeWork" : "SoftwareSourceCode",
        "@id": subjectId,
        name: inlineText(role),
        description,
        image: primaryImageReference,
        url: canonical,
        mainEntityOfPage: pageReference,
        inLanguage: identity.language,
        creator: PERSON_REFERENCE,
        publisher: PERSON_REFERENCE,
        keywords: Array.join(keywords, ", "),
        codeRepository: repository,
      });

  const employerEntities: JsonLdEntities = employment
    ? [{ "@type": "Organization", "@id": `${canonical}#organization`, name: inlineText(company), member: subjectReference }]
    : [];

  return {
    entities: [
      ...pageEntities({
        ...identity,
        nodeType: "WebPage",
        mainEntity: subjectReference,
        primaryImageOfPage: primaryImageReference,
        relatedLinks,
      }),
      primaryImage,
      ...employerEntities,
      subject,
    ],
  };
};

const pageContentGraph = (identity: PageGraphIdentity, content: PageContent, metadata?: ExperiencePageMetadata): PageContentGraph => {
  switch (content.type) {
    case "overview":
      return overviewGraph(identity, content.experienceList);
    case "education":
      return educationGraph(identity, content.educationList);
    case "contact":
      return contactGraph(identity);
    case "experience":
      if (metadata === undefined) throw new Error("Experience graphs require their projected page metadata");
      return experienceGraph(identity, content.experience, metadata);
  }
};

type StaticPageContent = Exclude<PageContent, { readonly type: "experience" }>;
type ExperiencePageContent = Extract<PageContent, { readonly type: "experience" }>;

// One localized builder shares the invariant site entities across every page it projects
export const pageGraph = (localizer: Localizer) => {
  let site: SiteEntities | undefined;

  const siteEntities = (person?: JsonLdObject): JsonLdEntities => {
    const entities = (site ??= buildSiteEntities(localizer.translate));
    if (person === undefined) return entities;

    const [website, basePerson] = entities;
    return [website, { ...basePerson, ...person }];
  };

  function build(identity: PageIdentity, content: StaticPageContent): JsonLdObject;
  function build(identity: PageIdentity, content: ExperiencePageContent, metadata: ExperiencePageMetadata): JsonLdObject;
  function build(identity: PageIdentity, content: PageContent, metadata?: ExperiencePageMetadata): JsonLdObject {
    const { entities, person } = pageContentGraph({ ...identity, translate: localizer.translate }, content, metadata);

    return {
      "@context": "https://schema.org",
      "@graph": [...siteEntities(person), ...entities],
    };
  }

  return build;
};
