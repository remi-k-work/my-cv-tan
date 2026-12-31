// services, features, and other libraries
import { cn } from "@/lib/utils";

// Shared Paragraph geometry, measure, and alignment; the two surfaces differ deliberately in wrap
// style: static Manuscript optimizes the settled rag with text-pretty, while animated Typewriter
// keeps greedy text-wrap so the grid sizer's typed prefix stays stable on every frame
const PARAGRAPH_BASE_CLASS = cn("mx-auto max-w-[35ch] text-left sm:max-w-prose sm:text-center");
export const MANUSCRIPT_PARAGRAPH_CLASS = cn(PARAGRAPH_BASE_CLASS, "text-pretty");
export const TYPEWRITER_PARAGRAPH_CLASS = cn(PARAGRAPH_BASE_CLASS, "text-wrap");
