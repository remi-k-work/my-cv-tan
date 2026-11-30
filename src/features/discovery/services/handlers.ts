// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { Robots } from "./robots";
import { Sitemap } from "./sitemap";
import { LlmsTxt } from "./llms";

export const robotsHandler = documentRoute(() => Robots.use((robots) => robots.document));
export const sitemapHandler = documentRoute(() => Sitemap.use((sitemap) => sitemap.document));

// Discovery documents are language-independent and never carry visitor cookies
export const llmsTxtHandler = documentRoute(() => LlmsTxt.use((llms) => llms.document));
