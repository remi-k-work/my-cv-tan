import "@/assets/styles/globals.css";

// tanstack
import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { getLocale, getTranslationsSnapshot, useGT } from "gt-tanstack-start";
import { rootHead } from "@/features/document-head/domain/root-head";
import { headLanguage, headRobots } from "@/features/document-head/domain/route-head";
import { documentHeaders } from "@/lib/http-response";
import { primeLocalizedCopy } from "@/services/localized-copy";
import { preferredLanguageFromLocale } from "@/domain/helpers";

// components
import { GTProvider } from "gt-tanstack-start";
import { AtomRegistryProvider } from "@/ui/atom-registry-provider";
import { Toastify } from "@/ui/toastify";
import { Header } from "@/ui/header";
import { Skills } from "@/ui/skills";
import { NotFoundPage } from "@/ui/not-found-page";

// assets
// Only the two weights the design uses (regular body copy + semibold accents); the full
// barrel would emit @font-face rules and font files for all nine weights
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/600.css";

// types
import type { ReactNode } from "react";

export const Route = createRootRoute({
  head: ({ matches }) => rootHead(matches),
  notFoundComponent: NotFoundPage,
  // The HTML document carries the same reuse signal and AI-index advertisements as the
  // Markdown twins, the indexes and robots.txt, so a crawler reading only the response headers
  // — never the <head> or the discovery documents — still learns the site's ingestion policy
  // Content-Language names the locale the root loader just negotiated, so the HTTP signal, the
  // <html lang> attribute below and the JSON-LD inLanguage fields all resolve to one value
  headers: ({ matches }) => documentHeaders(headLanguage(matches), headRobots(matches)),
  loader: async () => {
    const locale = getLocale();
    const preferredLanguage = preferredLanguageFromLocale(locale);
    // Load the dictionary GTProvider hydrates with, then bind the synchronous translate that the
    // head and JSON-LD builders read from; both resolve against the same committed dictionary, so
    // priming here guarantees no `head()` can observe an unprimed language on this navigation
    const translations = await getTranslationsSnapshot(locale);
    await primeLocalizedCopy(preferredLanguage);
    return { locale, preferredLanguage, translations } as const;
  },
  component: RootComponent,
  shellComponent: RootDocument,
});

function RootComponent() {
  const gt = useGT();

  return (
    <div
      className={cn(
        "isolate grid grid-cols-[1fr] grid-rows-[11rem_1fr_7rem] [grid-template-areas:'header''main''skills']",
        "lg:grid-cols-[11rem_1rem_1fr_1rem] lg:grid-rows-[7rem_1fr] lg:[grid-template-areas:'skills_header_header_header''skills_._main_.']"
      )}
    >
      {/* First focusable element in the layout, so keyboard users can bypass the nav and skills rail */}
      <a href="#main-content" className="skip-link">
        {gt("Skip to Main Content")}
      </a>
      <Header />
      <Skills />
      <main id="main-content" tabIndex={-1} className="overflow-clip [grid-area:main]">
        <Outlet />
      </main>
    </div>
  );
}

// The html document shell; the router streams the route components into it
function RootDocument({ children }: { children: ReactNode }) {
  const { locale, preferredLanguage, translations } = Route.useLoaderData();

  return (
    // `lang` names the same normalized language the JSON-LD inLanguage fields and the Markdown
    // twins' frontmatter publish, so a crawler reading either language signal resolves the same
    // value instead of reconciling the GT locale ("en-US") against the schema.org code ("en")
    <html lang={preferredLanguage} translate="no">
      <head>
        <HeadContent />
      </head>
      <body className="relative font-outfit antialiased">
        <GTProvider locale={locale} translations={translations}>
          <AtomRegistryProvider>
            <Toastify>{children}</Toastify>
          </AtomRegistryProvider>
        </GTProvider>
        <Scripts />
      </body>
    </html>
  );
}
