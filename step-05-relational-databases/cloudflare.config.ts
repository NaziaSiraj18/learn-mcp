import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-05",
    compatibilityDate: "2026-06-01",
    compatibilityFlags: [
      "nodejs_compat",
    ],
    entrypoint: "src/index.ts",
    observability: {
      enabled: true,
    },
    env: {
      DB: bindings.d1({
        name: "learn-mcp-step-05-auth",
        id: "d5facf93-9ae9-4f5a-8a94-ec6f4b8572d4",
      }),
    },
  },
});
