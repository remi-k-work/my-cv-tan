// tanstack
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// services, features, and other libraries
import { getLocale, initializeGT } from "gt-tanstack-start";
import { loadTranslations } from "@/lib/gt-translations";
import { primeLocalizedCopy } from "@/services/localized-copy";
import { preferredLanguageFromLocale } from "@/domain/helpers";

// constants
import gtConfig from "../gt.config.json";

// No-op reload: without it GT falls back to a full window.location.reload() on locale
// changes; the LangChanger instead invalidates the router to re-run loaders softly
initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

// In the browser the server's loader data is dehydrated and the root loader does not re-run on
// hydration, so the synchronous translate cache would stay empty and every head or heading built
// here would fall back to English; `initializeGT` has just read the locale cookie, which names the
// same language the server negotiated, so prime that language before hydration renders anything
if (typeof window !== "undefined") await primeLocalizedCopy(preferredLanguageFromLocale(getLocale()));

// Intent preloading: hovering/focusing a link starts the route's chunk + loader before the click,
// so navigation resolves from the warm cache (the loaders are cheap local reads)
export const getRouter = () => createRouter({ routeTree, scrollRestoration: true, defaultPreload: "intent" });
