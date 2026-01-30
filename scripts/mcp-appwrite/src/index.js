#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { Client, Databases, Users, Storage, Functions, Teams } from 'node-appwrite';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Appwrite client
const client = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1')
  .setProject(process.env.APPWRITE_PROJECT_ID || 'opstop')
  .setKey(process.env.APPWRITE_API_KEY || '');

// Initialize Appwrite services
const databases = new Databases(client);
const users = new Users(client);
const storage = new Storage(client);
const functions = new Functions(client);
const teams = new Teams(client);

// Create MCP server
const server = new Server(
  {
    name: 'appwrite-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'list_databases',
        description: 'List all databases in the Appwrite project',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'list_collections',
        description: 'List all collections in a database',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
          },
          required: ['databaseId'],
        },
      },
      {
        name: 'list_documents',
        description: 'List documents in a collection',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
            collectionId: {
              type: 'string',
              description: 'The collection ID',
            },
            queries: {
              type: 'array',
              description: 'Query filters (optional)',
              items: {
                type: 'string',
              },
            },
          },
          required: ['databaseId', 'collectionId'],
        },
      },
      {
        name: 'get_document',
        description: 'Get a specific document by ID',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
            collectionId: {
              type: 'string',
              description: 'The collection ID',
            },
            documentId: {
              type: 'string',
              description: 'The document ID',
            },
          },
          required: ['databaseId', 'collectionId', 'documentId'],
        },
      },
      {
        name: 'create_document',
        description: 'Create a new document in a collection',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
            collectionId: {
              type: 'string',
              description: 'The collection ID',
            },
            documentId: {
              type: 'string',
              description: 'The document ID (optional, auto-generated if not provided)',
            },
            data: {
              type: 'object',
              description: 'The document data as JSON object',
            },
            permissions: {
              type: 'array',
              description: 'Permissions array (optional)',
              items: {
                type: 'string',
              },
            },
          },
          required: ['databaseId', 'collectionId', 'data'],
        },
      },
      {
        name: 'update_document',
        description: 'Update an existing document',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
            collectionId: {
              type: 'string',
              description: 'The collection ID',
            },
            documentId: {
              type: 'string',
              description: 'The document ID',
            },
            data: {
              type: 'object',
              description: 'The updated document data as JSON object',
            },
            permissions: {
              type: 'array',
              description: 'Permissions array (optional)',
              items: {
                type: 'string',
              },
            },
          },
          required: ['databaseId', 'collectionId', 'documentId', 'data'],
        },
      },
      {
        name: 'delete_document',
        description: 'Delete a document',
        inputSchema: {
          type: 'object',
          properties: {
            databaseId: {
              type: 'string',
              description: 'The database ID',
            },
            collectionId: {
              type: 'string',
              description: 'The collection ID',
            },
            documentId: {
              type: 'string',
              description: 'The document ID',
            },
          },
          required: ['databaseId', 'collectionId', 'documentId'],
        },
      },
      {
        name: 'list_users',
        description: 'List all users in the Appwrite project',
        inputSchema: {
          type: 'object',
          properties: {
            queries: {
              type: 'array',
              description: 'Query filters (optional)',
              items: {
                type: 'string',
              },
            },
          },
        },
      },
      {
        name: 'get_user',
        description: 'Get a specific user by ID',
        inputSchema: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              description: 'The user ID',
            },
          },
          required: ['userId'],
        },
      },
      {
        name: 'create_user',
        description: 'Create a new user',
        inputSchema: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              description: 'The user ID (optional, auto-generated if not provided)',
            },
            email: {
              type: 'string',
              description: 'User email',
            },
            password: {
              type: 'string',
              description: 'User password',
            },
            name: {
              type: 'string',
              description: 'User name (optional)',
            },
          },
          required: ['email', 'password'],
        },
      },
      {
        name: 'list_buckets',
        description: 'List all storage buckets',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'list_files',
        description: 'List files in a bucket',
        inputSchema: {
          type: 'object',
          properties: {
            bucketId: {
              type: 'string',
              description: 'The bucket ID',
            },
            queries: {
              type: 'array',
              description: 'Query filters (optional)',
              items: {
                type: 'string',
              },
            },
          },
          required: ['bucketId'],
        },
      },
      {
        name: 'list_functions',
        description: 'List all cloud functions',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'list_teams',
        description: 'List all teams',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_databases': {
        const databasesList = await databases.list();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(databasesList, null, 2),
            },
          ],
        };
      }

      case 'list_collections': {
        const { databaseId } = args;
        const collections = await databases.listCollections(databaseId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(collections, null, 2),
            },
          ],
        };
      }

      case 'list_documents': {
        const { databaseId, collectionId, queries } = args;
        const documents = await databases.listDocuments(
          databaseId,
          collectionId,
          queries
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(documents, null, 2),
            },
          ],
        };
      }

      case 'get_document': {
        const { databaseId, collectionId, documentId } = args;
        const document = await databases.getDocument(
          databaseId,
          collectionId,
          documentId
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(document, null, 2),
            },
          ],
        };
      }

      case 'create_document': {
        const { databaseId, collectionId, documentId, data, permissions } = args;
        const document = await databases.createDocument(
          databaseId,
          collectionId,
          documentId || 'unique()',
          data,
          permissions
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(document, null, 2),
            },
          ],
        };
      }

      case 'update_document': {
        const { databaseId, collectionId, documentId, data, permissions } = args;
        const document = await databases.updateDocument(
          databaseId,
          collectionId,
          documentId,
          data,
          permissions
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(document, null, 2),
            },
          ],
        };
      }

      case 'delete_document': {
        const { databaseId, collectionId, documentId } = args;
        await databases.deleteDocument(databaseId, collectionId, documentId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Document deleted' }, null, 2),
            },
          ],
        };
      }

      case 'list_users': {
        const { queries } = args;
        const usersList = await users.list(queries);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(usersList, null, 2),
            },
          ],
        };
      }

      case 'get_user': {
        const { userId } = args;
        const user = await users.get(userId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(user, null, 2),
            },
          ],
        };
      }

      case 'create_user': {
        const { userId, email, password, name } = args;
        const user = await users.create(userId || 'unique()', email, undefined, password, name);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(user, null, 2),
            },
          ],
        };
      }

      case 'list_buckets': {
        const buckets = await storage.listBuckets();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(buckets, null, 2),
            },
          ],
        };
      }

      case 'list_files': {
        const { bucketId, queries } = args;
        const files = await storage.listFiles(bucketId, queries);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(files, null, 2),
            },
          ],
        };
      }

      case 'list_functions': {
        const functionsList = await functions.list();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(functionsList, null, 2),
            },
          ],
        };
      }

      case 'list_teams': {
        const teamsList = await teams.list();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(teamsList, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}\n${error.stack || ''}`,
        },
      ],
      isError: true,
    };
  }
});

// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'appwrite://databases',
        name: 'Appwrite Databases',
        description: 'List of all databases',
        mimeType: 'application/json',
      },
      {
        uri: 'appwrite://users',
        name: 'Appwrite Users',
        description: 'List of all users',
        mimeType: 'application/json',
      },
      {
        uri: 'appwrite://buckets',
        name: 'Appwrite Storage Buckets',
        description: 'List of all storage buckets',
        mimeType: 'application/json',
      },
      {
        uri: 'appwrite://functions',
        name: 'Appwrite Functions',
        description: 'List of all cloud functions',
        mimeType: 'application/json',
      },
    ],
  };
});

// Read resources
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {
    switch (uri) {
      case 'appwrite://databases': {
        const databasesList = await databases.list();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(databasesList, null, 2),
            },
          ],
        };
      }

      case 'appwrite://users': {
        const usersList = await users.list();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(usersList, null, 2),
            },
          ],
        };
      }

      case 'appwrite://buckets': {
        const buckets = await storage.listBuckets();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(buckets, null, 2),
            },
          ],
        };
      }

      case 'appwrite://functions': {
        const functionsList = await functions.list();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(functionsList, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown resource: ${uri}`);
    }
  } catch (error) {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/plain',
          text: `Error: ${error.message}`,
        },
      ],
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Appwrite MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error in main():', error);
  process.exit(1);
});
