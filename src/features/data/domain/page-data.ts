// services, features, and other libraries
import { Struct } from "effect";

// types
import type { Effect, Option } from "effect";
import type { SiteLanguage } from "@/domain/language";
import type { PageReadKey, PageReads } from "./page-reads";

// The deferred form of PageReads; RPC errors replace the server errors
export type PageData<E = never> = {
  readonly [K in keyof PageReads]: Effect.Effect<Option.Option<PageReads[K]>, E>;
};

// A loader source builder must provide one reader for every declared Page read
type PageReaders = {
  readonly [K in PageReadKey]: (language: SiteLanguage) => Effect.Effect<Option.Option<PageReads[K]>>;
};

type PageReadClient<E> = {
  readonly [K in PageReadKey]: (...args: Array<never>) => Effect.Effect<Option.Option<PageReads[K]>, E>;
};

interface PageReaderToSource extends Struct.Lambda {
  <A>(self: (language: SiteLanguage) => A): A;
  readonly "~lambda.out": this["~lambda.in"] extends (language: SiteLanguage) => infer A ? A : never;
}

interface PageClientReaderToSource extends Struct.Lambda {
  <A>(self: (...args: Array<never>) => A): A;
  readonly "~lambda.out": this["~lambda.in"] extends (...args: Array<never>) => infer A ? A : never;
}

// Maps every declared Page read to the server Data reader bound to the resolved language
export const deriveServerPageData = (readers: PageReaders, language: SiteLanguage): PageData =>
  Struct.map(
    readers,
    Struct.lambda<PageReaderToSource>((read) => read(language))
  );

// Maps every declared Page read to the matching lazy client data RPC member
export const deriveClientPageData = <E>(client: PageReadClient<E>): PageData<E> =>
  Struct.map(
    client,
    Struct.lambda<PageClientReaderToSource>((read) => read())
  );
