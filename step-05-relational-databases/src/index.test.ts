import { describe, it, expect } from 'vitest';
import { createMcpHandler } from '@modelcontextprotocol/server';
import app, { createServer, type Env } from './index';

const ALL_QUESTIONS = [
  'monthly_revenue',
  'top_products',
  'top_customers',
  'revenue_by_category',
  'orders_count',
  'average_order_value',
  'revenue_by_city',
  'best_selling_day',
  'product_revenue_ranking',
  'customer_order_counts',
] as const;

const HAS_DB = Boolean(process.env.DATABASE_URL);

function makeEnv(): Env {
  return {
    DB: null as unknown as Env['DB'],
    DATABASE_URL: process.env.DATABASE_URL ?? '',
  };
}

async function sendMcpRequest(
  body: Record<string, unknown>,
  orgId: string | null,
) {
  const env = makeEnv();
  const handler = createMcpHandler(() => createServer(env, { orgId }));
  const request = new Request('https://example.com/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      ...body,
    }),
  });

  const response = await handler.fetch(request);
  const text = await response.text();
  const dataLine = text
    .split(/\r?\n/)
    .find((line) => line.startsWith('data: '));
  const payload = JSON.parse(dataLine ? dataLine.slice(6) : text);
  return { response, payload };
}

describe('Step 05 MCP Server', () => {
  describe('Tool Registration', () => {
    it('lists all three read-only tools without dummy input fields', async () => {
      const { response, payload } = await sendMcpRequest(
        { method: 'tools/list' },
        null,
      );

      expect(response.ok).toBe(true);
      const tools = payload.result?.tools;
      expect(Array.isArray(tools)).toBe(true);
      expect(tools.map((t: { name: string }) => t.name).sort()).toEqual([
        'answer_business_question',
        'compare_designs',
        'describe_schema',
      ]);

      for (const tool of tools) {
        expect(tool.annotations?.readOnlyHint).toBe(true);
        expect(tool.inputSchema?.properties?._).toBeUndefined();
      }
    });
  });

  describe('Authentication Enforcement', () => {
    it('rejects unauthenticated describe_schema calls without falling back to org_demo', async () => {
      const { response, payload } = await sendMcpRequest(
        {
          method: 'tools/call',
          params: { name: 'describe_schema', arguments: {} },
        },
        null,
      );

      expect(response.ok).toBe(true);
      expect(payload.result?.isError).toBe(true);
      expect(payload.result?.content?.[0]?.text).toMatch(/Unauthenticated/i);
    });

    it('rejects unauthenticated answer_business_question calls', async () => {
      const { payload } = await sendMcpRequest(
        {
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: { questionType: 'monthly_revenue' },
          },
        },
        null,
      );

      expect(payload.result?.isError).toBe(true);
      expect(payload.result?.content?.[0]?.text).toMatch(/Unauthenticated/i);
    });

    it('rejects invalid questionType enum values', async () => {
      const { payload } = await sendMcpRequest(
        {
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: { questionType: 'compare_designs' },
          },
        },
        'org_demo',
      );

      expect(payload.error || payload.result?.isError).toBeTruthy();
    });
  });

  describe.skipIf(!HAS_DB)('Live Database Tools (org_demo)', () => {
    it('describe_schema returns public and staging tables with keys and constraints', async () => {
      const { payload } = await sendMcpRequest(
        {
          method: 'tools/call',
          params: { name: 'describe_schema', arguments: {} },
        },
        'org_demo',
      );

      expect(payload.result?.isError).not.toBe(true);
      const tables = payload.result?.structuredContent?.tables as Array<{
        schema: string;
        table: string;
        constraints: Array<{ type: string }>;
      }>;
      expect(Array.isArray(tables)).toBe(true);

      const qualified = tables.map((t) => `${t.schema}.${t.table}`);
      expect(qualified).toContain('public.customers');
      expect(qualified).toContain('public.categories');
      expect(qualified).toContain('public.products');
      expect(qualified).toContain('public.orders');
      expect(qualified).toContain('public.order_items');
      expect(qualified).toContain('staging.flat_sales');

      const orderItems = tables.find((t) => t.table === 'order_items');
      const types = new Set(orderItems?.constraints.map((c) => c.type));
      expect(types.has('PRIMARY KEY')).toBe(true);
      expect(types.has('FOREIGN KEY')).toBe(true);
      expect(types.has('CHECK')).toBe(true);
    }, 15000);

    it.each(ALL_QUESTIONS)(
      'answer_business_question succeeds for %s',
      async (questionType) => {
        const { payload } = await sendMcpRequest(
          {
            method: 'tools/call',
            params: {
              name: 'answer_business_question',
              arguments: { questionType },
            },
          },
          'org_demo',
        );

        expect(payload.result?.isError).not.toBe(true);
        const structured = payload.result?.structuredContent;
        expect(structured?.questionType).toBe(questionType);
        expect(Array.isArray(structured?.rows)).toBe(true);
        expect(structured?.rowCount).toBeGreaterThan(0);
      },
      15000,
    );

    it('compare_designs returns flat vs normalized results and real anomalies', async () => {
      const { payload } = await sendMcpRequest(
        {
          method: 'tools/call',
          params: {
            name: 'compare_designs',
            arguments: { questionType: 'revenue_by_city' },
          },
        },
        'org_demo',
      );

      expect(payload.result?.isError).not.toBe(true);
      const data = payload.result?.structuredContent;
      expect(data?.flatRowCount).toBeGreaterThanOrEqual(6);
      expect(data?.anomalies?.firstNormalFormViolations.length).toBeGreaterThan(0);
      expect(data?.anomalies?.customerCityConflicts.length).toBeGreaterThan(0);
      expect(data?.anomalies?.productCategoryConflicts.length).toBeGreaterThan(0);
      expect(data?.anomalies?.priceDriftAcrossRows.length).toBeGreaterThan(0);
      expect(data?.flatResults.length).toBeGreaterThan(data?.normalizedResults.length);
    }, 15000);
  });

  describe('Health Check', () => {
    it('responds with ok status on /', async () => {
      const request = new Request('https://example.com/');
      const response = await app.fetch(request, makeEnv());
      const data = (await response.json()) as {
        status: string;
        message: string;
      };

      expect(response.ok).toBe(true);
      expect(data.status).toBe('ok');
      expect(data.message).toBe('Learn MCP Step 05 is running');
    });
  });
});
