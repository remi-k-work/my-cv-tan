// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceIdentity, experienceKeywords, experienceLinks } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
import {
  breadcrumb,
  collectionNode,
  collectionPartNode,
  contactPointNode,
  educationalOrganizationNode,
  experienceNode,
  imageObject,
  personEdge,
  webPageNode,
} from "./nodes";

// types
import type { Localized, PageIdentity, Localizer } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperiencePageIdentity } from "@/features/experience/domain/models";
import type { JsonLdNode, JsonLdNodes, PageNodeType } from "./models";

// The page node (and its trail) every content page leads with
interface PageGraphSpec extends Localizer {
  readonly type: PageNodeType;
  readonly url: string;
  readonly name: string;
  readonly description: string;
  readonly breadcrumb?: boolean;
  readonly mainEntity?: JsonLdNode;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly hasPart?: JsonLdNodes;
  readonly relatedLinks?: ReadonlyArray<string>;
}

// The identity facts every static page graph names; the page node and its trail are built from them
type PageGraphIdentity = Localized<Pick<PageIdentity, "title" | "description" | "canonical">>;

// constants
import { CONTACT_EMAIL, EXPERIENCE_LIST_ID, GLOBAL_SOCIAL_IMAGE, PERSON_ID, PORTFOLIO_LIST_ID } from "@/domain/site";

// Matches the og:image published on static pages so JSON-LD extractors see the same sized asset
const STATIC_PRIMARY_IMAGE = imageObject(GLOBAL_SOCIAL_IMAGE);

// Builds the page node and its breadcrumb trail from the canonical identity every other surface cites
const pageGraph = ({
  type,
  url,
  name,
  description,
  language,
  translate,
  breadcrumb: trail = true,
  mainEntity,
  primaryImageOfPage,
  hasPart,
  relatedLinks,
}: PageGraphSpec): JsonLdNodes => [
  webPageNode({
    type,
    id: url,
    url,
    name,
    description,
    language,
    breadcrumb: trail,
    mainEntity,
    primaryImageOfPage,
    hasPart,
    relatedLinks,
  }),
  ...(trail ? [breadcrumb(translate, url, name)] : []),
];

const experienceCollection = ({
  id,
  name,
  experiences,
  localizer,
}: {
  readonly id: string;
  readonly name: string;
  readonly experiences: ExperienceList;
  readonly localizer: Localizer;
}): Option.Option<JsonLdNode> =>
  Array.match(experiences, {
    onEmpty: () => Option.none(),
    onNonEmpty: (entries) =>
      Option.some(
        collectionNode({
          id,
          name,
          language: localizer.language,
          parts: Array.map(entries, (experience) => {
            const { canonical, title } = experienceIdentity(experience, localizer);
            return collectionPartNode(canonical, title);
          }),
        })
      ),
  });

export const experienceCollections = ({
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
    Array.map(([id, name, experiences]) => experienceCollection({ id, name, experiences, localizer })),
    Array.getSomes
  );
};

// Schools as organizations plus the one person edge that connects them, empty when there are none
const schoolSubgraph = (url: string, educationList: EducationList): JsonLdNodes =>
  Array.match(educationList, {
    onEmpty: () => [],
    onNonEmpty: (entries) => {
      const schoolNodes = Array.map(entries, ({ name, info, location }, index) =>
        educationalOrganizationNode({
          id: `${url}#school-${index + 1}`,
          name,
          description: inlineText(info),
          address: location,
        })
      );

      return [...schoolNodes, personEdge({ alumniOf: Array.map(schoolNodes, ({ "@id": id }) => ({ "@id": id })) })];
    },
  });

export const educationJsonLd = ({
  title,
  description,
  canonical: url,
  educationList,
  language,
  translate,
}: PageGraphIdentity & { readonly educationList: EducationList }): JsonLdNodes => [
  ...pageGraph({
    type: "CollectionPage",
    url,
    name: title,
    description,
    language,
    translate,
    mainEntity: { "@id": PERSON_ID },
    primaryImageOfPage: STATIC_PRIMARY_IMAGE,
  }),
  ...schoolSubgraph(url, educationList),
];

export const contactJsonLd = ({ title, description, canonical: url, language, translate }: PageGraphIdentity): JsonLdNodes => {
  const contactPointId = `${url}#contact-point`;

  return [
    ...pageGraph({
      type: "ContactPage",
      url,
      name: title,
      description,
      language,
      translate,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
    }),
    personEdge({ contactPoint: { "@id": contactPointId } }),
    contactPointNode(contactPointId, url, CONTACT_EMAIL),
  ];
};

export const experienceJsonLd = ({
  experience,
  language,
  translate,
  canonical: url,
  title,
  description,
  screenshot,
}: Localized<Pick<ExperiencePageIdentity, "experience" | "canonical" | "title" | "description" | "screenshot">>): JsonLdNodes => {
  const { role, company } = experience;
  const employment = experience.kind === "employment";
  const subjectId = `${url}#${employment ? "organization-role" : "project"}`;
  const image = Option.isSome(screenshot) ? imageObject(screenshot.value) : undefined;

  const keywords = experienceKeywords(experience);
  const links = experienceLinks(experience);
  const repository = Option.getOrUndefined(links.repository);
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const subject = experienceNode({
    kind: experience.kind,
    id: subjectId,
    url,
    role: inlineText(role),
    description,
    language,
    keywords,
    image,
    repository,
  });

  const employerNodes: JsonLdNodes = employment
    ? [{ "@type": "Organization", "@id": `${url}#organization`, name: inlineText(company), member: { "@id": subjectId } }]
    : [];

  return [
    ...pageGraph({
      type: "WebPage",
      url,
      name: title,
      description,
      language,
      translate,
      mainEntity: { "@id": subjectId },
      primaryImageOfPage: image ?? STATIC_PRIMARY_IMAGE,
      relatedLinks,
    }),
    ...employerNodes,
    subject,
  ];
};

export const homeJsonLd = ({
  title,
  description,
  canonical,
  experienceList,
  language,
  translate,
}: PageGraphIdentity & { readonly experienceList: ExperienceList }): JsonLdNodes => {
  const [employment, projects] = partitionExperiences(experienceList);
  const collections = experienceCollections({ employment, projects, localizer: { language, translate } });
  const collectionRefs = Array.map(collections, ({ "@id": id }) => ({ "@id": id }));

  return [
    ...pageGraph({
      type: "ProfilePage",
      url: canonical,
      name: title,
      description,
      language,
      translate,
      breadcrumb: false,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
      hasPart: collectionRefs,
    }),
    ...collections,
  ];
};
