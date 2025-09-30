#!/usr/bin/env node

// MCP Server Entry Point

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// Domain services
import { DDDAnalyzer } from './infrastructure/analyzers/DDDAnalyzer.js';
import { CleanArchitectureAnalyzer } from './infrastructure/analyzers/CleanArchitectureAnalyzer.js';
import { MarkdownFormatter } from './infrastructure/formatters/MarkdownFormatter.js';
import { ReviewCodeHandler } from './interface/handlers/ReviewCodeHandler.js';

// Initialize server
const server = new Server(
  {
    name: 'mcp-code-review-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// Initialize dependencies
const analyzers = [new DDDAnalyzer(), new CleanArchitectureAnalyzer()];
const formatter = new MarkdownFormatter();
const reviewCodeHandler = new ReviewCodeHandler(analyzers, formatter);

// Register resources handler (we don't provide resources, but must handle the request)
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [],
  };
});

// Register tool: review_code
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'review_code',
        description:
          'Perform code review based on prompts with DDD and Clean Architecture principles. Returns a detailed Markdown report with findings and recommendations.',
        inputSchema: {
          type: 'object',
          properties: {
            code: {
              type: 'string',
              description: 'The source code content to review',
            },
            filePath: {
              type: 'string',
              description: "Optional file path for context (e.g., 'src/domain/user.ts')",
            },
            prompt: {
              type: 'string',
              description:
                "Review criteria and focus areas (e.g., 'Check DDD compliance and dependency direction')",
            },
            reviewType: {
              type: 'string',
              enum: ['architecture', 'quality', 'security', 'performance', 'ddd', 'clean-architecture', 'all'],
              default: 'all',
              description: 'Type of review to perform',
            },
            language: {
              type: 'string',
              description: "Programming language (e.g., 'typescript', 'python', 'java')",
            },
            config: {
              type: 'object',
              description: 'Optional configuration for custom rules and preferences',
              properties: {
                severity: {
                  type: 'string',
                  enum: ['all', 'critical', 'high', 'medium'],
                  default: 'all',
                },
                includeScore: {
                  type: 'boolean',
                  default: true,
                },
              },
            },
          },
          required: ['code', 'prompt'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'review_code') {
    return await reviewCodeHandler.handle(request.params.arguments);
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Cleanup on exit
  process.on('SIGINT', async () => {
    await server.close();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});