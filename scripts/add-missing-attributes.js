#!/usr/bin/env node
/**
 * Script para adicionar atributos em falta às coleções do Appwrite
 * Executa: node scripts/add-missing-attributes.js
 */

import { Client, Databases } from 'node-appwrite';

const client = new Client()
  .setEndpoint('https://appwrite.wiot.network/v1')
  .setProject('opstop')
  .setKey(process.env.APPWRITE_API_KEY || '');

const databases = new Databases(client);
const DATABASE_ID = 'opstop';

// Attributes to add to posts collection
const POSTS_MISSING_ATTRIBUTES = [
  {
    key: 'allowReactions',
    type: 'boolean',
    required: true,
    default: true,
    description: 'Allow reactions on this post'
  },
  {
    key: 'allowComments',
    type: 'boolean',
    required: true,
    default: true,
    description: 'Allow comments on this post'
  }
];

async function addMissingAttributes() {
  try {
    console.log('🔧 Adicionando atributos em falta à coleção posts...\n');

    // Check current collection
    let collection;
    try {
      collection = await databases.getCollection(DATABASE_ID, 'posts');
      console.log('✅ Coleção posts encontrada');
    } catch (error) {
      console.error('❌ Coleção posts não encontrada:', error.message);
      return;
    }

    const existingAttributes = collection.attributes || [];
    console.log(`📊 Atributos existentes: ${existingAttributes.length}`);

    // Add missing attributes
    for (const attr of POSTS_MISSING_ATTRIBUTES) {
      const exists = existingAttributes.some(existing => existing.key === attr.key);
      
      if (exists) {
        console.log(`⚠️  Atributo '${attr.key}' já existe. A saltar...`);
        continue;
      }

      try {
        console.log(`➕ Adicionando atributo '${attr.key}'...`);
        
        if (attr.type === 'boolean') {
          await databases.createBooleanAttribute(
            DATABASE_ID,
            'posts',
            attr.key,
            attr.required,
            attr.default,
            false // array
          );
        }
        
        console.log(`   ✅ Atributo '${attr.key}' adicionado com sucesso`);
        
        // Wait a bit between attributes to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`   ❌ Erro ao adicionar atributo '${attr.key}':`, error.message);
      }
    }

    console.log('\n🎉 Processo concluído!');
    console.log('\n📝 Nota: Depois de adicionar os atributos, descomenta o código em appwritePosts.js para os usar.');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

// Check if API key is set
if (!process.env.APPWRITE_API_KEY) {
  console.error('❌ APPWRITE_API_KEY não definida no .env');
  process.exit(1);
}

addMissingAttributes();