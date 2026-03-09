#!/usr/bin/env node

/**
 * Check and validate Reown configuration
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Checking Reown Configuration...\n');

// Read .env file
const envPath = path.join(__dirname, '..', '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');

// Check for Reown Project ID
const projectIdMatch = envContent.match(/VITE_REOWN_PROJECT_ID=(.+)/);

if (!projectIdMatch) {
  console.log('❌ VITE_REOWN_PROJECT_ID not found in .env file\n');
  process.exit(1);
}

const projectId = projectIdMatch[1].trim();

if (projectId === 'your-reown-project-id-here' || projectId === '') {
  console.log('❌ Reown Project ID is not configured!\n');
  console.log('Current value:', projectId);
  console.log('\nTo fix this:');
  console.log('1. Visit: https://cloud.reown.com/');
  console.log('2. Sign in or create an account');
  console.log('3. Create a new project');
  console.log('4. Copy your Project ID');
  console.log('5. Update .env file:');
  console.log('   VITE_REOWN_PROJECT_ID=<your-project-id>\n');
  process.exit(1);
}

// Validate format (should be a UUID-like string)
if (projectId.length < 20) {
  console.log('⚠️  Warning: Project ID seems too short');
  console.log('Current value:', projectId);
  console.log('Expected format: A long alphanumeric string (UUID-like)\n');
  process.exit(1);
}

console.log('✅ Reown Project ID is configured');
console.log('Project ID:', projectId.substring(0, 10) + '...' + projectId.substring(projectId.length - 10));
console.log('\n✅ Configuration looks good!\n');

// Check if frontend config file exists
const configPath = path.join(__dirname, '..', 'frontend', 'config', 'reown-config.ts');
if (fs.existsSync(configPath)) {
  console.log('✅ Frontend config file exists: frontend/config/reown-config.ts');
} else {
  console.log('⚠️  Warning: Frontend config file not found');
  console.log('Expected: frontend/config/reown-config.ts\n');
}

console.log('\nNext steps:');
console.log('1. Start Redis: npm run redis:start');
console.log('2. Start Backend: npm run backend');
console.log('3. Start Frontend: npm run dev');
console.log('4. Open browser: http://localhost:5173\n');
