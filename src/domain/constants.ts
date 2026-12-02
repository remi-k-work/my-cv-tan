// constants
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// The authored description length every SEO snippet builder budgets for
export const META_DESCRIPTION_LENGTH = 160;

// The site's three static page routes, declared beside the schema that resolves them
export const HOME_PATH = "/" as const;
export const EDUCATION_PATH = "/education" as const;
export const CONTACT_PATH = "/contact" as const;

// Content signal defining crawler permissions across robots.txt and HTTP headers
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";
