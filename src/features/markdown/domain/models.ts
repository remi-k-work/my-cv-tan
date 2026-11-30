// services, features, and other libraries

// types
import type { PageIdentity } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { StaticPageProjection } from "@/domain/pages";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { BRANDED_TITLE, SITE_NAME } from "@/domain/site";

// A Markdown twin consists of structured frontmatter facts and a markdown body
export interface MarkdownTwin {
  readonly facts: Readonly<Record<string, string>>;
  readonly body: string;
}

// Aggregated documents own discovery links, so embedded twins omit their repeated navigation
export interface TwinOptions {
  readonly includeNavigation?: boolean;
}

interface PageContent {
  readonly experienceList: ExperienceList;
  readonly educationList: EducationList;
}

// The datasets each page's twin actually reads; the contact page reads none, so its content is empty
export interface PageDocumentContent {
  readonly [HOME_PATH]: Pick<PageContent, "experienceList">;
  readonly [EDUCATION_PATH]: Pick<PageContent, "educationList">;
  readonly [CONTACT_PATH]: Record<never, never>;
}

// Every Markdown twin is an English source document: its `lang` fact names the source language
export const twinBaseFacts = (title: string, description: string) =>
  ({
    title: BRANDED_TITLE(title),
    description,
    author: SITE_NAME,
    lang: DEFAULT_LANGUAGE,
  }) as const;

// The identity facts every published twin shares with its HTML head
export const twinIdentity = ({ title, description, canonical }: PageIdentity) => ({
  ...twinBaseFacts(title, description),
  canonical,
});

export const pageFacts = (copy: StaticPageProjection) => ({
  ...twinIdentity(copy),
  type: copy.type,
});
