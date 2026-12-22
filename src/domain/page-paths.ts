// The language-invariant address of every Static page. This is a leaf module, so address-only logic
// can share them without the page projections' Effect and translation dependencies.
export const HOME_PATH = "/" as const;
export const EDUCATION_PATH = "/education" as const;
export const CONTACT_PATH = "/contact" as const;

export const STATIC_PAGE_PATHS = [HOME_PATH, EDUCATION_PATH, CONTACT_PATH] as const;
