import { runRouteHead } from "../../run-head";
import { pageHead } from "../page-head";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// @ts-expect-error overview content cannot carry an Experience Page address
export const mismatchedPageHead = pageHead({ type: "overview", experienceList: [], address: experiencePageAddress("sample-role") }, SOURCE_LOCALIZER);

export const mismatchedRouteHead = runRouteHead({
  page: { type: "overview", experienceList: [] },
  // @ts-expect-error overview content cannot carry the contact Static page address
  address: staticPageAddress("/contact"),
  matches: [{ status: "success" }],
});
