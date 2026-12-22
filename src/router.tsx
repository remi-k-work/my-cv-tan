// tanstack
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// services, features, and other libraries
import { setupRouterGTIntegration } from "gt-tanstack-start";
import { navigationTransitionTypes } from "@/domain/navigation-direction";

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultViewTransition: { types: navigationTransitionTypes },
  });

  // Resolves each request's locale, loads the committed dictionary before render, and wraps the app in GTProvider
  setupRouterGTIntegration({ router });

  return router;
};
