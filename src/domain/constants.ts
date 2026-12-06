// constants
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// The site's three static page routes, declared beside the schema that resolves them
export const HOME_PATH = "/" as const;
export const EDUCATION_PATH = "/education" as const;
export const CONTACT_PATH = "/contact" as const;

// Open Graph's widely supported large-card dimensions, shared by global and experience images
export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 } as const;

// Crawler directives shared by HTML metadata and HTTP response headers
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";
export const INDEXABLE_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
export const NOINDEX_FOLLOW = "noindex, follow";
