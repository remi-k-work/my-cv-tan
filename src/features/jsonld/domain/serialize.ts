// services, features, and other libraries
import { Array, HashMap, Option, Predicate, Record, String, pipe } from "effect";

// types
import type { JsonLdNode, JsonLdObject, JsonLdScript } from "./models";

type NodeKey = string | number;

interface MergeState {
  readonly order: ReadonlyArray<NodeKey>;
  readonly nodes: HashMap.HashMap<NodeKey, JsonLdNode>;
}

// Escapes '<' so serialized content cannot close the HTML script tag
const jsonLdScript = (data: JsonLdObject): JsonLdScript => ({
  type: "application/ld+json",
  children: pipe(JSON.stringify(data), String.replaceAll(/</g, "\\u003C")),
});

const emptyMergeState: MergeState = { order: [], nodes: HashMap.empty<NodeKey, JsonLdNode>() };

// Serialization owns unset-field cleanup, merging, first-occurrence order, and safe HTML embedding
const mergeNodes = (nodes: ReadonlyArray<JsonLdNode>): ReadonlyArray<JsonLdNode> => {
  const { order, nodes: merged } = Array.reduce(nodes, emptyMergeState, (state, node, index) => {
    const defined = Record.filter(node, Predicate.isNotUndefined);
    const id = defined["@id"];
    const key: NodeKey = Predicate.isString(id) ? id : index;

    return Option.match(HashMap.get(state.nodes, key), {
      onNone: () => ({
        order: Array.append(state.order, key),
        nodes: HashMap.set(state.nodes, key, defined),
      }),
      onSome: (previous) => ({
        order: state.order,
        nodes: HashMap.set(state.nodes, key, { ...previous, ...defined }),
      }),
    });
  });

  return Array.getSomes(Array.map(order, (key) => HashMap.get(merged, key)));
};

export const serializeGraph = (nodes: ReadonlyArray<JsonLdNode>) => jsonLdScript({ "@context": "https://schema.org", "@graph": mergeNodes(nodes) });
