// services, features, and other libraries
import { Option, Schema, pipe } from "effect";

const decodeDocument = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Struct({ "@context": Schema.optionalKey(Schema.Unknown), "@graph": Schema.Array(Schema.Record(Schema.String, Schema.Unknown)) }))
);
type JsonLdDocument = { readonly "@context"?: unknown; readonly "@graph"?: ReadonlyArray<Record<string, unknown>> };

const documentOf = (children: string | undefined): Option.Option<JsonLdDocument> => decodeDocument(children ?? "{}");

export const graphOf = (children: string | undefined): ReadonlyArray<Record<string, unknown>> =>
  pipe(
    documentOf(children),
    Option.flatMapNullishOr((document) => document["@graph"]),
    Option.getOrElse<ReadonlyArray<Record<string, unknown>>>(() => [])
  );

export const nodeOf = (graph: ReadonlyArray<Record<string, unknown>>, type: string, idFragment?: string) =>
  graph.find((node) => node["@type"] === type && (idFragment === undefined || String(node["@id"]).endsWith(idFragment)));
