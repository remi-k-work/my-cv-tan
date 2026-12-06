// services, features, and other libraries
import { Array, HashMap, Option, Predicate, Record } from "effect";

// types
import type { JsonLdNode, JsonLdObject } from "./models";

type NodeKey = string | number;

interface MergeState {
  readonly order: ReadonlyArray<NodeKey>;
  readonly nodes: HashMap.HashMap<NodeKey, JsonLdNode>;
}

const emptyMergeState: MergeState = { order: [], nodes: HashMap.empty<NodeKey, JsonLdNode>() };

// Keeps first-occurrence order and merges shared entities by @id; TanStack owns JSON serialization and safe HTML embedding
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

export const structuredDataGraph = (nodes: ReadonlyArray<JsonLdNode>): JsonLdObject => ({ "@context": "https://schema.org", "@graph": mergeNodes(nodes) });
