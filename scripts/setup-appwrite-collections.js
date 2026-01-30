#!/usr/bin/env node
/**
 * Script para criar/configurar todas as coleções no Appwrite
 * Executa: node scripts/setup-appwrite-collections.js
 */

import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1')
  .setProject(process.env.APPWRITE_PROJECT_ID || 'opstop')
  .setKey(process.env.APPWRITE_API_KEY || '');

const databases = new Databases(client);
const DATABASE_ID = 'opstop';

// Collection definitions
const collections = [
  {
    id: 'users',
    name: 'Users',
    attributes: [
      { key: 'email', type: 'string', size: 255, required: true },
      { key: 'username', type: 'string', size: 50, required: true },
      { key: 'name', type: 'string', size: 255, required: false },
      { key: 'avatar', type: 'string', size: 500, required: false },
      { key: 'reputation', type: 'integer', required: true, default: 0 },
      { key: 'points', type: 'integer', required: true, default: 0 },
      { key: 'level', type: 'enum', elements: ['novato', 'experiente', 'veterano'], required: true, default: 'novato' },
      { key: 'role', type: 'enum', elements: ['user', 'admin', 'moderator'], required: true, default: 'user' },
      { key: 'subscriptionPlan', type: 'enum', elements: ['free', 'premium'], required: true, default: 'free' },
      { key: 'isAuthorityAgent', type: 'boolean', required: true, default: false },
      { key: 'authorityType', type: 'enum', elements: ['GNR', 'PSP', 'PJ'], required: false },
      { key: 'website', type: 'string', size: 500, required: false },
      { key: 'facebook', type: 'string', size: 500, required: false },
      { key: 'googleid', type: 'string', size: 255, required: false },
      { key: 'favoriteDistricts', type: 'string', size: 65535, required: false } // JSON stored as string
    ],
    indexes: [
      { key: 'idx_email', type: 'key', attributes: ['email'] },
      { key: 'idx_username', type: 'key', attributes: ['username'] },
      { key: 'idx_role', type: 'key', attributes: ['role'] },
      { key: 'idx_points', type: 'key', attributes: ['points'] }
    ]
  },
  {
    id: 'posts',
    name: 'Posts',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'title', type: 'string', size: 255, required: true },
      { key: 'description', type: 'string', size: 65535, required: false },
      { key: 'category', type: 'enum', elements: ['stop', 'accident', 'roubados', 'condicionamentos', 'other'], required: true },
      { key: 'district', type: 'string', size: 100, required: true },
      { key: 'latitude', type: 'double', required: false },
      { key: 'longitude', type: 'double', required: false },
      { key: 'address', type: 'string', size: 500, required: false },
      { key: 'imageUrl', type: 'string', size: 500, required: false },
      { key: 'isActive', type: 'boolean', required: true, default: true },
      { key: 'viewCount', type: 'integer', required: true, default: 0 },
      { key: 'allowReactions', type: 'boolean', required: true, default: true },
      { key: 'allowComments', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_category', type: 'key', attributes: ['category'] },
      { key: 'idx_district', type: 'key', attributes: ['district'] },
      { key: 'idx_isActive', type: 'key', attributes: ['isActive'] },
      { key: 'idx_createdAt', type: 'key', attributes: ['$createdAt'] }
    ]
  },
  {
    id: 'comments',
    name: 'Comments',
    attributes: [
      { key: 'postId', type: 'string', size: 255, required: true },
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'parentCommentId', type: 'string', size: 255, required: false },
      { key: 'content', type: 'string', size: 65535, required: true },
      { key: 'imageUrl', type: 'string', size: 500, required: false },
      { key: 'isActive', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_postId', type: 'key', attributes: ['postId'] },
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_parentCommentId', type: 'key', attributes: ['parentCommentId'] },
      { key: 'idx_isActive', type: 'key', attributes: ['isActive'] }
    ]
  },
  {
    id: 'reactions',
    name: 'Reactions',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'targetType', type: 'enum', elements: ['post', 'comment'], required: true },
      { key: 'targetId', type: 'string', size: 255, required: true },
      { key: 'reactionType', type: 'enum', elements: ['like', 'dislike'], required: true },
      { key: 'isActive', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_target', type: 'key', attributes: ['targetType', 'targetId'] },
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_reactionType', type: 'key', attributes: ['reactionType'] },
      { key: 'idx_unique', type: 'unique', attributes: ['userId', 'targetType', 'targetId', 'isActive'] }
    ]
  },
  {
    id: 'pinnedMessages',
    name: 'Pinned Messages',
    attributes: [
      { key: 'title', type: 'string', size: 255, required: true },
      { key: 'content', type: 'string', size: 65535, required: true },
      { key: 'scope', type: 'enum', elements: ['national', 'district'], required: true },
      { key: 'district', type: 'string', size: 100, required: false },
      { key: 'startDate', type: 'datetime', required: true },
      { key: 'endDate', type: 'datetime', required: true },
      { key: 'isActive', type: 'boolean', required: true, default: true },
      { key: 'createdBy', type: 'string', size: 255, required: true },
      { key: 'allowReactions', type: 'boolean', required: true, default: true },
      { key: 'allowComments', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_scope', type: 'key', attributes: ['scope'] },
      { key: 'idx_district', type: 'key', attributes: ['district'] },
      { key: 'idx_isActive', type: 'key', attributes: ['isActive'] },
      { key: 'idx_startDate', type: 'key', attributes: ['startDate'] },
      { key: 'idx_endDate', type: 'key', attributes: ['endDate'] }
    ]
  },
  {
    id: 'reports',
    name: 'Reports',
    attributes: [
      { key: 'reporterId', type: 'string', size: 255, required: true },
      { key: 'targetType', type: 'enum', elements: ['post', 'comment'], required: true },
      { key: 'targetId', type: 'string', size: 255, required: true },
      { key: 'reason', type: 'enum', elements: ['spam', 'harassment', 'inappropriate', 'misinformation', 'other'], required: true },
      { key: 'description', type: 'string', size: 65535, required: false },
      { key: 'status', type: 'enum', elements: ['pending', 'reviewed', 'resolved', 'rejected'], required: true, default: 'pending' },
      { key: 'reviewedBy', type: 'string', size: 255, required: false },
      { key: 'reviewedAt', type: 'datetime', required: false }
    ],
    indexes: [
      { key: 'idx_target', type: 'key', attributes: ['targetType', 'targetId'] },
      { key: 'idx_reporterId', type: 'key', attributes: ['reporterId'] },
      { key: 'idx_status', type: 'key', attributes: ['status'] },
      { key: 'idx_unique', type: 'unique', attributes: ['reporterId', 'targetType', 'targetId'] }
    ]
  },
  {
    id: 'ads',
    name: 'Ads',
    attributes: [
      { key: 'title', type: 'string', size: 255, required: true },
      { key: 'description', type: 'string', size: 65535, required: false },
      { key: 'imageUrl', type: 'string', size: 500, required: false },
      { key: 'linkUrl', type: 'string', size: 500, required: false },
      { key: 'type', type: 'enum', elements: ['national', 'district'], required: true },
      { key: 'district', type: 'string', size: 100, required: false },
      { key: 'position', type: 'enum', elements: ['sidebar', 'feed'], required: true, default: 'sidebar' },
      { key: 'isActive', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_isActive', type: 'key', attributes: ['isActive'] },
      { key: 'idx_type', type: 'key', attributes: ['type'] },
      { key: 'idx_district', type: 'key', attributes: ['district'] },
      { key: 'idx_position', type: 'key', attributes: ['position'] }
    ]
  },
  {
    id: 'messages',
    name: 'Messages',
    attributes: [
      { key: 'senderId', type: 'string', size: 255, required: true },
      { key: 'receiverId', type: 'string', size: 255, required: true },
      { key: 'content', type: 'string', size: 65535, required: true },
      { key: 'imageUrl', type: 'string', size: 500, required: false },
      { key: 'isRead', type: 'boolean', required: true, default: false }
    ],
    indexes: [
      { key: 'idx_senderId', type: 'key', attributes: ['senderId'] },
      { key: 'idx_receiverId', type: 'key', attributes: ['receiverId'] },
      { key: 'idx_isRead', type: 'key', attributes: ['isRead'] },
      { key: 'idx_conversation', type: 'key', attributes: ['senderId', 'receiverId'] }
    ]
  },
  {
    id: 'validations',
    name: 'Validations',
    attributes: [
      { key: 'postId', type: 'string', size: 255, required: true },
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'isValid', type: 'boolean', required: true },
      { key: 'isActive', type: 'boolean', required: true, default: true }
    ],
    indexes: [
      { key: 'idx_postId', type: 'key', attributes: ['postId'] },
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_isValid', type: 'key', attributes: ['isValid'] },
      { key: 'idx_unique', type: 'unique', attributes: ['postId', 'userId', 'isActive'] }
    ]
  },
  {
    id: 'subscriptions',
    name: 'Subscriptions',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'plan', type: 'enum', elements: ['free', 'premium'], required: true },
      { key: 'status', type: 'enum', elements: ['active', 'cancelled', 'expired'], required: true },
      { key: 'startDate', type: 'datetime', required: true },
      { key: 'endDate', type: 'datetime', required: false },
      { key: 'paymentMethod', type: 'string', size: 50, required: false },
      { key: 'paymentId', type: 'string', size: 255, required: false },
      { key: 'amount', type: 'double', required: false },
      { key: 'period', type: 'enum', elements: ['monthly', 'yearly'], required: false }
    ],
    indexes: [
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_status', type: 'key', attributes: ['status'] },
      { key: 'idx_endDate', type: 'key', attributes: ['endDate'] }
    ]
  },
  {
    id: 'moderators',
    name: 'Moderators',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'district', type: 'string', size: 100, required: true }
    ],
    indexes: [
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_district', type: 'key', attributes: ['district'] },
      { key: 'idx_unique', type: 'unique', attributes: ['userId', 'district'] }
    ]
  },
  {
    id: 'moderationActions',
    name: 'Moderation Actions',
    attributes: [
      { key: 'moderatorId', type: 'string', size: 255, required: true },
      { key: 'targetType', type: 'enum', elements: ['post', 'comment'], required: true },
      { key: 'targetId', type: 'string', size: 255, required: true },
      { key: 'reason', type: 'string', size: 65535, required: true }
    ],
    indexes: [
      { key: 'idx_moderatorId', type: 'key', attributes: ['moderatorId'] },
      { key: 'idx_target', type: 'key', attributes: ['targetType', 'targetId'] }
    ]
  },
  {
    id: 'magicLinks',
    name: 'Magic Links',
    attributes: [
      { key: 'token', type: 'string', size: 500, required: true },
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'email', type: 'string', size: 255, required: true },
      { key: 'expiresAt', type: 'datetime', required: true }
    ],
    indexes: [
      { key: 'idx_token', type: 'key', attributes: ['token'] },
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_expiresAt', type: 'key', attributes: ['expiresAt'] }
    ]
  },
  {
    id: 'activityLogs',
    name: 'Activity Logs',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: false },
      { key: 'actionType', type: 'string', size: 50, required: true },
      { key: 'targetType', type: 'string', size: 50, required: false },
      { key: 'targetId', type: 'string', size: 255, required: false },
      { key: 'ipAddress', type: 'string', size: 45, required: false },
      { key: 'metadata', type: 'string', size: 65535, required: false } // JSON stored as string
    ],
    indexes: [
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_actionType', type: 'key', attributes: ['actionType'] },
      { key: 'idx_target', type: 'key', attributes: ['targetType', 'targetId'] }
    ]
  },
  {
    id: 'deletedConversations',
    name: 'Deleted Conversations',
    attributes: [
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'otherUserId', type: 'string', size: 255, required: true }
    ],
    indexes: [
      { key: 'idx_userId', type: 'key', attributes: ['userId'] },
      { key: 'idx_otherUserId', type: 'key', attributes: ['otherUserId'] },
      { key: 'idx_unique', type: 'unique', attributes: ['userId', 'otherUserId'] }
    ]
  }
];

async function createCollection(collectionDef) {
  try {
    console.log(`\n📦 Criando coleção: ${collectionDef.name} (${collectionDef.id})...`);
    
    // Check if collection exists
    try {
      await databases.getCollection(DATABASE_ID, collectionDef.id);
      console.log(`   ⚠️  Coleção ${collectionDef.id} já existe. A saltar...`);
      return;
    } catch (error) {
      // Collection doesn't exist, create it
    }

    // Create collection
    await databases.createCollection(
      DATABASE_ID,
      collectionDef.id,
      collectionDef.name,
      [
        'read("any")', // Anyone can read
        'create("users")', // Only authenticated users can create
        'update("users")', // Only authenticated users can update
        'delete("users")' // Only authenticated users can delete
      ]
    );

    console.log(`   ✅ Coleção criada`);

    // Add attributes
    for (const attr of collectionDef.attributes) {
      try {
        if (attr.type === 'string') {
          await databases.createStringAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.size,
            attr.required,
            attr.default,
            attr.array || false
          );
        } else if (attr.type === 'integer') {
          await databases.createIntegerAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.required,
            attr.min,
            attr.max,
            attr.default,
            attr.array || false
          );
        } else if (attr.type === 'boolean') {
          await databases.createBooleanAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.required,
            attr.default,
            attr.array || false
          );
        } else if (attr.type === 'double') {
          await databases.createFloatAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.required,
            attr.min,
            attr.max,
            attr.default,
            attr.array || false
          );
        } else if (attr.type === 'datetime') {
          await databases.createDatetimeAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.required,
            attr.default,
            attr.array || false
          );
        } else if (attr.type === 'enum') {
          await databases.createEnumAttribute(
            DATABASE_ID,
            collectionDef.id,
            attr.key,
            attr.elements,
            attr.required,
            attr.default,
            attr.array || false
          );
        }
        console.log(`   ✅ Atributo ${attr.key} criado`);
      } catch (error) {
        console.log(`   ⚠️  Atributo ${attr.key} já existe ou erro: ${error.message}`);
      }
    }

    // Wait a bit for attributes to be ready
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Create indexes
    for (const index of collectionDef.indexes) {
      try {
        if (index.type === 'key') {
          await databases.createIndex(
            DATABASE_ID,
            collectionDef.id,
            index.key,
            index.type,
            index.attributes
          );
        } else if (index.type === 'unique') {
          await databases.createIndex(
            DATABASE_ID,
            collectionDef.id,
            index.key,
            'unique',
            index.attributes
          );
        }
        console.log(`   ✅ Índice ${index.key} criado`);
      } catch (error) {
        console.log(`   ⚠️  Índice ${index.key} já existe ou erro: ${error.message}`);
      }
    }

    console.log(`   ✅ Coleção ${collectionDef.id} configurada com sucesso`);
  } catch (error) {
    console.error(`   ❌ Erro ao criar coleção ${collectionDef.id}:`, error.message);
  }
}

async function main() {
  console.log('🚀 Iniciando configuração das coleções Appwrite...\n');
  console.log(`📊 Database: ${DATABASE_ID}`);
  console.log(`🌐 Endpoint: ${process.env.APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1'}\n`);

  // Check if database exists
  try {
    await databases.get(DATABASE_ID);
    console.log(`✅ Database ${DATABASE_ID} encontrado\n`);
  } catch (error) {
    console.error(`❌ Database ${DATABASE_ID} não encontrado. Cria-o primeiro no Appwrite.\n`);
    process.exit(1);
  }

  // Create all collections
  for (const collection of collections) {
    await createCollection(collection);
    // Wait between collections to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n✅ Configuração das coleções concluída!');
}

main().catch(error => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});
