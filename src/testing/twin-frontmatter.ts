// services, features, and other libraries
import { Array, Option, Result, Schema, String, pipe } from "effect";
import { Yaml } from "effect/encoding";

const DELIMITER = "---";
const FrontmatterFacts = Schema.Record(Schema.String, Schema.String);
const decodeFacts = Schema.decodeUnknownSync(FrontmatterFacts);

// The emitted frontmatter is the YAML between the opening delimiter line and the next delimiter line
const twinFrontmatterBlock = (document: string) =>
  pipe(String.split(document, "\n"), (lines) => {
    const opening = pipe(
      Array.head(lines),
      Option.getOrThrowWith(() => new Error("Twin document must start with a --- frontmatter delimiter"))
    );
    if (opening !== DELIMITER) throw new Error("Twin document must start with a --- frontmatter delimiter");
    const closing = pipe(
      Array.findFirstIndex(lines, (line, index) => index > 0 && line === DELIMITER),
      Option.getOrThrowWith(() => new Error("Twin document must close its frontmatter with a --- delimiter"))
    );
    return Array.join(Array.take(Array.drop(lines, 1), closing - 1), "\n");
  });

export const decodeTwinFrontmatter = (document: string) => pipe(twinFrontmatterBlock(document), Yaml.parse, Result.getOrThrow, decodeFacts);
