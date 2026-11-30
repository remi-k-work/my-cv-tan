// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { isEmployment, partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceIdentity, experienceKeywords, experienceLinks, inlineText } from "@/features/experience/domain/seo";
import {
  breadcrumb,
  collectionNode,
  collectionPartNode,
  contactPointNode,
  educationalOrganizationNode,
  experienceItemNode,
  imageObject,
  personEdge,
  webPageNode,
} from "./nodes";

// types
import type { PageIdentity, Translate, Translation } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperienceSeo } from "@/features/experience/domain/models";
import type { JsonLdNode, JsonLdNodes } from "./models";
import type { PageNodeType } from "./nodes";

// What the article/item graph reads from an experience's SEO identity; the full record is
// assignable, but naming the subset keeps the coupling explicit and drift-free
type ExperienceGraphInput = Pick<ExperienceSeo, "experience" | "preferredLanguage" | "canonical" | "title" | "description" | "screenshot"> & {
  readonly translate: Translate;
};

// The page node (and its trail) every content page leads with
interface PageGraphSpec extends Translation {
  readonly type: PageNodeType;
  readonly url: string;
  readonly name: string;
  readonly description: string;
  readonly mainEntity?: JsonLdNode;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly relatedLinks?: ReadonlyArray<string>;
}

// The static page graph uses the same title, description, canonical and language as every other surface
type LocalizedCopy = Pick<PageIdentity, "title" | "description" | "canonical" | "preferredLanguage"> & {
  readonly translate: Translate;
};

// constants
import { CONTACT_EMAIL, EXPERIENCE_LIST_ID, GLOBAL_SOCIAL_IMAGE, PERSON_ID, PORTFOLIO_LIST_ID } from "@/domain/site";

// Matches the og:image published on static pages so JSON-LD extractors see the same sized asset
const STATIC_PRIMARY_IMAGE = imageObject(GLOBAL_SOCIAL_IMAGE.src, GLOBAL_SOCIAL_IMAGE.width, GLOBAL_SOCIAL_IMAGE.height);

// Builds the page node and its breadcrumb trail from the canonical identity every other surface cites
const pageGraph = ({ type, url, name, description, preferredLanguage, translate, mainEntity, primaryImageOfPage, relatedLinks }: PageGraphSpec): JsonLdNodes => [
  webPageNode({
    type,
    id: url,
    url,
    name,
    description,
    preferredLanguage,
    breadcrumb: true,
    mainEntity,
    primaryImageOfPage,
    relatedLinks,
  }),
  breadcrumb(translate, url, name),
];

const experienceCollection = ({
  id,
  name,
  experiences,
  translation,
}: {
  readonly id: string;
  readonly name: string;
  readonly experiences: ExperienceList;
  readonly translation: Translation;
}): Option.Option<JsonLdNode> =>
  Array.match(experiences, {
    onEmpty: () => Option.none(),
    onNonEmpty: (entries) =>
      Option.some(
        collectionNode({
          id,
          name,
          preferredLanguage: translation.preferredLanguage,
          parts: Array.map(entries, (experience) => {
            // Derive URL and title through the shared identity projection without building unused detail metadata
            const { canonical, title } = experienceIdentity({ experience, ...translation });
            return collectionPartNode(canonical, title);
          }),
        })
      ),
  });

export const experienceCollections = (employment: ExperienceList, projects: ExperienceList, translation: Translation): JsonLdNodes => {
  // One translator for both collection names; each part keeps its own translated headline
  const { translate } = translation;

  return pipe(
    [
      [EXPERIENCE_LIST_ID, translate(msg("Experience")), employment],
      [PORTFOLIO_LIST_ID, translate(msg("Portfolio Projects")), projects],
    ] as const,
    Array.map(([id, name, experiences]) => experienceCollection({ id, name, experiences, translation })),
    Array.getSomes
  );
};

export const schoolSubgraph = (url: string, educationList: EducationList): JsonLdNodes =>
  Array.match(educationList, {
    onEmpty: () => [],
    onNonEmpty: (entries) => {
      const schoolNodes = Array.map(entries, ({ name, info, location }, index) =>
        educationalOrganizationNode({
          id: `${url}#school-${index + 1}`,
          name,
          // Preserve full study fields (e.g. degree/major) instead of truncating at snippet length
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
  preferredLanguage,
  translate,
}: LocalizedCopy & { readonly educationList: EducationList }): JsonLdNodes => {
  const schools = schoolSubgraph(url, educationList);

  return [
    ...pageGraph({
      type: "CollectionPage",
      url,
      name: title,
      description,
      preferredLanguage,
      translate,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
    }),
    ...schools,
  ];
};

export const contactJsonLd = ({ title, description, canonical: url, preferredLanguage, translate }: LocalizedCopy): JsonLdNodes => {
  const contactPointId = `${url}#contact-point`;

  return [
    ...pageGraph({
      type: "ContactPage",
      url,
      name: title,
      description,
      preferredLanguage,
      translate,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
    }),
    personEdge({ contactPoint: { "@id": contactPointId } }),
    contactPointNode(contactPointId, url, CONTACT_EMAIL),
  ];
};

export const experienceJsonLd = ({ experience, preferredLanguage, translate, canonical: url, title, description, screenshot }: ExperienceGraphInput): JsonLdNodes => {
  const { role, company } = experience;
  const employment = isEmployment(experience);
  const itemId = `${url}#${employment ? "organization-role" : "project"}`;

  const image = pipe(
    screenshot,
    Option.map(({ src, width, height }) => imageObject(src, width, height)),
    Option.getOrUndefined
  );

  const keywords = experienceKeywords(experience);
  const links = experienceLinks(experience);
  const repository = Option.getOrUndefined(links.repository);
  // Projects publish gitHubLink on SoftwareSourceCode.codeRepository; employment roles carry no codeRepository so WebPage.relatedLink exposes it
  const relatedSources = employment ? [links.repository, links.live, links.video] : [links.live, links.video];
  const relatedLinks = pipe(relatedSources, Array.getSomes, Array.dedupe);

  const item = experienceItemNode({
    employment,
    id: itemId,
    url,
    role: inlineText(role),
    description,
    preferredLanguage,
    keywords,
    image,
    repository,
  });

  // Organization.member attaches the historical role to its employer without claiming it is current
  const employerNodes: JsonLdNodes = employment
    ? [{ "@type": "Organization", "@id": `${url}#organization`, name: inlineText(company), member: { "@id": itemId } }]
    : [];

  return [
    ...pageGraph({
      type: "WebPage",
      url,
      name: title,
      description,
      preferredLanguage,
      translate,
      // The page's subject is the item node itself; the item carries the role/project identity
      mainEntity: { "@id": itemId },
      // The social cards fall back to the global banner; the page node must name that same image
      primaryImageOfPage: image ?? STATIC_PRIMARY_IMAGE,
      relatedLinks,
    }),
    ...employerNodes,
    item,
  ];
};

export const homeJsonLd = ({
  title,
  description,
  canonical,
  experienceList,
  preferredLanguage,
  translate,
}: LocalizedCopy & { readonly experienceList: ExperienceList }): JsonLdNodes => {
  const [employment, projects] = partitionExperiences(experienceList);
  const collections = experienceCollections(employment, projects, { preferredLanguage, translate });
  const collectionRefs = Array.map(collections, ({ "@id": id }) => ({ "@id": id }));

  return [
    webPageNode({
      type: "ProfilePage",
      // The profile is the home document itself, so it is addressable by the canonical URL every
      // other surface cites, not by a fragment only this graph would know
      id: canonical,
      url: canonical,
      name: title,
      description,
      preferredLanguage,
      mainEntity: { "@id": PERSON_ID },
      primaryImageOfPage: STATIC_PRIMARY_IMAGE,
      // Connect the profile to its collections so parsers need not infer their relationship
      hasPart: collectionRefs,
    }),
    ...collections,
  ];
};
