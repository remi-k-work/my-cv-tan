// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { experiencePageAddress } from "@/domain/experience-address";
import { inlineText } from "@/domain/helpers";
import { entityReferences, imageObject } from "./json-ld";
import { PERSON_REFERENCE, siteGraph, WEBSITE_REFERENCE } from "./site-graph";

// types
import type { PageIdentity, Localizer, Translate } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperiencePageMetadata } from "@/features/experience/domain/models";
import type { JsonLdEntities, JsonLdEntity, JsonLdNode, JsonLdObject } from "./json-ld";
import type { PageContent } from "./page-content";

interface PageContentGraph {
  readonly entities: JsonLdEntities;
  readonly person?: JsonLdObject;
}

type PageNodeType = "WebPage" | "ContactPage" | "CollectionPage" | "ProfilePage";
type ExperienceGraphIdentity = PageIdentity & ExperiencePageMetadata;

type StaticPageContent = Exclude<PageContent, { readonly type: "experience" }>;
type OverviewPageContent = Extract<PageContent, { readonly type: "overview" }>;
type ExperiencePageContent = Extract<PageContent, { readonly type: "experience" }>;
type PageGraphInput = (StaticPageContent & { readonly identity: PageIdentity }) | (ExperiencePageContent & { readonly identity: ExperienceGraphIdentity });

interface PageNodeInput extends PageIdentity {
  readonly nodeType: PageNodeType;
  readonly breadcrumb?: boolean;
  readonly mainEntity?: JsonLdNode | ReadonlyArray<JsonLdNode>;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly hasPart?: ReadonlyArray<JsonLdNode>;
  readonly relatedLinks?: ReadonlyArray<string>;
}

// constants
import { CONTACT_EMAIL, HOME_URL } from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";
import { HOME_PATH, STATIC_PAGES } from "@/domain/pages";

// The two overview collection fragments, owned beside the collections that name them
const EXPERIENCE_LIST_ID = `${HOME_URL}#experience-list`;
const EXPERIENCE_LIST_NAME = msg("Experience");
const PORTFOLIO_LIST_ID = `${HOME_URL}#portfolio-list`;
const PORTFOLIO_LIST_NAME = msg("Portfolio Projects");

// Builds page nodes without retaining undefined optional fields
const pageEntities = (
  translate: Translate,
  { nodeType, canonical, title, description, language, breadcrumb: trail = true, mainEntity, primaryImageOfPage, hasPart, relatedLinks }: PageNodeInput
): JsonLdEntities => {
  const breadcrumbId = trail ? `${canonical}#breadcrumb` : undefined;
  const page: JsonLdEntity = {
    "@type": nodeType,
    "@id": canonical,
    url: canonical,
    name: title,
    description,
    inLanguage: language,
    isPartOf: WEBSITE_REFERENCE,
    ...(breadcrumbId === undefined ? {} : { breadcrumb: { "@id": breadcrumbId } }),
    ...(mainEntity === undefined ? {} : { mainEntity }),
    ...(primaryImageOfPage === undefined ? {} : { primaryImageOfPage }),
    ...(hasPart?.length ? { hasPart } : {}),
    ...(relatedLinks?.length ? { relatedLink: relatedLinks } : {}),
  };

  if (breadcrumbId === undefined) return [page];

  return [
    page,
    {
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: translate(STATIC_PAGES[HOME_PATH].label), item: HOME_URL },
        { "@type": "ListItem", position: 2, name: title, item: canonical },
      ],
    },
  ];
};

const experienceCollections = (localizer: Localizer, { employment, portfolio }: OverviewPageContent): JsonLdEntities =>
  Array.flatMap(
    [
      [EXPERIENCE_LIST_ID, EXPERIENCE_LIST_NAME, employment],
      [PORTFOLIO_LIST_ID, PORTFOLIO_LIST_NAME, portfolio],
    ] as const,
    ([id, name, experiences]) => {
      const hasPart = Array.map(experiences, (experience): JsonLdEntity => {
        const address = experiencePageAddress(experience.slug);
        const { canonical, title } = experiencePageReference(experience, localizer, address);
        return { "@type": "WebPage", "@id": canonical, url: canonical, name: title };
      });

      return Array.match(hasPart, {
        onEmpty: () => [],
        onNonEmpty: (entries) => [
          {
            "@type": "Collection",
            "@id": id,
            name: localizer.translate(name),
            inLanguage: localizer.language,
            hasPart: entries,
          },
        ],
      });
    }
  );

const overviewGraph = (localizer: Localizer, identity: PageIdentity, content: OverviewPageContent): PageContentGraph => {
  const collections = experienceCollections(localizer, content);

  return {
    entities: [
      ...pageEntities(localizer.translate, {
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

const educationGraph = (localizer: Localizer, identity: PageIdentity, educationList: EducationList): PageContentGraph => {
  const schoolEntities: JsonLdEntities = Array.map(educationList, ({ name, info, location }, index) => ({
    "@type": "EducationalOrganization",
    "@id": `${identity.canonical}#school-${index + 1}`,
    name,
    description: inlineText(info),
    address: location,
    alumni: PERSON_REFERENCE,
  }));
  const schoolReferences = entityReferences(schoolEntities);
  const hasSchools = Array.isReadonlyArrayNonEmpty(schoolEntities);

  return {
    entities: [
      ...pageEntities(localizer.translate, {
        ...identity,
        nodeType: "CollectionPage",
        mainEntity: hasSchools ? schoolReferences : undefined,
      }),
      ...schoolEntities,
    ],
    ...(hasSchools ? { person: { alumniOf: schoolReferences } } : {}),
  };
};

const contactGraph = (localizer: Localizer, identity: PageIdentity): PageContentGraph => {
  const contactPointId = `${identity.canonical}#contact-point`;

  return {
    entities: [
      ...pageEntities(localizer.translate, {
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

const experienceGraph = (localizer: Localizer, identity: ExperienceGraphIdentity, experience: Experience): PageContentGraph => {
  const { canonical, description, screenshot, imageAlt, startDate, endDate, keywords, links } = identity;
  const { role, company } = experience;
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

  const subjectFacts = {
    "@id": subjectId,
    description,
    image: primaryImageReference,
    url: canonical,
    mainEntityOfPage: pageReference,
  } as const;
  const subject: JsonLdEntity = employment
    ? {
        ...subjectFacts,
        "@type": "EmployeeRole",
        roleName: inlineText(role),
        member: PERSON_REFERENCE,
        ...(startDate === undefined ? {} : { startDate }),
        ...(endDate === undefined ? {} : { endDate }),
      }
    : {
        ...subjectFacts,
        "@type": repository === undefined ? "CreativeWork" : "SoftwareSourceCode",
        name: inlineText(role),
        inLanguage: identity.language,
        creator: PERSON_REFERENCE,
        publisher: PERSON_REFERENCE,
        keywords,
        ...(repository === undefined ? {} : { codeRepository: repository }),
      };

  const employerEntities: JsonLdEntities = employment
    ? [{ "@type": "Organization", "@id": `${canonical}#organization`, name: inlineText(company), member: subjectReference }]
    : [];

  return {
    entities: [
      ...pageEntities(localizer.translate, {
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

const pageContentGraph = (localizer: Localizer, input: PageGraphInput): PageContentGraph => {
  switch (input.type) {
    case "overview":
      return overviewGraph(localizer, input.identity, input);
    case "education":
      return educationGraph(localizer, input.identity, input.educationList);
    case "contact":
      return contactGraph(localizer, input.identity);
    case "experience":
      return experienceGraph(localizer, input.identity, input.experience);
  }
};

export const pageGraph = (localizer: Localizer, input: PageGraphInput) => {
  const { entities, person } = pageContentGraph(localizer, input);

  return {
    "@context": "https://schema.org",
    "@graph": [...siteGraph(localizer.translate, person), ...entities],
  };
};
