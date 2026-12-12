import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "@tanstack/react-start/server-entry" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "my-cv-v4-tan",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    workersDev: false,
    previewUrls: true,
    env: {
      EMAILJS_PUB_KEY: bindings.secret(),
      EMAILJS_PRI_KEY: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
    },
    observability: {
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: false,
        headSamplingRate: 1,
        persist: true,
      },
    },
  },
});
