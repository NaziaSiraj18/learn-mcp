import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { drizzle } from "drizzle-orm/d1";
import type { D1Database } from "@cloudflare/workers-types";
import { authSchema } from "./auth-schema";

export type AuthEnv = {
  DB: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
};

const DEFAULT_BASE_URL = "https://learn-mcp-step-05.nazia-siraj.workers.dev";

/**
 * Checks whether a hostname looks like a local or private address that should
 * never be fetched for Client ID Metadata Documents (SSRF protection).
 */
function isBlockedMetadataHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

/**
 * Fetch transport for CIMD metadata documents (HTTPS only, no redirects,
 * rejects obvious private/loopback hosts).
 */
export const fetchClientMetadataResource = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const url = input instanceof URL ? input : new URL(String(input));
  if (url.protocol !== "https:") {
    throw new Error("CIMD metadata URL must use https://");
  }
  if (isBlockedMetadataHost(url.hostname)) {
    throw new Error(`Refusing to fetch blocked metadata host: ${url.hostname}`);
  }
  return fetch(url.toString(), {
    ...init,
    redirect: "error",
  });
};

export function resolveBaseUrl(env: AuthEnv, fallbackOrigin?: string): string {
  const configured = env.BETTER_AUTH_URL?.trim();
  const base = configured || fallbackOrigin || DEFAULT_BASE_URL;
  return base.replace(/\/+$/, "");
}

export const auth = (env: AuthEnv, fallbackOrigin?: string) => {
  const baseURL = resolveBaseUrl(env, fallbackOrigin);
  return betterAuth({
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB), {
      provider: "sqlite",
      schema: authSchema,
    }),
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: [baseURL, "http://localhost:8787", "http://127.0.0.1:8787"],
    plugins: [
      organization(),
      jwt(),
      mcp({
        resource: `${baseURL}/mcp`,
        loginPage: "/login",
        consentPage: "/consent",
        // Allow dynamic registration so ChatGPT/Claude clients that don't use
        // CIMD can still complete OAuth discovery and register cleanly.
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
      }),
      cimd({
        metadataProfile: "mcp-2026-07-28",
        fetchClientMetadataResource,
      }),
    ],
  });
};
