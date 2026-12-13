// services, features, and other libraries
import { Array, Option, Predicate, Record, pipe } from "effect";
import { msg } from "gt-i18n";
import { experienceKeywords, experienceLinks, partitionExperiences } from "@/features/experience/domain/helpers";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceScreenshot } from "@/features/experience/domain/images";
import { inlineText } from "@/domain/helpers";

// types
import type { ImageFacts, PageIdentity, Localizer, Translate } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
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
// The two overview collection fragments, owned beside the collections that name them
const EXPERIENCE_LIST_ID = `${HOME_URL}#experience-list`;
const PORTFOLIO_LIST_ID = `${HOME_URL}#portfolio-list`;
// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

// Preserve the required identity while omitting optional fields a builder did not publish
const definedEntity = ({ "@id": id, ...fields }: JsonLdEntity): JsonLdEntity => ({ "@id": id, ...Record.filter(fields, Predicate.isNotUndefined) });

// Builders compact their optional fields, so merging only copies entities that share an @id
const mergeEntities = (entities: JsonLdEntities): JsonLdEntities => {
  const merged = new Map<string, JsonLdEntity>();

  for (const entity of entities) {
    const id = entity["@id"];
    const previous = merged.get(id);
    merged.set(id, previous === undefined ? entity : { ...previous, ...entity });
  }

  return [...merged.values()];
};

const imageObject = ({ src, width, height }: Pick<ImageFacts, "src" | "width" | "height">) => ({ "@type": "ImageObject", url: src, width, height }) as const;

// Resolved localizers are runtime-long and finite; retain their invariant site entities beside the translator
const siteEntityCache = new WeakMap<Translate, JsonLdEntities>();

// The site-wide root entities every Structured-data graph merges into
const siteEntities = (translate: Translate): JsonLdEntities => {
  const cached = siteEntityCache.get(translate);
  if (cached !== undefined) return cached;

  const entities: JsonLdEntities = [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: translate(SITE_NAME),
      description: translate(SITE_DESCRIPTION),
      url: HOME_URL,
      inLanguage: SITE_LANGUAGES,
      mainEntity: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: translate(SITE_NAME),
      description: translate(PERSON_DESCRIPTION),
      url: HOME_URL,
      image: imageObject(AVATAR),
      email: CONTACT_EMAIL,
      jobTitle: translate(JOB_TITLE),
      knowsAbout: Array.map(KNOWS_ABOUT, (topic) => translate(topic)),
      knowsLanguage: SITE_LANGUAGES,
      address: POSTAL_ADDRESS,
      homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
      sameAs: SOCIAL_LINKS,
    },
  ];
  siteEntityCache.set(translate, entities);
  return entities;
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

// Extends the site Person without allowing edge data to redirect the shared entity's identity
const personEdge = (fields: JsonLdNode): JsonLdEntity => ({ ...fields, "@type": "Person", "@id": PERSON_ID });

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
    isPartOf: { "@id": WEBSITE_ID },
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
      [EXPERIENCE_LIST_ID, translate(msg("Experience")), employment],
      [PORTFOLIO_LIST_ID, translate(msg("Portfolio Projects")), projects],
    ] as const,
    ([id, name, experiences]) =>
      Array.match(experiences, {
        onEmpty: () => [],
        onNonEmpty: (entries) => [
          {
            "@type": "Collection",
            "@id": id,
            name,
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

const overviewGraph = (identity: PageGraphIdentity, experienceList: ExperienceList): JsonLdEntities => {
  const collections = experienceCollections(identity, experienceList);

  return [
    ...pageEntities({
      ...identity,
      nodeType: "ProfilePage",
      breadcrumb: false,
      mainEntity: { "@id": PERSON_ID },
      hasPart: entityReferences(collections),
    }),
    ...collections,
  ];
};

const educationGraph = (identity: PageGraphIdentity, educationList: EducationList): JsonLdEntities => {
  const schoolEntities: JsonLdEntities = Array.map(educationList, ({ name, info, location }, index) => ({
    "@type": "EducationalOrganization",
    "@id": `${identity.canonical}#school-${index + 1}`,
    name,
    description: inlineText(info),
    address: location,
    alumni: { "@id": PERSON_ID },
  }));
  const schoolReferences = entityReferences(schoolEntities);

  return [
    ...pageEntities({
      ...identity,
      nodeType: "CollectionPage",
      mainEntity: schoolReferences.length === 0 ? undefined : schoolReferences,
    }),
    ...schoolEntities,
    ...(schoolReferences.length === 0 ? [] : [personEdge({ alumniOf: schoolReferences })]),
  ];
};

const contactGraph = (identity: PageGraphIdentity): JsonLdEntities => {
  const contactPointId = `${identity.canonical}#contact-point`;

  return [
    ...pageEntities({
      ...identity,
      nodeType: "ContactPage",
      mainEntity: { "@id": PERSON_ID },
    }),
    personEdge({ contactPoint: { "@id": contactPointId } }),
    {
      "@type": "ContactPoint",
      "@id": contactPointId,
      contactType: "author",
      url: identity.canonical,
      email: CONTACT_EMAIL,
      availableLanguage: SITE_LANGUAGES,
    },
  ];
};

const experienceGraph = (identity: PageGraphIdentity, experience: Experience): JsonLdEntities => {
  const { canonical, description } = identity;
  const { role, company } = experience;
  const employment = experience.kind === "employment";
  const subjectId = `${canonical}#${employment ? "organization-role" : "project"}`;
  const primaryImageId = `${canonical}#primary-image`;
  const primaryImage: JsonLdEntity = {
    ...imageObject(experienceScreenshot(experience.imageName, "a")),
    "@id": primaryImageId,
    caption: experienceImageAlt(identity.title, identity.translate),
  };
  const primaryImageReference = { "@id": primaryImageId } as const;

  const links = experienceLinks(experience);
  const repository = Option.getOrUndefined(links.repository);
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const subject: JsonLdEntity = employment
    ? {
        "@type": "EmployeeRole",
        "@id": subjectId,
        roleName: inlineText(role),
        description,
        member: { "@id": PERSON_ID },
        mainEntityOfPage: { "@id": canonical },
      }
    : definedEntity({
        "@type": repository === undefined ? "CreativeWork" : "SoftwareSourceCode",
        "@id": subjectId,
        name: inlineText(role),
        description,
        image: primaryImageReference,
        url: canonical,
        mainEntityOfPage: { "@id": canonical },
        inLanguage: identity.language,
        creator: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        keywords: Array.join(experienceKeywords(experience), ", "),
        codeRepository: repository,
      });

  const employerEntities: JsonLdEntities = employment
    ? [{ "@type": "Organization", "@id": `${canonical}#organization`, name: inlineText(company), member: { "@id": subjectId } }]
    : [];

  return [
    ...pageEntities({
      ...identity,
      nodeType: "WebPage",
      mainEntity: { "@id": subjectId },
      primaryImageOfPage: primaryImageReference,
      relatedLinks,
    }),
    primaryImage,
    ...employerEntities,
    subject,
  ];
};

const pageContentEntities = (identity: PageGraphIdentity, content: PageContent): JsonLdEntities => {
  switch (content.type) {
    case "overview":
      return overviewGraph(identity, content.experienceList);
    case "education":
      return educationGraph(identity, content.educationList);
    case "contact":
      return contactGraph(identity);
    case "experience":
      return experienceGraph(identity, content.experience);
  }
};

export const pageGraph = (identity: PageGraphIdentity, content: PageContent): JsonLdObject => ({
  "@context": "https://schema.org",
  "@graph": mergeEntities([...siteEntities(identity.translate), ...pageContentEntities(identity, content)]),
});
