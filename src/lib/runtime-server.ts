// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { Digest } from "effect/crypto";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { DocumentHead } from "@/features/document-head/services/document-head";

const LoggerLayer = Logger.layer([Logger.consolePretty()]);
const MainLayer = Layer.mergeAll(
  LoggerLayer,
  Digest.layerWebCrypto,
  Data.layer,
  HtmlUnavailableFallback.layer,
  TwinDocuments.layer,
  DiscoveryDocuments.layer,
  DocumentHead.layer
);

export const RuntimeServer = ManagedRuntime.make(MainLayer);
