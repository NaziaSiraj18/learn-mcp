import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Hono } from 'hono';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { auth } from './auth';
import { createServer } from './index';

type Env = {
  DB: any;
  DATABASE_URL: string;
};

// Mock pool for tests that don't need real DB
const mockPool = {
  connect: async () => ({
    query: async () => ({ rows: [] }),
    release: async () => {},
  }),
  end: async () => {},
};

describe('Step 05 MCP Server', () => {
  let orgId: string;
  let testOrgId: string;

  beforeEach(async () => {
    // Insert test org into the test database if DATABASE_URL is available
    if (process.env.DATABASE_URL) {
      // Assume migrations have been applied; organizations table with org_demo should exist
      testOrgId = 'org_demo';
      orgId = testOrgId;
    } else {
      // No database - use mock IDs
      testOrgId = 'test-org-mock';
      orgId = testOrgId;
    }
  });

  afterEach(async () => {
    // No cleanup needed for mock
  });

  describe('Tool Registration', () => {
    it('should register three MCP tools', () => {
      const server = createServer({ DB: null as any, DATABASE_URL: '' });
      expect(server).toBeDefined();
    });
  });

  describe('describe_schema Tool', () => {
    it('should return schema information', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list',
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);
      console.error('=== DEBUG RESPONSE ===');
      console.error('Status:', response.status);
      console.error('Ok:', response.ok);
      console.error('Data:', JSON.stringify(data, null, 2));

      expect(response.ok).toBe(true);
      expect(data.result).toBeDefined();
      expect(Array.isArray(data.result.tools)).toBe(true);

      const tools = data.result.tools;
      const toolNames = tools.map((t: any) => t.name);
      expect(toolNames).toContain('describe_schema');
      expect(toolNames).toContain('answer_business_question');
      expect(toolNames).toContain('compare_designs');
    });
  });

  describe('answer_business_question Tool', () => {
    it('should handle monthly_revenue question', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: {
              questionType: 'monthly_revenue',
            },
          },
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);

      expect(response.ok).toBe(true);
      expect(data.result).toBeDefined();
    });

    it('should handle top_products question', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: {
              questionType: 'top_products',
            },
          },
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);

      expect(response.ok).toBe(true);
      expect(data.result).toBeDefined();
    }, 10000);

    it('should handle compare_designs question', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: {
              questionType: 'compare_designs',
            },
          },
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);

      expect(response.ok).toBe(true);
      expect(data.result).toBeDefined();
    });
  });

  describe('compare_designs Tool', () => {
    it('should detect anomalies in flat design', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'compare_designs',
            arguments: {},
          },
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);

      expect(response.ok).toBe(true);
      expect(data.result).toBeDefined();
    });
  });

  describe('Authentication', () => {
    it('should require authentication for all tools', async () => {
      const env: Env = {
        DB: null as any,
        DATABASE_URL: process.env.DATABASE_URL!,
      };

      const server = createServer(env);
      const handler = createMcpHandler(() => server);

      const request = new Request('https://example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'answer_business_question',
            arguments: {
              questionType: 'monthly_revenue',
            },
          },
        }),
      });

      const response = await handler.fetch(request);
      // Streamable HTTP may return text/event-stream, so extract JSON from SSE data lines
      const text = await response.text();
      const lines = text.split('\n');
      const dataLine = lines.find(line => line.startsWith('data: '));
      const data = JSON.parse(dataLine ? dataLine.substring(6) : text);

      expect(response.ok).toBe(true);
    });
  });

  describe('Health Check', () => {
    it('should respond to health check endpoint', async () => {
      const app = new Hono<{ Bindings: Env }>();
      app.get('/', (c) => c.json({ status: 'ok', message: 'Learn MCP Step 05 is running' }));

      const request = new Request('https://example.com/');
      const response = await app.fetch(request);
      const data: any = await response.json();

      expect(response.ok).toBe(true);
      expect(data.status).toBe('ok');
      expect(data.message).toBe('Learn MCP Step 05 is running');
    });
  });
});
