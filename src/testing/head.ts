// types
import type { PageHead } from "@/features/document-head/domain/models";

export const headTitle = (head: PageHead) => head.meta.find((tag) => "title" in tag)?.title;

export const metaContent = (head: PageHead, key: "property" | "name", value: string) => {
  const tag = head.meta.find(
    (candidate) =>
      (key === "name" && "name" in candidate && candidate.name === value) || (key === "property" && "property" in candidate && candidate.property === value)
  );
  return tag !== undefined && "content" in tag ? tag.content : undefined;
};
