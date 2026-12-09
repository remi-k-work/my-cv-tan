// services, features, and other libraries
import { absoluteUrl } from "./urls";

// The language-invariant address facts shared by every page family and Surface
export interface PageAddress<Path extends string = string> {
  readonly path: Path;
  readonly canonical: string;
  readonly twinPath: string;
  readonly twinUrl: string;
}

// One pairing owns the path-to-URL conversion; family constructors own their path conventions
export const pageAddress = <Path extends string>(path: Path, twinPath: string): PageAddress<Path> => ({
  path,
  canonical: absoluteUrl(path),
  twinPath,
  twinUrl: absoluteUrl(twinPath),
});
