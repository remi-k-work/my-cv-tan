// tanstack
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// services, features, and other libraries
import { setupRouterGTIntegration } from "gt-tanstack-start";

// Intent preloading: hovering/focusing a link starts the route's chunk + loader before the click,
// so navigation resolves from the warm cache (the loaders are cheap local reads)
export const getRouter = () => {
  const router = createRouter({ routeTree, scrollRestoration: true, defaultPreload: "intent" });

  // Resolves each request's locale, loads the committed dictionary before render, and wraps the app in GTProvider
  setupRouterGTIntegration({ router });

  return router;
};
