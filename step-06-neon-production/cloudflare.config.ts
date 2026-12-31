import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-06",
    compatibilityDate: "2026-12-23",
    compatibilityFlags: [
      "nodejs_compat",
    ],
    entrypoint: "src/index.ts",
    observability: {
      enabled: true,
    },
    env: {
      DB: bindings.d1({
        name: "learn-mcp-step-06-auth",
        id: "5bbb617d-d587-499f-a09c-4277f6df00c2",
      }),
    },
  },
});