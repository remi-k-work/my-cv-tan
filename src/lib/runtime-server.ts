// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { Data } from "@/features/data/services/data";
import { HtmlOutage } from "@/features/data/services/html-outage";
import { Markdown } from "@/features/markdown/services/markdown";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";
import { Translations } from "@/services/translations";
import { DocumentHead } from "@/features/document-head/services/document-head";

const LoggerLayer = Logger.layer([Logger.consolePretty()]);

const BaseLayer = Layer.mergeAll(LoggerLayer, Data.layer, HtmlOutage.layer, Translations.layer);
const MainLayer = Layer.mergeAll(Markdown.layer, DiscoveryDocuments.layer, DocumentHead.layer).pipe(Layer.provideMerge(BaseLayer));

export const RuntimeServer = ManagedRuntime.make(MainLayer);

export type ServerServices = Layer.Success<typeof MainLayer>;
