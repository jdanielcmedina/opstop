#!/usr/bin/env node
/**
 * Script para testar upload de imagem
 */

import { Client, Storage, ID } from 'node-appwrite';
import fs from 'fs';

const client = new Client()
  .setEndpoint('https://appwrite.wiot.network/v1')
  .setProject('opstop');

const storage = new Storage(client);

async function testImageUpload() {
  try {
    console.log('🧪 Testando upload de imagem...\n');

    // Create a test image file (1x1 pixel PNG)
    const testImageBuffer = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE, 0x00, 0x00, 0x00,
      0x0C, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0xF8, 0x00, 0x00, 0x00,
      0x01, 0x00, 0x01, 0x5C, 0xC2, 0x5D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
    ]);

    // Try different bucket names
    const bucketsToTry = ['posts', 'avatars', 'uploads', 'images', 'default'];

    for (const bucketName of bucketsToTry) {
      try {
        console.log(`📁 Tentando bucket: ${bucketName}`);
        
        const fileId = ID.unique();
        // Create a proper File object
        const file = new File([testImageBuffer], 'test.png', { type: 'image/png' });
        
        const uploadedFile = await storage.createFile(
          bucketName,
          fileId,
          file,
          ['read("any")']
        );
        
        console.log(`✅ Upload bem-sucedido no bucket '${bucketName}'!`);
        console.log(`   File ID: ${uploadedFile.$id}`);
        console.log(`   File URL: https://appwrite.wiot.network/v1/storage/buckets/${bucketName}/files/${uploadedFile.$id}/view?project=opstop`);
        
        // Clean up - delete the test file
        try {
          await storage.deleteFile(bucketName, uploadedFile.$id);
          console.log(`   🗑️ Ficheiro de teste eliminado`);
        } catch (deleteError) {
          console.log(`   ⚠️ Não foi possível eliminar ficheiro de teste:`, deleteError.message);
        }
        
        return { bucketName, fileId: uploadedFile.$id };
        
      } catch (error) {
        console.log(`   ❌ Falhou: ${error.message}`);
      }
    }

    console.log('\n❌ Nenhum bucket funcional encontrado!');
    return null;

  } catch (error) {
    console.error('❌ Erro:', error.message);
    return null;
  }
}

testImageUpload();