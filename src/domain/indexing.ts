// Crawler directives shared by HTML metadata and HTTP response headers
export const INDEXABLE_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
export const NOINDEX_FOLLOW = "noindex, follow";

export type RobotsDirective = typeof INDEXABLE_ROBOTS | typeof NOINDEX_FOLLOW;
