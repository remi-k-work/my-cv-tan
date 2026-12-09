// services, features, and other libraries
import { Array, Option, Record, pipe } from "effect";
import { experienceKeywords, experienceLinks } from "@/features/experience/domain/helpers";
import { experienceImageAlt } from "@/features/experience/domain/images";
import { inlineText } from "@/domain/helpers";
import { escapeMd, escapeMdInline, mdBody, mdBulletList, mdFact, mdHeading, mdLink, mdQuote, mdTitledSection } from "@/domain/markdown";
import { canonicalSourceLink, twinIdentity } from "./document";

// types
import type { ExperiencePageProjection } from "@/features/experience/domain/models";
import type { Twin } from "./document";

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { EXPERIENCE_TWIN_NAVIGATION } from "./document";

const twinImageFacts = ({ src, mime, width, height }: ExperiencePageProjection["screenshot"], title: string) => ({
  image: src,
  image_alt: experienceImageAlt(title, SOURCE_LOCALIZER.translate),
  image_type: mime,
  image_width: `${width}`,
  image_height: `${height}`,
});

export const buildExperienceTwin = (projection: ExperiencePageProjection): Twin => {
  const { experience, canonical, title, description } = projection;
  const { role, company, txt, year } = experience;
  const skills = experienceKeywords(experience);
  const { repository, live, video } = experienceLinks(experience);

  const resources = [
    ["repository", "GitHub Repo", repository],
    ["live", "Live Link", live],
    ["video", "Watch Video", video],
  ] as const;

  const publishedResources = pipe(
    resources,
    Array.map(([key, label, href]) => Option.map(href, (url) => ({ key, label, url }))),
    Array.getSomes
  );
  const links = Array.map(publishedResources, ({ label, url }) => mdLink(label, url));

  return {
    facts: {
      ...twinIdentity(projection),
      type: experience.kind === "employment" ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      skills: Array.join(skills, ", "),
      ...Record.fromEntries(Array.map(publishedResources, ({ key, url }) => [key, url] as const)),
      ...twinImageFacts(projection.screenshot, title),
    },
    body: mdBody([
      mdHeading(1, title),
      mdQuote(description),
      canonicalSourceLink(canonical),
      mdTitledSection("Overview", escapeMd(txt)),
      mdTitledSection("Details", mdBulletList([mdFact("Role", role), mdFact("Company", company), mdFact("Year", year)])),
      mdTitledSection("Skills Used", mdBulletList(Array.map(skills, escapeMdInline))),
      Array.match(links, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Links", mdBulletList(entries)),
      }),
      EXPERIENCE_TWIN_NAVIGATION,
    ]),
  };
};
