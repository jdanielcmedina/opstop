#!/usr/bin/env node
/**
 * Script para criar buckets de storage no Appwrite
 * Executa: node scripts/create-storage-buckets.js
 */

import { Client, Storage } from 'node-appwrite';

const client = new Client()
  .setEndpoint('https://appwrite.wiot.network/v1')
  .setProject('opstop')
  .setKey(process.env.APPWRITE_API_KEY || '');

const storage = new Storage(client);

// Buckets to create
const BUCKETS = [
  {
    id: 'avatars',
    name: 'User Avatars',
    permissions: ['read("any")'],
    fileSecurity: false,
    enabled: true,
    maximumFileSize: 5000000, // 5MB
    allowedFileExtensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    compression: 'gzip',
    encryption: false,
    antivirus: false
  },
  {
    id: 'posts',
    name: 'Post Images',
    permissions: ['read("any")'],
    fileSecurity: false,
    enabled: true,
    maximumFileSize: 10000000, // 10MB
    allowedFileExtensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    compression: 'gzip',
    encryption: false,
    antivirus: false
  }
];

async function createBuckets() {
  try {
    console.log('🗂️  Criando buckets de storage...\n');

    // List existing buckets
    let existingBuckets = [];
    try {
      const bucketsResponse = await storage.listBuckets();
      existingBuckets = bucketsResponse.buckets.map(b => b.$id);
      console.log('📋 Buckets existentes:', existingBuckets);
    } catch (error) {
      console.log('⚠️  Não foi possível listar buckets existentes:', error.message);
    }

    // Create buckets
    for (const bucket of BUCKETS) {
      if (existingBuckets.includes(bucket.id)) {
        console.log(`⚠️  Bucket '${bucket.id}' já existe. A saltar...`);
        continue;
      }

      try {
        console.log(`➕ Criando bucket '${bucket.id}'...`);
        
        await storage.createBucket(
          bucket.id,
          bucket.name,
          bucket.permissions,
          bucket.fileSecurity,
          bucket.enabled,
          bucket.maximumFileSize,
          bucket.allowedFileExtensions,
          bucket.compression,
          bucket.encryption,
          bucket.antivirus
        );
        
        console.log(`   ✅ Bucket '${bucket.id}' criado com sucesso`);
        
        // Wait a bit between buckets to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`   ❌ Erro ao criar bucket '${bucket.id}':`, error.message);
      }
    }

    console.log('\n🎉 Processo concluído!');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

// Check if API key is set
if (!process.env.APPWRITE_API_KEY) {
  console.error('❌ APPWRITE_API_KEY não definida');
  process.exit(1);
}

createBuckets();