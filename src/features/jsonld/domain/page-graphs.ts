// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experiencePageReference, experienceKeywords, experienceLinks } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
import { breadcrumb, definedNode, experienceNode, imageObject, personEdge } from "./nodes";

// types
import type { Localized, PageIdentity, Localizer } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperiencePageIdentity } from "@/features/experience/domain/models";
import type { JsonLdNode, JsonLdNodes, PageNodeType } from "./models";

type PageGraphIdentity = Localized<Pick<PageIdentity, "title" | "description" | "canonical">>;

interface PageGraphInput extends PageGraphIdentity {
  readonly type: PageNodeType;
  readonly breadcrumb?: boolean;
  readonly mainEntity: JsonLdNode;
  readonly primaryImageOfPage: JsonLdNode;
  readonly hasPart?: JsonLdNodes;
  readonly relatedLinks?: ReadonlyArray<string>;
}

// constants
import { CONTACT_EMAIL, EXPERIENCE_LIST_ID, GLOBAL_SOCIAL_IMAGE, PERSON_ID, PORTFOLIO_LIST_ID, WEBSITE_ID } from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";

// Matches the og:image published on static pages so JSON-LD extractors see the same sized asset
const STATIC_PRIMARY_IMAGE = imageObject(GLOBAL_SOCIAL_IMAGE);

const nonEmptyOrUndefined = <A>(items: ReadonlyArray<A> | undefined): ReadonlyArray<A> | undefined => (items?.length ? items : undefined);

// Builds the page node and its breadcrumb trail from the canonical identity every other surface cites
const pageGraph = ({
  type,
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
}: PageGraphInput): JsonLdNodes => [
  definedNode({
    "@type": type,
    "@id": canonical,
    url: canonical,
    name: title,
    description,
    inLanguage: language,
    isPartOf: { "@id": WEBSITE_ID },
    breadcrumb: trail ? { "@id": `${canonical}#breadcrumb` } : undefined,
    mainEntity,
    primaryImageOfPage,
    hasPart: nonEmptyOrUndefined(hasPart),
    relatedLink: nonEmptyOrUndefined(relatedLinks),
  }),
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
  const collection = (id: string, name: string, experiences: ExperienceList) =>
    Array.match(experiences, {
      onEmpty: () => Option.none(),
      onNonEmpty: (entries) =>
        Option.some({
          "@type": "Collection",
          "@id": id,
          name,
          inLanguage: localizer.language,
          hasPart: Array.map(entries, (experience) => {
            const { canonical, title } = experiencePageReference(experience, localizer);
            return { "@type": "WebPage", "@id": canonical, url: canonical, name: title };
          }),
        }),
    });

  return pipe(
    [
      [EXPERIENCE_LIST_ID, translate(msg("Experience")), employment],
      [PORTFOLIO_LIST_ID, translate(msg("Portfolio Projects")), projects],
    ] as const,
    Array.map(([id, name, experiences]) => collection(id, name, experiences)),
    Array.getSomes
  );
};

const schoolSubgraph = (canonical: string, educationList: EducationList): JsonLdNodes =>
  Array.match(educationList, {
    onEmpty: () => [],
    onNonEmpty: (entries) => {
      const schoolNodes = Array.map(entries, ({ name, info, location }, index) => ({
        "@type": "EducationalOrganization",
        "@id": `${canonical}#school-${index + 1}`,
        name,
        description: inlineText(info),
        address: location,
        alumni: { "@id": PERSON_ID },
      }));

      return [...schoolNodes, personEdge({ alumniOf: Array.map(schoolNodes, ({ "@id": id }) => ({ "@id": id })) })];
    },
  });

export const educationGraph = ({ educationList, ...identity }: PageGraphIdentity & { readonly educationList: EducationList }): JsonLdNodes => [
  ...pageGraph({
    ...identity,
    type: "CollectionPage",
    mainEntity: { "@id": PERSON_ID },
    primaryImageOfPage: STATIC_PRIMARY_IMAGE,
  }),
  ...schoolSubgraph(identity.canonical, educationList),
];

export const contactGraph = (identity: PageGraphIdentity): JsonLdNodes => {
  const contactPointId = `${identity.canonical}#contact-point`;

  return [
    ...pageGraph({
      ...identity,
      type: "ContactPage",
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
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

export const experienceGraph = (
  input: Localized<Pick<ExperiencePageIdentity, "experience" | "canonical" | "title" | "description" | "screenshot">>
): JsonLdNodes => {
  const { experience, canonical, description, screenshot } = input;
  const { role, company } = experience;
  const employment = experience.kind === "employment";
  const subjectId = `${canonical}#${employment ? "organization-role" : "project"}`;
  const image = imageObject(screenshot);

  const keywords = experienceKeywords(experience);
  const links = experienceLinks(experience);
  const repository = Option.getOrUndefined(links.repository);
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const subject = experienceNode({
    kind: experience.kind,
    id: subjectId,
    url: canonical,
    role: inlineText(role),
    description,
    language: input.language,
    keywords,
    image,
    repository,
  });

  const employerNodes: JsonLdNodes = employment
    ? [{ "@type": "Organization", "@id": `${canonical}#organization`, name: inlineText(company), member: { "@id": subjectId } }]
    : [];

  return [
    ...pageGraph({
      ...input,
      type: "WebPage",
      mainEntity: { "@id": subjectId },
      primaryImageOfPage: image,
      relatedLinks,
    }),
    ...employerNodes,
    subject,
  ];
};

export const homeGraph = ({ experienceList, ...identity }: PageGraphIdentity & { readonly experienceList: ExperienceList }): JsonLdNodes => {
  const [employment, projects] = partitionExperiences(experienceList);
  const collections = experienceCollections({ employment, projects, localizer: identity });
  const collectionRefs = Array.map(collections, ({ "@id": id }) => ({ "@id": id }));

  return [
    ...pageGraph({
      ...identity,
      type: "ProfilePage",
      breadcrumb: false,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
      hasPart: collectionRefs,
    }),
    ...collections,
  ];
};
