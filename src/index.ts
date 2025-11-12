#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { google } from 'googleapis';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize server
const server = new Server(
  {
    name: 'google-workspace-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const tools: Tool[] = [
  {
    name: 'read_sheet',
    description: 'Read data from a Google Sheet by spreadsheet ID and range',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: {
          type: 'string',
          description: 'The ID of the Google Sheet (from the URL)',
        },
        range: {
          type: 'string',
          description: 'The A1 notation range to read (e.g., "Sheet1!A1:D10")',
        },
      },
      required: ['spreadsheetId', 'range'],
    },
  },
  {
    name: 'write_sheet',
    description: 'Write data to a Google Sheet',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: {
          type: 'string',
          description: 'The ID of the Google Sheet',
        },
        range: {
          type: 'string',
          description: 'The A1 notation range to write (e.g., "Sheet1!A1")',
        },
        values: {
          type: 'array',
          description: 'Array of rows to write (each row is an array of values)',
          items: {
            type: 'array',
            items: {
              type: 'string',
            },
          },
        },
      },
      required: ['spreadsheetId', 'range', 'values'],
    },
  },
  {
    name: 'generate_apps_script',
    description: 'Generate Google Apps Script code based on a natural language description',
    inputSchema: {
      type: 'object',
      properties: {
        description: {
          type: 'string',
          description: 'Natural language description of what the script should do',
        },
        includeMenu: {
          type: 'boolean',
          description: 'Whether to include an onOpen menu function (default: true)',
        },
      },
      required: ['description'],
    },
  },
  {
    name: 'create_webhook_sender',
    description: 'Generate Apps Script code to send data to a webhook (Zapier, Make, etc.)',
    inputSchema: {
      type: 'object',
      properties: {
        webhookUrl: {
          type: 'string',
          description: 'The webhook URL to send data to',
        },
        dataSource: {
          type: 'string',
          description: 'Description of what data to send (e.g., "all rows from Sheet1")',
        },
      },
      required: ['webhookUrl', 'dataSource'],
    },
  },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'read_sheet': {
        const { spreadsheetId, range } = args as {
          spreadsheetId: string;
          range: string;
        };

        // TODO: Implement Google Sheets API authentication and reading
        // For now, return a placeholder response
        return {
          content: [
            {
              type: 'text',
              text: `Reading from spreadsheet ${spreadsheetId}, range ${range}.\n\nNote: Google Sheets authentication not yet configured. Please set up OAuth2 credentials.`,
            },
          ],
        };
      }

      case 'write_sheet': {
        const { spreadsheetId, range, values } = args as {
          spreadsheetId: string;
          range: string;
          values: string[][];
        };

        // TODO: Implement Google Sheets API authentication and writing
        return {
          content: [
            {
              type: 'text',
              text: `Would write ${values.length} rows to spreadsheet ${spreadsheetId}, range ${range}.\n\nNote: Google Sheets authentication not yet configured.`,
            },
          ],
        };
      }

      case 'generate_apps_script': {
        const { description, includeMenu = true } = args as {
          description: string;
          includeMenu?: boolean;
        };

        // TODO: Implement Claude API to generate Apps Script code
        const prompt = `Generate Google Apps Script code for the following requirement:\n\n${description}\n\n${
          includeMenu ? 'Include an onOpen() function that creates a custom menu.' : ''
        }\n\nProvide clean, well-commented code.`;

        return {
          content: [
            {
              type: 'text',
              text: `Generating Apps Script for: ${description}\n\nPrompt prepared:\n${prompt}\n\nNote: Claude API integration not yet implemented. Set ANTHROPIC_API_KEY to enable.`,
            },
          ],
        };
      }

      case 'create_webhook_sender': {
        const { webhookUrl, dataSource } = args as {
          webhookUrl: string;
          dataSource: string;
        };

        // Generate a basic webhook sender script
        const script = `// Webhook Sender - Generated by Google Workspace MCP
// Data source: ${dataSource}

function sendToWebhook() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var data = sheet.getDataRange().getValues();

  var url = '${webhookUrl}';
  var payload = {
    'data': JSON.stringify(data),
    'timestamp': new Date().toISOString()
  };

  var options = {
    method: 'post',
    payload: payload,
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch(url, options);
  Logger.log('Response code: ' + response.getResponseCode());

  SpreadsheetApp.getUi().alert('Data sent to webhook! Response: ' + response.getResponseCode());
}

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('Webhook')
    .addItem('Send to Webhook', 'sendToWebhook')
    .addToUi();
}`;

        return {
          content: [
            {
              type: 'text',
              text: `Generated webhook sender script:\n\n\`\`\`javascript\n${script}\n\`\`\`\n\nTo use:\n1. Open your Google Sheet\n2. Go to Extensions > Apps Script\n3. Paste this code\n4. Save and refresh the sheet\n5. Use the Webhook menu to send data`,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Google Workspace MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
