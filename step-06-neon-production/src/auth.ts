import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { drizzle } from "drizzle-orm/d1";
import type { D1Database } from "@cloudflare/workers-types";

// Application client ID
const CLIENT_ID = "learn-mcp-step-06";

export const fetchClientMetadataResource = async (input: RequestInfo | URL) => {
  const url = input instanceof URL ? input : new URL(String(input));
  const isLocalhost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const baseRedirectUris = isLocalhost
    ? ["http://localhost:8787/", "http://localhost:8787/auth/callback"]
    : ["https://learn-mcp-step-06.nazia-siraj.workers.dev/", "https://learn-mcp-step-06.nazia-siraj.workers.dev/auth/callback"];

  const metadata = {
    client_id: CLIENT_ID,
    redirect_uris: baseRedirectUris,
    urls: {
      redirect_uris: baseRedirectUris,
      logo_uri: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgd2lkdGg9IjI0IiBoZWlnaHQ9IjI0Ij48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIxMCIgZmlsbD0iIzRGNDZFNSIvPjx0ZXh0IHg9IjEyIiB5PSIxNiIgZm9udC1zaXplPSIxMiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZmZmZiI+TTwvdGV4dD48L3N2Zz4=",
      terms_of_service: "",
      contact_email: "",
    },
  };
  return new Response(JSON.stringify(metadata), {
    headers: { "Content-Type": "application/json" },
  });
};

export const auth = (db: D1Database) => betterAuth({
  database: drizzleAdapter(drizzle(db), { provider: "sqlite" }),
  plugins: [
    organization(),
    mcp({
      resource: "https://learn-mcp-step-06.nazia-siraj.workers.dev/auth",
      loginPage: "https://learn-mcp-step-06.nazia-siraj.workers.dev/login",
      consentPage: "https://learn-mcp-step-06.nazia-siraj.workers.dev/consent",
    }),
    cimd({
      metadataProfile: "mcp-2026-07-28",
      fetchClientMetadataResource,
    }),
    jwt(),
  ],
});
