import type { PageContent } from "../page-content";
import type { PageLoaderData } from "../route-matches";

type Assert<Condition extends true> = Condition;
type CodecAccepts<Content extends PageContent> = Assert<Content extends PageLoaderData ? true : false>;

// Route heads constrain real loader output to PageContent; each arm must also pass the shallow indexing codec
export type OverviewContentPassesCodec = CodecAccepts<Extract<PageContent, { readonly type: "overview" }>>;
export type EducationContentPassesCodec = CodecAccepts<Extract<PageContent, { readonly type: "education" }>>;
export type ContactContentPassesCodec = CodecAccepts<Extract<PageContent, { readonly type: "contact" }>>;
export type ExperienceContentPassesCodec = CodecAccepts<Extract<PageContent, { readonly type: "experience" }>>;
