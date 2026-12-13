import "@/assets/styles/globals.css";

// tanstack
import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { getLocale, getTranslationsSnapshot, useGT, GTProvider } from "gt-tanstack-start";
import { runRootHead } from "@/features/document-head/run-head";
import { routeMatchState } from "@/features/document-head/domain/route-matches";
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

export const Route = createRootRoute({
  head: ({ matches }) => runRootHead(matches),
  notFoundComponent: NotFoundPage,
  headers: ({ matches }) => {
    const { language, robots } = routeMatchState(matches);
    return negotiatedHtmlHeaders(language, robots);
  },
  loader: async () => {
    const locale = getLocale();
    const language = preferredLanguageFromLocale(locale);
    const translations = await getTranslationsSnapshot(locale);
    return { locale, language, translations } as const;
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

function RootDocument({ children }: { children: ReactNode }) {
  const { locale, language, translations } = Route.useLoaderData();

  return (
    <html lang={language} translate="no">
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
