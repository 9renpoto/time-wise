import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./apps/server/build/index.js" with { type: "cf-worker" };
import settings from "./deployment.json" with { type: "json" };

export default defineConfig({
  worker: {
    name: settings.name,
    entrypoint,
    compatibilityDate: settings.compatibilityDate,
    workersDev: true,
    previewUrls: false,
    observability: { enabled: false },
    env: {
      AUTH_ORIGIN: bindings.text(settings.AUTH_ORIGIN),
      CLIENT_PROFILE_IDS: bindings.text(settings.CLIENT_PROFILE_IDS),
      AUTH_DB: settings.AUTH_DB === null
        ? bindings.d1()
        : bindings.d1({ id: settings.AUTH_DB }),
    },
  },
});
