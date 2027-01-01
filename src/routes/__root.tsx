import "@/assets/styles/globals.css";

// tanstack
import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { getLocale, useGT } from "gt-tanstack-start";
import { runRootHead, runRouteMatchState } from "@/features/document-head/run-head";
import { negotiatedHtmlHeaders } from "@/lib/http/headers";
import { preferredLanguageFromLocale } from "@/domain/language";

// components
import { AtomRegistryProvider } from "@/ui/atom-registry-provider";
import { Toastify } from "@/ui/toastify";
import { Header } from "@/ui/header";
import { Skills } from "@/ui/skills";
import { NotFoundPage } from "@/ui/not-found-page";

// assets
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/600.css";

// types
import type { ReactNode } from "react";

// The root layout is persistent chrome that re-renders with every navigation, so its fully static
// grid class set is merged once at module scope instead of re-running tailwind-merge on every render
const ROOT_GRID_CLASSES = cn(
  "isolate grid grid-cols-[1fr] grid-rows-[11rem_1fr_7rem] [grid-template-areas:'header''main''skills']",
  "lg:grid-cols-[11rem_1rem_1fr_1rem] lg:grid-rows-[7rem_1fr] lg:[grid-template-areas:'skills_header_header_header''skills_._main_.']"
);

export const Route = createRootRoute({
  head: ({ matches }) => runRootHead(matches),
  notFoundComponent: NotFoundPage,
  headers: async ({ matches }) => {
    const { language, indexable } = await runRouteMatchState(matches);
    return negotiatedHtmlHeaders(language, indexable);
  },
  // Route state, response headers, and the document shell only need the negotiated site language;
  // the router integration owns loading and providing the translations
  loader: () => ({ language: preferredLanguageFromLocale(getLocale()) }) as const,
  component: RootComponent,
  shellComponent: RootDocument,
});

function RootComponent() {
  const t = useGT();

  return (
    <div className={ROOT_GRID_CLASSES}>
      <a href="#main-content" className="skip-link">
        {t`Skip to Main Content`}
      </a>
      <Header />
      <Skills />
      {/* The page region: the view-transition participant that cross-fades between pages while the chrome stays live */}
      <main id="main-content" tabIndex={-1} className="overflow-clip [grid-area:main] [view-transition-name:page]">
        <Outlet />
      </main>
    </div>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  const { language } = Route.useLoaderData();

  return (
    <html lang={language} translate="no">
      <head>
        <HeadContent />
      </head>
      <body className="relative font-outfit antialiased">
        <AtomRegistryProvider>
          <Toastify>{children}</Toastify>
        </AtomRegistryProvider>
        <Scripts />
      </body>
    </html>
  );
}
