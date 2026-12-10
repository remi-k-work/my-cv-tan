import { assert, it } from "@effect/vitest";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, HOME_TITLE, HOME_URL, SITE_DESCRIPTION, SITE_NAME } from "@/domain/site";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { HOME_PATH, staticPageAddress } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { headTitle } from "@/testing/head";
import { pageHead } from "../page-head";

const GLOBAL_IMAGE_ALT = "Portfolio collage showing web development skills and project screenshots";

it("a static page publishes its complete social card and machine-readable links", () => {
  const head = pageHead({ type: "overview", experienceList: [], address: staticPageAddress(HOME_PATH), ...SOURCE_LOCALIZER });
  const meta = Object.fromEntries(
    head.meta.flatMap((tag) => {
      if ("name" in tag) return [[tag.name, tag.content]];
      if ("property" in tag) return [[tag.property, tag.content]];
      return [];
    })
  );

  assert.deepStrictEqual(meta, {
    description: SITE_DESCRIPTION,
    robots: INDEXABLE_ROBOTS,
    "og:title": HOME_TITLE,
    "og:description": SITE_DESCRIPTION,
    "og:image": GLOBAL_SOCIAL_IMAGE.src,
    "og:image:alt": GLOBAL_IMAGE_ALT,
    "og:image:type": GLOBAL_SOCIAL_IMAGE.mime,
    "og:image:width": `${GLOBAL_SOCIAL_IMAGE.width}`,
    "og:image:height": `${GLOBAL_SOCIAL_IMAGE.height}`,
    "og:type": "website",
    "og:url": HOME_URL,
    "og:site_name": SITE_NAME,
    "og:locale": "en_US",
    "og:locale:alternate": "pl_PL",
    "twitter:card": "summary_large_image",
    "twitter:image": GLOBAL_SOCIAL_IMAGE.src,
    "twitter:image:alt": GLOBAL_IMAGE_ALT,
  });
  assert.strictEqual(headTitle(head), BRANDED_TITLE(HOME_TITLE));
  assert.deepStrictEqual(head.links, [
    { rel: "canonical", href: HOME_URL },
    { rel: "alternate", type: "text/markdown", href: `${HOME_URL}index.md` },
  ]);
  assert.strictEqual(head.meta.filter((tag) => "script:ld+json" in tag).length, 1);
});
