import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "learn-mcp-step-04",
		compatibilityDate: "2026-12-16",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "src/index.ts",
		observability: {
			enabled: true,
		},
		env: {
			DB: bindings.d1({
				name: "learn-mcp-step-04-auth",
				id: "4084d25c-1e41-4271-b0e1-1cc9ac0967a4",
			}),
			NOTES: bindings.kv({
				id: "7cdb6ca6426d4925b9921b8539d90ddd",
			}),
		},
	},
});
