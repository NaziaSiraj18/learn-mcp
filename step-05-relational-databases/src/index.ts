import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { requireMcpAuth } from "@better-auth/mcp";
import { Hono } from "hono";
import { Client } from "pg";
import { z } from "zod";
import { auth, resolveBaseUrl, type AuthEnv } from "./auth";
import { renderConsentPage, renderLoginPage } from "./pages";

export type Env = AuthEnv & {
  DATABASE_URL: string;
};

export type ServerOptions = {
  /** Verified organization ID from auth session, or null if unauthenticated. */
  orgId?: string | null;
};

// ============================================================
// Zod 4 schemas for tool inputs (wrapped in z.object per SDK v2)
// ============================================================

const questionTypeEnum = z.enum([
  "monthly_revenue",
  "top_products",
  "top_customers",
  "revenue_by_category",
  "orders_count",
  "average_order_value",
  "revenue_by_city",
  "best_selling_day",
  "product_revenue_ranking",
  "customer_order_counts",
]);

const compareQuestionEnum = z.enum([
  "revenue_by_city",
  "revenue_by_category",
  "monthly_revenue",
  "top_customers",
  "top_products",
]);

type QuestionType = z.infer<typeof questionTypeEnum>;
type CompareQuestionType = z.infer<typeof compareQuestionEnum>;

// ============================================================
// Fixed, parameterized SQL queries (never accept SQL from the model)
// ============================================================

const NORMALIZED_QUERIES: Record<QuestionType, string> = {
  monthly_revenue: `
    SELECT DATE_TRUNC('month', o.order_date) AS sales_month,
           SUM(oi.quantity * oi.unit_price) AS total_revenue
    FROM order_items oi
    JOIN orders o ON (o.org_id, o.order_id) = (oi.org_id, oi.order_id)
    WHERE o.org_id = $1
    GROUP BY sales_month
    ORDER BY sales_month ASC`,
  top_products: `
    SELECT p.product_name,
           SUM(oi.quantity) AS total_quantity,
           SUM(oi.quantity * oi.unit_price) AS total_revenue
    FROM order_items oi
    JOIN products p ON (p.org_id, p.product_id) = (oi.org_id, oi.product_id)
    WHERE oi.org_id = $1
    GROUP BY p.product_name
    ORDER BY total_revenue DESC
    LIMIT 10`,
  top_customers: `
    SELECT c.customer_name,
           c.customer_email,
           SUM(oi.quantity * oi.unit_price) AS total_spent
    FROM order_items oi
    JOIN orders o ON (o.org_id, o.order_id) = (oi.org_id, oi.order_id)
    JOIN customers c ON (c.org_id, c.customer_id) = (o.org_id, o.customer_id)
    WHERE o.org_id = $1
    GROUP BY c.customer_name, c.customer_email
    ORDER BY total_spent DESC
    LIMIT 5`,
  revenue_by_category: `
    SELECT cat.category_name,
           SUM(oi.quantity * oi.unit_price) AS total_revenue
    FROM order_items oi
    JOIN products p ON (p.org_id, p.product_id) = (oi.org_id, oi.product_id)
    JOIN categories cat ON (cat.org_id, cat.category_id) = (p.org_id, p.category_id)
    WHERE oi.org_id = $1
    GROUP BY cat.category_name
    ORDER BY total_revenue DESC`,
  orders_count: `
    SELECT COUNT(*)::int AS order_count
    FROM orders
    WHERE org_id = $1`,
  average_order_value: `
    SELECT ROUND(AVG(total), 2) AS avg_order_value
    FROM (
      SELECT SUM(oi.quantity * oi.unit_price) AS total
      FROM order_items oi
      WHERE oi.org_id = $1
      GROUP BY oi.order_id
    ) sub`,
  revenue_by_city: `
    SELECT c.customer_city,
           SUM(oi.quantity * oi.unit_price) AS total_revenue
    FROM order_items oi
    JOIN orders o ON (o.org_id, o.order_id) = (oi.org_id, oi.order_id)
    JOIN customers c ON (c.org_id, c.customer_id) = (o.org_id, o.customer_id)
    WHERE oi.org_id = $1
    GROUP BY c.customer_city
    ORDER BY total_revenue DESC`,
  best_selling_day: `
    SELECT DATE_TRUNC('day', o.order_date) AS sales_day,
           SUM(oi.quantity * oi.unit_price) AS total_revenue
    FROM order_items oi
    JOIN orders o ON (o.org_id, o.order_id) = (oi.org_id, oi.order_id)
    WHERE oi.org_id = $1
    GROUP BY sales_day
    ORDER BY total_revenue DESC, sales_day ASC
    LIMIT 5`,
  product_revenue_ranking: `
    SELECT p.product_name,
           SUM(oi.quantity * oi.unit_price) AS total_revenue,
           RANK() OVER (ORDER BY SUM(oi.quantity * oi.unit_price) DESC)::int AS rank
    FROM order_items oi
    JOIN products p ON (p.org_id, p.product_id) = (oi.org_id, oi.product_id)
    WHERE oi.org_id = $1
    GROUP BY p.product_name
    ORDER BY total_revenue DESC`,
  customer_order_counts: `
    SELECT c.customer_name,
           COUNT(DISTINCT o.order_id)::int AS order_count,
           SUM(oi.quantity * oi.unit_price) AS total_spent
    FROM order_items oi
    JOIN orders o ON (o.org_id, o.order_id) = (oi.org_id, oi.order_id)
    JOIN customers c ON (c.org_id, c.customer_id) = (o.org_id, o.customer_id)
    WHERE o.org_id = $1
    GROUP BY c.customer_name
    ORDER BY total_spent DESC`,
};

const FLAT_COMPARISON_QUERIES: Record<CompareQuestionType, string> = {
  revenue_by_city: `
    SELECT customer_city,
           SUM(quantity * unit_price) AS total_revenue
    FROM staging.flat_sales
    WHERE org_id = $1
    GROUP BY customer_city
    ORDER BY total_revenue DESC`,
  revenue_by_category: `
    SELECT category_name,
           SUM(quantity * unit_price) AS total_revenue
    FROM staging.flat_sales
    WHERE org_id = $1
    GROUP BY category_name
    ORDER BY total_revenue DESC`,
  monthly_revenue: `
    SELECT DATE_TRUNC('month', order_date) AS sales_month,
           SUM(quantity * unit_price) AS total_revenue
    FROM staging.flat_sales
    WHERE org_id = $1
    GROUP BY sales_month
    ORDER BY sales_month ASC`,
  top_customers: `
    SELECT customer_name,
           customer_email,
           SUM(quantity * unit_price) AS total_spent
    FROM staging.flat_sales
    WHERE org_id = $1
    GROUP BY customer_name, customer_email
    ORDER BY total_spent DESC
    LIMIT 5`,
  top_products: `
    SELECT product_name,
           SUM(quantity) AS total_quantity,
           SUM(quantity * unit_price) AS total_revenue
    FROM staging.flat_sales
    WHERE org_id = $1
    GROUP BY product_name
    ORDER BY total_revenue DESC
    LIMIT 10`,
};

// ============================================================
// Database helper: single Client per call with error listener
// ============================================================

async function withDbClient<T>(
  connectionString: string,
  fn: (client: Client) => Promise<T>,
): Promise<T> {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  const client = new Client({ connectionString });
  // Attach an error listener so dropped connections are logged instead of
  // crashing the Worker request as an unhandled error.
  client.on("error", (err) => {
    console.error("Postgres client error:", err.message);
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch((endErr: unknown) => {
      console.error("Postgres client end error:", endErr);
    });
  }
}

function unauthenticatedError() {
  return {
    content: [
      {
        type: "text" as const,
        text: "Unauthenticated: sign in with an active organization before calling this tool.",
      },
    ],
    isError: true,
  };
}

// ============================================================
// MCP Server factory
// ============================================================

export function createServer(env: Env, options: ServerOptions = {}) {
  const verifiedOrgId = options.orgId ?? null;
  const server = new McpServer({
    name: "learn-mcp-step-05",
    version: "1.0.0",
  });

  server.registerTool(
    "describe_schema",
    {
      title: "Describe the database schema",
      description:
        "Returns tables, columns, primary keys, foreign keys, UNIQUE constraints, and CHECK constraints for both the normalized 3NF schema (public) and the messy staging table (staging.flat_sales). Use this when the user asks how the sales database is designed or how tables relate.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      if (!verifiedOrgId) return unauthenticatedError();

      try {
        const schema = await withDbClient(env.DATABASE_URL, async (client) => {
          const tablesRes = await client.query<{
            table_schema: string;
            table_name: string;
          }>(
            `SELECT table_schema, table_name
             FROM information_schema.tables
             WHERE table_type = 'BASE TABLE'
               AND table_schema IN ('public', 'staging')
               AND table_name <> 'schema_migrations'
             ORDER BY table_schema, table_name`,
          );

          const columnsRes = await client.query<{
            table_schema: string;
            table_name: string;
            column_name: string;
            data_type: string;
            is_nullable: string;
            column_default: string | null;
          }>(
            `SELECT table_schema, table_name, column_name, data_type, is_nullable, column_default
             FROM information_schema.columns
             WHERE table_schema IN ('public', 'staging')
               AND table_name <> 'schema_migrations'
             ORDER BY table_schema, table_name, ordinal_position`,
          );

          const constraintsRes = await client.query<{
            table_schema: string;
            table_name: string;
            constraint_name: string;
            constraint_type: string;
            definition: string;
          }>(
            `SELECT n.nspname AS table_schema,
                    cl.relname AS table_name,
                    con.conname AS constraint_name,
                    CASE con.contype
                      WHEN 'p' THEN 'PRIMARY KEY'
                      WHEN 'f' THEN 'FOREIGN KEY'
                      WHEN 'u' THEN 'UNIQUE'
                      WHEN 'c' THEN 'CHECK'
                    END AS constraint_type,
                    pg_get_constraintdef(con.oid) AS definition
             FROM pg_constraint con
             JOIN pg_class cl ON cl.oid = con.conrelid
             JOIN pg_namespace n ON n.oid = cl.relnamespace
             WHERE n.nspname IN ('public', 'staging')
               AND cl.relname <> 'schema_migrations'
               AND con.contype IN ('p', 'f', 'u', 'c')
             ORDER BY n.nspname, cl.relname, con.contype, con.conname`,
          );

          const tables = tablesRes.rows.map((t) => ({
            schema: t.table_schema,
            table: t.table_name,
            columns: columnsRes.rows
              .filter(
                (c) =>
                  c.table_schema === t.table_schema &&
                  c.table_name === t.table_name,
              )
              .map((c) => ({
                name: c.column_name,
                type: c.data_type,
                nullable: c.is_nullable === "YES",
                default: c.column_default,
              })),
            constraints: constraintsRes.rows
              .filter(
                (k) =>
                  k.table_schema === t.table_schema &&
                  k.table_name === t.table_name,
              )
              .map((k) => ({
                name: k.constraint_name,
                type: k.constraint_type,
                definition: k.definition,
              })),
          }));

          return { tables };
        });

        const summary = schema.tables
          .map(
            (t) =>
              `- ${t.schema}.${t.table} (${t.columns.length} columns, ${t.constraints.length} constraints)`,
          )
          .join("\n");

        return {
          content: [
            {
              type: "text" as const,
              text: `Database schema (${schema.tables.length} tables):\n${summary}\n\n${JSON.stringify(schema, null, 2)}`,
            },
          ],
          structuredContent: schema,
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Error fetching schema: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  server.registerTool(
    "answer_business_question",
    {
      title: "Answer a business question",
      description:
        "Runs one of ten fixed, parameterized SQL queries against the normalized 3NF sales tables, scoped strictly to the signed-in user's organization. Use this for business metrics like monthly revenue, top products, best customers, revenue by category/city, average order value, order counts, and best-selling day. Never accepts arbitrary SQL.",
      inputSchema: z.object({
        questionType: questionTypeEnum.describe(
          "Which named business question to answer from the normalized sales database.",
        ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ questionType }) => {
      if (!verifiedOrgId) return unauthenticatedError();

      const query = NORMALIZED_QUERIES[questionType];
      try {
        const rows = await withDbClient(env.DATABASE_URL, async (client) => {
          const res = await client.query(query, [verifiedOrgId]);
          return res.rows;
        });

        const output = {
          questionType,
          rowCount: rows.length,
          rows,
        };

        return {
          content: [
            {
              type: "text" as const,
              text: `Results for ${questionType} (${rows.length} row(s)):\n\n${JSON.stringify(rows, null, 2)}`,
            },
          ],
          structuredContent: output,
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Error answering question "${questionType}": ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  server.registerTool(
    "compare_designs",
    {
      title: "Compare flat and 3NF designs",
      description:
        "Runs a chosen business question against both the messy staging.flat_sales table and the normalized 3NF tables, and reports side-by-side differences plus concrete anomalies found in the flat table (1NF multi-value cells, conflicting customer cities, inconsistent category spellings, and price drift). Use this when the user asks why normalization matters or why the old spreadsheet gave inconsistent answers.",
      inputSchema: z.object({
        questionType: compareQuestionEnum
          .default("revenue_by_city")
          .describe(
            "Which question to run against both staging.flat_sales and the normalized 3NF tables.",
          ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ questionType }) => {
      if (!verifiedOrgId) return unauthenticatedError();

      try {
        const comparison = await withDbClient(
          env.DATABASE_URL,
          async (client) => {
            // Run sequentially on a single pg.Client (avoids pg@9 deprecation
            // warning for overlapping client.query() calls).
            const flatResult = await client.query(
              FLAT_COMPARISON_QUERIES[questionType],
              [verifiedOrgId],
            );
            const normalizedResult = await client.query(
              NORMALIZED_QUERIES[questionType],
              [verifiedOrgId],
            );
            const flatCountRes = await client.query<{ count: number }>(
              `SELECT COUNT(*)::int AS count FROM staging.flat_sales WHERE org_id = $1`,
              [verifiedOrgId],
            );
            const multiProductRes = await client.query(
              `SELECT order_id, product_name, category_name
               FROM staging.flat_sales
               WHERE org_id = $1 AND product_name LIKE '%,%'
               ORDER BY order_id`,
              [verifiedOrgId],
            );
            const cityConflictRes = await client.query(
              `SELECT customer_email,
                      ARRAY_AGG(DISTINCT customer_city ORDER BY customer_city) AS cities,
                      COUNT(DISTINCT customer_city)::int AS city_count
               FROM staging.flat_sales
               WHERE org_id = $1
               GROUP BY customer_email
               HAVING COUNT(DISTINCT customer_city) > 1`,
              [verifiedOrgId],
            );
            const categoryConflictRes = await client.query(
              `SELECT product_name,
                      ARRAY_AGG(DISTINCT category_name ORDER BY category_name) AS categories,
                      COUNT(DISTINCT category_name)::int AS category_count
               FROM staging.flat_sales
               WHERE org_id = $1 AND product_name NOT LIKE '%,%'
               GROUP BY product_name
               HAVING COUNT(DISTINCT category_name) > 1`,
              [verifiedOrgId],
            );
            const priceDriftRes = await client.query(
              `SELECT product_name,
                      ARRAY_AGG(DISTINCT unit_price ORDER BY unit_price) AS prices,
                      COUNT(DISTINCT unit_price)::int AS price_count
               FROM staging.flat_sales
               WHERE org_id = $1 AND product_name NOT LIKE '%,%'
               GROUP BY product_name
               HAVING COUNT(DISTINCT unit_price) > 1`,
              [verifiedOrgId],
            );

            return {
              questionType,
              flatRowCount: flatCountRes.rows[0]?.count ?? 0,
              flatResults: flatResult.rows,
              normalizedResults: normalizedResult.rows,
              anomalies: {
                firstNormalFormViolations: multiProductRes.rows,
                customerCityConflicts: cityConflictRes.rows,
                productCategoryConflicts: categoryConflictRes.rows,
                priceDriftAcrossRows: priceDriftRes.rows,
              },
            };
          },
        );

        const summary = [
          `Design comparison for "${questionType}" (flat table rows: ${comparison.flatRowCount}):`,
          `- 1NF multi-product cells: ${comparison.anomalies.firstNormalFormViolations.length}`,
          `- Customer city conflicts (update anomaly): ${comparison.anomalies.customerCityConflicts.length}`,
          `- Category spelling conflicts (update anomaly): ${comparison.anomalies.productCategoryConflicts.length}`,
          `- Product price drift across flat rows: ${comparison.anomalies.priceDriftAcrossRows.length}`,
        ].join("\n");

        return {
          content: [
            {
              type: "text" as const,
              text: `${summary}\n\n${JSON.stringify(comparison, null, 2)}`,
            },
          ],
          structuredContent: comparison,
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Error comparing designs: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  return server;
}

// ============================================================
// HTTP app (Cloudflare Worker entrypoint)
// ============================================================

const app = new Hono<{ Bindings: Env }>();

// Standard OAuth 2.1 / OIDC / RFC 9728 discovery endpoints served by @better-auth/mcp.
// Some MCP clients also probe root /.well-known/oauth-authorization-server and
// /.well-known/openid-configuration directly (without appending the issuer path
// /api/auth), so proxy those root paths to Better Auth's metadata endpoints.
app.all("/.well-known/*", async (c) => {
  const reqUrl = new URL(c.req.url);
  const origin = reqUrl.origin;
  const authInstance = auth(c.env, origin);

  let targetRequest = c.req.raw;
  if (
    reqUrl.pathname === "/.well-known/oauth-authorization-server" ||
    reqUrl.pathname === "/.well-known/openid-configuration" ||
    reqUrl.pathname === "/.well-known/openid-configuration/api/auth"
  ) {
    const suffix = reqUrl.pathname.includes("openid-configuration")
      ? "/api/auth/.well-known/openid-configuration"
      : "/api/auth/.well-known/oauth-authorization-server";
    const rewritten = new URL(suffix + reqUrl.search, origin);
    targetRequest = new Request(rewritten.toString(), {
      method: c.req.method,
      headers: c.req.raw.headers,
    });
  }

  const res = await authInstance.handler(targetRequest);
  const headers = new Headers(res.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
});

app.all("/api/auth/*", async (c) => {
  const origin = new URL(c.req.url).origin;
  const authInstance = auth(c.env, origin);
  return authInstance.handler(c.req.raw);
});

app.get("/login", (c) => c.html(renderLoginPage()));
app.get("/consent", (c) => c.html(renderConsentPage()));

app.all("/mcp", async (c) => {
  const origin = new URL(c.req.url).origin;
  const baseURL = resolveBaseUrl(c.env, origin);
  const resource = `${baseURL}/mcp`;
  const authInstance = auth(c.env, origin);

  // If the caller sent a Better Auth session cookie, allow it for direct testing
  // as long as the session has a verified activeOrganizationId.
  const hasBearer = /^Bearer\s+/i.test(c.req.header("authorization") ?? "");
  if (!hasBearer) {
    try {
      const session = await authInstance.api.getSession({
        headers: c.req.raw.headers,
      });
      const activeOrgId = session?.session?.activeOrganizationId ?? null;
      if (activeOrgId) {
        const authInfo: AuthInfo = {
          token: session?.session?.token ?? "",
          clientId: "learn-mcp-step-05",
          scopes: [],
          extra: { orgId: activeOrgId, userId: session?.user?.id },
        };
        const handler = createMcpHandler(() =>
          createServer(c.env, { orgId: activeOrgId }),
        );
        return handler.fetch(c.req.raw, { authInfo });
      }
    } catch (err) {
      console.error("Session cookie lookup failed:", err);
    }
  }

  // Verify OAuth Bearer JWT via @better-auth/mcp. Unauthenticated requests
  // receive HTTP 401 with RFC 9728 WWW-Authenticate so ChatGPT/Claude discover
  // the authorization server automatically.
  const protectedHandler = requireMcpAuth(
    authInstance,
    async (req, claims) => {
      const userId = typeof claims.sub === "string" ? claims.sub : null;
      let orgId: string | null = null;
      if (userId) {
        const memberRow = await c.env.DB.prepare(
          `SELECT organizationId FROM member WHERE userId = ? LIMIT 1`,
        )
          .bind(userId)
          .first<{ organizationId: string }>();
        orgId = memberRow?.organizationId ?? null;
      }

      if (!orgId) {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            error: {
              code: -32001,
              message:
                "No organization found for this user. Sign in at /login to select or create a company.",
            },
            id: null,
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const authInfo: AuthInfo = {
        token: req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "",
        clientId: typeof claims.azp === "string" ? claims.azp : "learn-mcp-step-05",
        scopes: typeof claims.scope === "string" ? claims.scope.split(" ").filter(Boolean) : [],
        extra: { orgId, userId },
      };
      const handler = createMcpHandler(() => createServer(c.env, { orgId }));
      return handler.fetch(req, { authInfo });
    },
    { issuer: baseURL, resource },
  );

  return protectedHandler(c.req.raw);
});

app.get("/", (c) =>
  c.json({ status: "ok", message: "Learn MCP Step 05 is running" }),
);

export default app;
