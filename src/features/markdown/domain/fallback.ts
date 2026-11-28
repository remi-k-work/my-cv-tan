// services, features, and other libraries
import { Option } from "effect";
import { experiencePath } from "@/domain/urls";
import { deadEndEscapeLine } from "./twin-nav";
import { twinBaseFacts } from "./models";
import { mdBody, mdDocument, mdHeading } from "./format";
import { escapeMd, escapeMdInline } from "./escape";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { NOT_FOUND_COPY } from "@/domain/site";

interface NotFoundMdInput {
  readonly slug: Option.Option<string>;
}

interface NotFoundCopy {
  readonly address: string;
  readonly missingAddress: string;
  readonly slug: (slug: string) => string;
  readonly missingPath: (path: string) => string;
}

// 404 prose belongs to the English source document, so it never depends on the visitor's locale
const NOT_FOUND_PROSE = {
  en: {
    address: "No page for this address.",
    missingAddress: "No Markdown document exists for this address.",
    slug: (slug) => `No page for slug "${slug}".`,
    missingPath: (path) => `No Markdown document exists for ${path}.`,
  },
  pl: {
    address: "Nie znaleziono strony dla tego adresu.",
    missingAddress: "Dokument Markdown dla tego adresu nie istnieje.",
    slug: (slug) => `Nie znaleziono strony dla identyfikatora "${slug}".`,
    missingPath: (path) => `Dokument Markdown dla adresu ${path} nie istnieje.`,
  },
} as const satisfies Record<string, NotFoundCopy>;

const detailOf = (slug: Option.Option<string>) => Option.map(slug, (value) => ({ slug: value, path: escapeMdInline(experiencePath(value)) }));

export const buildNotFoundMd = ({ slug }: NotFoundMdInput) => {
  const { title } = NOT_FOUND_COPY[DEFAULT_LANGUAGE];
  const copy = NOT_FOUND_PROSE[DEFAULT_LANGUAGE];
  const { description, missing } = Option.match(detailOf(slug), {
    onNone: () => ({ description: copy.address, missing: copy.missingAddress }),
    onSome: ({ slug, path }) => ({ description: copy.slug(slug), missing: copy.missingPath(path) }),
  });

  return {
    facts: twinBaseFacts(title, description),
    body: mdBody([mdHeading(1, title), missing, deadEndEscapeLine()]),
  };
};

export const unavailableMarkdownBody = () =>
  mdDocument([mdHeading(1, "Content temporarily unavailable"), escapeMd("The required portfolio content could not be loaded. Please try again shortly.")]);
