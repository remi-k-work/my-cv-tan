// services, features, and other libraries
import { Array, Option, Record, pipe } from "effect";
import { escapeMd, escapeMdInline, mdBody, mdBulletList, mdFact, mdHeading, mdLink, mdQuote, mdTitledSection } from "@/domain/markdown";
import { inlineText } from "@/domain/helpers";
import { experiencePageAddress } from "@/domain/experience-address";
import { experiencePageProjection, experiencePageReference } from "@/features/experience/domain/page-projection";
import { canonicalSourceLink, twinFrontmatter } from "./twin-document";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { Twin } from "./twin-document";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { EXPERIENCE_TWIN_NAVIGATION } from "./twin-document";

// English Twins always own their Source reference; callers may share an address, never negotiated-language metadata
export const buildExperienceTwin = (experience: Experience, address: PageAddress = experiencePageAddress(experience.slug)): Twin => {
  const reference = experiencePageReference(experience, SOURCE_LOCALIZER, address);
  const projection = experiencePageProjection(experience, SOURCE_LOCALIZER, reference);
  const {
    canonical,
    title,
    description,
    screenshot,
    imageAlt,
    startDate,
    endDate,
    keywords: skills,
    links: { repository, live, video },
  } = projection;
  const { role, company, txt, year } = experience;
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

  return {
    facts: {
      ...twinFrontmatter(projection),
      type: experience.kind === "employment" ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      ...(startDate === undefined ? {} : { start_date: startDate }),
      ...(endDate === undefined ? {} : { end_date: endDate }),
      skills: Array.join(skills, ", "),
      ...Record.fromEntries(Array.map(publishedResources, ({ key, url }) => [key, url] as const)),
      image: screenshot.src,
      image_alt: imageAlt,
      image_type: screenshot.mime,
      image_width: `${screenshot.width}`,
      image_height: `${screenshot.height}`,
    },
    body: mdBody([
      mdHeading(1, title),
      mdQuote(description),
      canonicalSourceLink(canonical),
      mdTitledSection("Overview", escapeMd(txt)),
      mdTitledSection("Details", mdBulletList([mdFact("Role", role), mdFact("Company", company), mdFact("Year", year)])),
      mdTitledSection("Skills Used", mdBulletList(Array.map(skills, escapeMdInline))),
      Array.match(publishedResources, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Links", mdBulletList(Array.map(entries, ({ label, url }) => mdLink(label, url)))),
      }),
      EXPERIENCE_TWIN_NAVIGATION,
    ]),
  };
};
