// types
import type { PageHead } from "../models";

export const metaOf = (head: PageHead): ReadonlyArray<Record<string, string>> => head.meta.flatMap((tag) => ("content" in tag ? [tag] : []));

export const tagContent = (tags: ReadonlyArray<Record<string, string>>, key: "property" | "name", value: string) =>
  tags.find((tag) => tag[key] === value)?.content;
