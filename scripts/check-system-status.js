#!/usr/bin/env node

/**
 * Comprehensive System Status Checker
 * Checks all services and configurations
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const checks = {
  passed: [],
  warnings: [],
  failed: []
};

function logCheck(status, message) {
  const symbols = { pass: '✅', warn: '⚠️ ', fail: '❌' };
  console.log(`${symbols[status]} ${message}`);

  if (status === 'pass') checks.passed.push(message);
  else if (status === 'warn') checks.warnings.push(message);
  else checks.failed.push(message);
}

console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║                                                           ║');
console.log('║   🔍 TotiBase System Status Check                        ║');
console.log('║                                                           ║');
console.log('╚═══════════════════════════════════════════════════════════╝\n');

// Check 1: .env file exists
console.log('📋 Configuration Checks:\n');
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  logCheck('pass', '.env file exists');

  // Check Reown Project ID
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const projectIdMatch = envContent.match(/VITE_REOWN_PROJECT_ID=(.+)/);

  if (projectIdMatch) {
    const projectId = projectIdMatch[1].trim();
    if (projectId === 'your-reown-project-id-here' || projectId === '') {
      logCheck('fail', 'Reown Project ID not configured (get from https://cloud.reown.com/)');
    } else if (projectId.length < 20) {
      logCheck('warn', 'Reown Project ID seems invalid (too short)');
    } else {
      logCheck('pass', 'Reown Project ID configured');
    }
  } else {
    logCheck('fail', 'VITE_REOWN_PROJECT_ID not found in .env');
  }

  // Check Redis config
  const redisHost = envContent.match(/REDIS_HOST=(.+)/)?.[1]?.trim() || 'localhost';
  const redisPort = envContent.match(/REDIS_PORT=(.+)/)?.[1]?.trim() || '6379';
  logCheck('pass', `Redis configured: ${redisHost}:${redisPort}`);

} else {
  logCheck('fail', '.env file not found');
}

console.log('\n🐳 Docker & Redis Checks:\n');

// Check 2: Docker installed
try {
  await execAsync('docker --version');
  logCheck('pass', 'Docker is installed');

  // Check Redis container
  try {
    const { stdout } = await execAsync('docker ps --filter "name=totibase-redis" --format "{{.Names}}"');
    if (stdout.trim() === 'totibase-redis') {
      logCheck('pass', 'Redis container is running');

      // Test Redis connection
      try {
        const { stdout: pingResult } = await execAsync('docker exec totibase-redis redis-cli PING');
        if (pingResult.trim() === 'PONG') {
          logCheck('pass', 'Redis responds to PING');
        } else {
          logCheck('fail', 'Redis not responding correctly');
        }
      } catch (error) {
        logCheck('fail', 'Cannot connect to Redis');
      }
    } else {
      logCheck('warn', 'Redis container not running (run: npm run redis:start)');
    }
  } catch (error) {
    logCheck('warn', 'Redis container not found (run: npm run redis:start)');
  }
} catch (error) {
  logCheck('fail', 'Docker not installed or not running');
}

console.log('\n🔧 Backend Service Checks:\n');

// Check 3: Backend server
try {
  const response = await fetch('http://localhost:3001/health', {
    signal: AbortSignal.timeout(3000)
  });

  if (response.ok) {
    const data = await response.json();
    logCheck('pass', `Backend server running (v${data.version})`);

    if (data.redis?.connected) {
      logCheck('pass', 'Backend connected to Redis');
      logCheck('pass', `Database stats: ${data.stats.agents} agents, ${data.stats.purchases} purchases`);
    } else {
      logCheck('fail', 'Backend cannot connect to Redis');
    }
  } else {
    logCheck('warn', `Backend responding but status: ${response.status}`);
  }
} catch (error) {
  logCheck('warn', 'Backend server not running (run: npm run backend)');
}

console.log('\n🎨 Frontend Checks:\n');

// Check 4: Frontend config
const configPath = path.join(__dirname, '..', 'frontend', 'config', 'reown-config.ts');
if (fs.existsSync(configPath)) {
  logCheck('pass', 'Frontend config file exists');
} else {
  logCheck('fail', 'Frontend config file missing');
}

// Check if frontend is running
try {
  const response = await fetch('http://localhost:5173', {
    signal: AbortSignal.timeout(2000)
  });
  if (response.ok) {
    logCheck('pass', 'Frontend server running');
  } else {
    logCheck('warn', 'Frontend responding but may have issues');
  }
} catch (error) {
  logCheck('warn', 'Frontend server not running (run: npm run dev)');
}

console.log('\n📦 Dependencies Checks:\n');

// Check 5: node_modules
if (fs.existsSync(path.join(__dirname, '..', 'node_modules'))) {
  logCheck('pass', 'Dependencies installed');
} else {
  logCheck('fail', 'Dependencies not installed (run: npm install)');
}

// Check 6: Smart contracts compiled
if (fs.existsSync(path.join(__dirname, '..', 'artifacts'))) {
  logCheck('pass', 'Smart contracts compiled');
} else {
  logCheck('warn', 'Smart contracts not compiled (run: npm run compile)');
}

// Summary
console.log('\n╔═══════════════════════════════════════════════════════════╗');
console.log('║                                                           ║');
console.log('║   📊 Summary                                              ║');
console.log('║                                                           ║');
console.log('╚═══════════════════════════════════════════════════════════╝\n');

console.log(`✅ Passed:   ${checks.passed.length}`);
console.log(`⚠️  Warnings: ${checks.warnings.length}`);
console.log(`❌ Failed:   ${checks.failed.length}\n`);

if (checks.failed.length > 0) {
  console.log('🔴 Critical Issues:\n');
  checks.failed.forEach(issue => console.log(`   • ${issue}`));
  console.log('\n📖 See BACKEND_FIXES_GUIDE.md for detailed fixes\n');
}

if (checks.warnings.length > 0) {
  console.log('⚠️  Warnings:\n');
  checks.warnings.forEach(warning => console.log(`   • ${warning}`));
  console.log('');
}

if (checks.failed.length === 0 && checks.warnings.length === 0) {
  console.log('🎉 All systems operational!\n');
  console.log('Ready to use TotiBase:');
  console.log('  • Frontend: http://localhost:5173');
  console.log('  • Backend:  http://localhost:3001');
  console.log('  • Redis:    localhost:6379\n');
} else {
  console.log('🚀 Quick Start Commands:\n');
  console.log('  1. Start Redis:   npm run redis:start');
  console.log('  2. Start Backend: npm run backend');
  console.log('  3. Start Frontend: npm run dev');
  console.log('  4. Or use:        npm run quick-start\n');
}

process.exit(checks.failed.length > 0 ? 1 : 0);
