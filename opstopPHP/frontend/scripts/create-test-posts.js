#!/usr/bin/env node
/**
 * Script para criar posts de teste com imagens
 * Executa: node scripts/create-test-posts.js
 * 
 * Nota: Este script precisa de estar autenticado no Appwrite
 * ou usar uma API key para criar posts
 */

import { Client, Databases, Storage, ID, Account } from 'appwrite';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const APPWRITE_ENDPOINT = process.env.APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1';
const APPWRITE_PROJECT_ID = process.env.APPWRITE_PROJECT_ID || 'opstop';
const APPWRITE_API_KEY = process.env.APPWRITE_API_KEY || '';
const APPWRITE_DATABASE_ID = 'opstop';
const APPWRITE_STORAGE_BUCKET_ID = process.env.APPWRITE_STORAGE_BUCKET_ID || 'uploads';

// Initialize Appwrite client
const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

if (APPWRITE_API_KEY) {
  client.setKey(APPWRITE_API_KEY);
}

const databases = new Databases(client);
const storage = new Storage(client);
const account = new Account(client);

// Test posts data
const testPosts = [
  {
    title: 'Operação STOP em Lisboa',
    description: 'Operação STOP em curso na Avenida da Liberdade. Trânsito condicionado. Evitem a zona se possível.',
    category: 'stop',
    district: 'Lisboa',
    latitude: 38.7223,
    longitude: -9.1393,
    address: 'Avenida da Liberdade, Lisboa',
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop'
  },
  {
    title: 'Acidente na A5',
    description: 'Acidente automóvel na A5, sentido Cascais. Via parcialmente cortada. Cuidado ao circular.',
    category: 'accident',
    district: 'Lisboa',
    latitude: 38.7139,
    longitude: -9.1974,
    address: 'A5, Lisboa',
    imageUrl: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800&h=600&fit=crop'
  },
  {
    title: 'Veículo Roubado - Porto',
    description: 'Aviso: Veículo roubado na zona do Porto. Se virem este veículo, contactem as autoridades.',
    category: 'roubados',
    district: 'Porto',
    latitude: 41.1579,
    longitude: -8.6291,
    address: 'Centro do Porto',
    imageUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop'
  },
  {
    title: 'Obras na IC2',
    description: 'Obras de manutenção na IC2. Via reduzida a uma faixa. Previsão de atrasos.',
    category: 'condicionamentos',
    district: 'Setúbal',
    latitude: 38.5244,
    longitude: -8.8882,
    address: 'IC2, Setúbal',
    imageUrl: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&h=600&fit=crop'
  },
  {
    title: 'Operação STOP em Coimbra',
    description: 'Operação STOP em curso na zona de Coimbra. Controlos de trânsito em várias rotundas.',
    category: 'stop',
    district: 'Coimbra',
    latitude: 40.2033,
    longitude: -8.4103,
    address: 'Coimbra',
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop'
  }
];

/**
 * Download image from URL and convert to File/Blob
 */
async function downloadImage(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return buffer;
  } catch (error) {
    console.error(`Error downloading image from ${url}:`, error);
    return null;
  }
}

/**
 * Upload image to Appwrite Storage
 */
async function uploadImage(imageBuffer, filename) {
  try {
    const fileId = ID.unique();
    const uploadedFile = await storage.createFile(
      APPWRITE_STORAGE_BUCKET_ID,
      fileId,
      imageBuffer,
      ['read("any")']
    );
    
    const fileUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_STORAGE_BUCKET_ID}/files/${uploadedFile.$id}/view?project=${APPWRITE_PROJECT_ID}`;
    return { fileId: uploadedFile.$id, fileUrl };
  } catch (error) {
    console.error(`Error uploading image ${filename}:`, error);
    return null;
  }
}

/**
 * Create a test post
 */
async function createTestPost(postData, userId) {
  try {
    // Download and upload image
    let imageUrl = null;
    if (postData.imageUrl) {
      console.log(`  📥 Downloading image from ${postData.imageUrl}...`);
      const imageBuffer = await downloadImage(postData.imageUrl);
      if (imageBuffer) {
        console.log(`  📤 Uploading image to Appwrite Storage...`);
        const uploadResult = await uploadImage(imageBuffer, `test-${postData.category}.jpg`);
        if (uploadResult) {
          imageUrl = JSON.stringify([uploadResult.fileUrl]);
          console.log(`  ✅ Image uploaded: ${uploadResult.fileUrl}`);
        }
      }
    }

    // Create post document
    const post = await databases.createDocument(
      APPWRITE_DATABASE_ID,
      'posts',
      ID.unique(),
      {
        userId,
        title: postData.title,
        description: postData.description,
        category: postData.category,
        district: postData.district,
        latitude: postData.latitude,
        longitude: postData.longitude,
        address: postData.address,
        imageUrl,
        isActive: true,
        viewCount: 0
      },
      ['read("any")', `write("user:${userId}")`]
    );

    console.log(`  ✅ Post created: ${post.$id}`);
    return post;
  } catch (error) {
    console.error(`  ❌ Error creating post:`, error);
    return null;
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 Criando posts de teste com imagens...\n');
  console.log(`📊 Database: ${APPWRITE_DATABASE_ID}`);
  console.log(`🌐 Endpoint: ${APPWRITE_ENDPOINT}\n`);

  // Check authentication
  let userId = null;
  try {
    if (APPWRITE_API_KEY) {
      console.log('✅ Using API key for authentication\n');
      // With API key, we need to create posts as a specific user
      // For now, we'll need a user ID - you can pass it as an argument or use a test user
      userId = process.argv[2] || 'test-user-id';
      console.log(`⚠️  Using test user ID: ${userId}`);
      console.log(`   (To use a real user, pass the user ID as argument: node scripts/create-test-posts.js <userId>)\n`);
    } else {
      // Try to get current user
      const user = await account.get();
      userId = user.$id;
      console.log(`✅ Authenticated as: ${user.email} (${userId})\n`);
    }
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
    console.log('\n💡 Dicas:');
    console.log('   1. Set APPWRITE_API_KEY in .env file, or');
    console.log('   2. Login via Appwrite SDK first, or');
    console.log('   3. Pass a user ID as argument: node scripts/create-test-posts.js <userId>');
    process.exit(1);
  }

  // Create test posts
  const createdPosts = [];
  for (let i = 0; i < testPosts.length; i++) {
    const postData = testPosts[i];
    console.log(`\n📝 Creating post ${i + 1}/${testPosts.length}: ${postData.title}`);
    const post = await createTestPost(postData, userId);
    if (post) {
      createdPosts.push(post);
    }
    // Wait a bit between posts to avoid rate limits
    if (i < testPosts.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`\n✅ Criados ${createdPosts.length} posts de teste!`);
  console.log(`\n📋 Posts criados:`);
  createdPosts.forEach((post, i) => {
    console.log(`   ${i + 1}. ${post.title} (${post.$id})`);
  });
}

main().catch(error => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});
