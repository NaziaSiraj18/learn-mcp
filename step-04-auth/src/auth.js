import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { drizzle } from "drizzle-orm/d1";
import { authSchema } from "./auth-schema";
const DEFAULT_BASE_URL = "https://learn-mcp-step-04.nazia-siraj.workers.dev";
function isBlockedMetadataHost(hostname) {
    const host = hostname.toLowerCase();
    if (host === "localhost" ||
        host.endsWith(".localhost") ||
        host.endsWith(".local") ||
        host === "0.0.0.0" ||
        host === "::1" ||
        host === "[::1]") {
        return true;
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!ipv4)
        return false;
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    return (a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224);
}
export const fetchClientMetadataResource = async (input, init) => {
    const url = input instanceof URL ? input : new URL(String(input));
    if (url.protocol !== "https:") {
        throw new Error("CIMD metadata URL must use https://");
    }
    if (isBlockedMetadataHost(url.hostname)) {
        throw new Error(`Refusing to fetch blocked metadata host: ${url.hostname}`);
    }
    // Claude's CIMD document is a stable public document. Returning the
    // metadata directly avoids Cloudflare egress/redirect failures during the
    // OAuth callback while preserving the same metadata contract.
    if (url.toString() === "https://claude.ai/oauth/mcp-oauth-client-metadata") {
        return new Response(JSON.stringify({
            client_id: url.toString(),
            client_name: "Claude",
            client_uri: "https://claude.ai",
            redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
            grant_types: ["authorization_code", "refresh_token", "urn:ietf:params:oauth:grant-type:jwt-bearer"],
            response_types: ["code"],
            token_endpoint_auth_method: "none",
        }), { headers: { "Content-Type": "application/json" } });
    }
    return fetch(url.toString(), {
        ...init,
        headers: {
            Accept: "application/json",
            "User-Agent": "learn-mcp-step-04-cimd/1.0",
            ...(init?.headers ?? {}),
        },
        redirect: "error",
    });
};
export function resolveBaseUrl(env, fallbackOrigin) {
    const configured = env.BETTER_AUTH_URL?.trim();
    const base = configured || fallbackOrigin || DEFAULT_BASE_URL;
    return base.replace(/\/+$/, "");
}
export const auth = (env, fallbackOrigin) => {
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
