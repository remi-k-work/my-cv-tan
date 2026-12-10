// services, features, and other libraries
import { Array, Option, Predicate, Result, pipe } from "effect";
import { msg } from "gt-i18n";
import { experienceKeywords, experienceLinks, partitionExperiences } from "@/features/experience/domain/helpers";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { experienceImageAlt } from "@/features/experience/domain/images";
import { inlineText } from "@/domain/helpers";
import { imageObject } from "./structured-data";

// types
import type { ImageFacts, Localized, PageContentByType, PageIdentity, Localizer, Translate } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { JsonLdNode, JsonLdNodes } from "./structured-data";

type PageNodeType = "WebPage" | "ContactPage" | "CollectionPage" | "ProfilePage";
type PageGraphIdentity = Localized<Pick<PageIdentity, "title" | "description" | "canonical">>;

interface PageNodeInput extends PageGraphIdentity {
  readonly nodeType: PageNodeType;
  readonly breadcrumb?: boolean;
  readonly mainEntity: JsonLdNode;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly hasPart?: JsonLdNodes;
  readonly relatedLinks?: ReadonlyArray<string>;
}

export type PageGraphContent = PageContentByType<{
  readonly overview: { readonly experienceList: ExperienceList };
  readonly education: { readonly educationList: EducationList };
  readonly contact: Record<never, never>;
  readonly experience: { readonly experience: Experience; readonly screenshot: ImageFacts };
}>;

// constants
import { CONTACT_EMAIL, EXPERIENCE_LIST_ID, HOME_URL, PERSON_ID, PORTFOLIO_LIST_ID, WEBSITE_ID } from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";
import { HOME_PATH, STATIC_PAGES } from "@/domain/pages";

const breadcrumb = (translate: Translate, url: string, name: string): JsonLdNode => ({
  "@type": "BreadcrumbList",
  "@id": `${url}#breadcrumb`,
  itemListElement: [
    { "@type": "ListItem", position: 1, name: translate(STATIC_PAGES[HOME_PATH].label), item: HOME_URL },
    { "@type": "ListItem", position: 2, name, item: url },
  ],
});

// Extends the site Person without allowing edge data to redirect the shared entity's identity
const personEdge = (fields: JsonLdNode): JsonLdNode => ({ ...fields, "@type": "Person", "@id": PERSON_ID });

// Builds the page node and its breadcrumb trail from the canonical identity every other surface cites
const pageNodes = ({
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
}: PageNodeInput): JsonLdNodes => [
  {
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
  },
  ...(trail ? [breadcrumb(translate, canonical, title)] : []),
];

const experienceCollections = ({
  employment,
  projects,
  localizer,
}: {
  readonly employment: ExperienceList;
  readonly projects: ExperienceList;
  readonly localizer: Localizer;
}): JsonLdNodes => {
  const { translate } = localizer;

  return pipe(
    [
      [EXPERIENCE_LIST_ID, translate(msg("Experience")), employment],
      [PORTFOLIO_LIST_ID, translate(msg("Portfolio Projects")), projects],
    ] as const,
    Array.filterMap(([id, name, experiences]) =>
      Array.match(experiences, {
        onEmpty: () => Result.failVoid,
        onNonEmpty: (entries) =>
          Result.succeed({
            "@type": "Collection",
            "@id": id,
            name,
            inLanguage: localizer.language,
            hasPart: Array.map(entries, (experience) => {
              const { canonical, title } = experiencePageReference(experience, localizer);
              return { "@type": "WebPage", "@id": canonical, url: canonical, name: title };
            }),
          }),
      })
    )
  );
};

const overviewGraph = (identity: PageGraphIdentity, experienceList: ExperienceList): JsonLdNodes => {
  const [employment, projects] = partitionExperiences(experienceList);
  const collections = experienceCollections({ employment, projects, localizer: identity });
  const collectionRefs = Array.map(collections, ({ "@id": id }) => ({ "@id": id }));

  return [
    ...pageNodes({
      ...identity,
      nodeType: "ProfilePage",
      breadcrumb: false,
      mainEntity: { "@id": PERSON_ID },
      hasPart: collectionRefs,
    }),
    ...collections,
  ];
};

const educationGraph = (identity: PageGraphIdentity, educationList: EducationList): JsonLdNodes => [
  ...pageNodes({
    ...identity,
    nodeType: "CollectionPage",
    mainEntity: { "@id": PERSON_ID },
  }),
  ...Array.match(educationList, {
    onEmpty: () => [],
    onNonEmpty: (entries) => {
      const schoolNodes = Array.map(entries, ({ name, info, location }, index) => ({
        "@type": "EducationalOrganization",
        "@id": `${identity.canonical}#school-${index + 1}`,
        name,
        description: inlineText(info),
        address: location,
        alumni: { "@id": PERSON_ID },
      }));

      return [...schoolNodes, personEdge({ alumniOf: Array.map(schoolNodes, ({ "@id": id }) => ({ "@id": id })) })];
    },
  }),
];

const contactGraph = (identity: PageGraphIdentity): JsonLdNodes => {
  const contactPointId = `${identity.canonical}#contact-point`;

  return [
    ...pageNodes({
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
      availableLanguage: [...SITE_LANGUAGES],
    },
  ];
};

const experienceGraph = (identity: PageGraphIdentity, experience: Experience, screenshot: ImageFacts): JsonLdNodes => {
  const { canonical, description } = identity;
  const { role, company } = experience;
  const employment = experience.kind === "employment";
  const subjectId = `${canonical}#${employment ? "organization-role" : "project"}`;
  const image = { ...imageObject(screenshot), caption: experienceImageAlt(identity.title, identity.translate) };

  const links = experienceLinks(experience);
  const repository = Option.getOrUndefined(links.repository);
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const subject: JsonLdNode = employment
    ? {
        // Schema.org's Role pattern uses member on both sides to qualify the Organization/Person relationship.
        // EmployeeRole stays date-free because the dataset has no structured start/end facts.
        "@type": "EmployeeRole",
        "@id": subjectId,
        roleName: inlineText(role),
        description,
        member: { "@id": PERSON_ID },
        mainEntityOfPage: { "@id": canonical },
      }
    : {
        "@type": Predicate.isUndefined(repository) ? "CreativeWork" : "SoftwareSourceCode",
        "@id": subjectId,
        name: inlineText(role),
        description,
        image,
        url: canonical,
        mainEntityOfPage: { "@id": canonical },
        inLanguage: identity.language,
        creator: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        keywords: Array.join(experienceKeywords(experience), ", "),
        codeRepository: repository,
      };

  const employerNodes: JsonLdNodes = employment
    ? [{ "@type": "Organization", "@id": `${canonical}#organization`, name: inlineText(company), member: { "@id": subjectId } }]
    : [];

  return [
    ...pageNodes({
      ...identity,
      nodeType: "WebPage",
      mainEntity: { "@id": subjectId },
      primaryImageOfPage: image,
      relatedLinks,
    }),
    ...employerNodes,
    subject,
  ];
};

export const pageGraph = ({ identity, content }: { readonly identity: Localized<PageIdentity>; readonly content: PageGraphContent }): JsonLdNodes => {
  switch (content.type) {
    case "overview":
      return overviewGraph(identity, content.experienceList);
    case "education":
      return educationGraph(identity, content.educationList);
    case "contact":
      return contactGraph(identity);
    case "experience":
      return experienceGraph(identity, content.experience, content.screenshot);
  }
};
