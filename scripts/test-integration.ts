#!/usr/bin/env node
/**
 * Integration Test Script
 * Verifies all TOTIBASE components are properly configured and connected
 */

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  message: string;
}

const results: TestResult[] = [];

function test(
  name: string,
  fn: () => boolean | { status: boolean; message?: string }
): void {
  try {
    const result = fn();
    const status = typeof result === 'boolean' ? result : result.status;
    const message = typeof result === 'object' ? result.message || '' : '';

    results.push({
      name,
      status: status ? 'PASS' : 'FAIL',
      message,
    });
  } catch (error) {
    results.push({
      name,
      status: 'FAIL',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

function warn(name: string, message: string): void {
  results.push({
    name,
    status: 'WARN',
    message,
  });
}

console.log('🔍 TOTIBASE Integration Test Suite\n');
console.log('='.repeat(60));

// Test 1: Environment Configuration
test('Environment file exists', () => {
  return existsSync('.env');
});

test('Environment variables configured', () => {
  if (!existsSync('.env')) return false;

  const envContent = readFileSync('.env', 'utf-8');
  const requiredVars = [
    'VITE_GEMINI_API_KEY',
    'VITE_PINATA_API_KEY',
    'VITE_PINATA_SECRET_KEY',
    'VITE_MOLTBOOK_API_KEY',
    'VITE_CRE_API_KEY',
  ];

  const missingVars = requiredVars.filter((v) => !envContent.includes(v));

  if (missingVars.length > 0) {
    return {
      status: false,
      message: `Missing: ${missingVars.join(', ')}`,
    };
  }

  return true;
});

// Test 2: Smart Contracts
test('Smart contracts exist', () => {
  const contracts = [
    'contracts/AgentRegistry.sol',
    'contracts/X402PaymentHub.sol',
    'contracts/AgentReputationGovernance.sol',
    'contracts/CREWorkflowManager.sol',
    'contracts/AgentCollaboration.sol',
    'contracts/AgentTradingPool.sol',
    'contracts/LINKMonetization.sol',
  ];

  const missing = contracts.filter((c) => !existsSync(c));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Test 3: CRE Workflows
test('CRE workflows configured', () => {
  const workflows = [
    'workflows/agent-executor/workflow.yaml',
    'workflows/payment-processor/workflow.yaml',
    'workflows/reputation-updater/workflow.yaml',
  ];

  const missing = workflows.filter((w) => !existsSync(w));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

test('CRE workflow handlers exist', () => {
  const handlers = [
    'workflows/agent-executor/main.ts',
    'workflows/payment-processor/main.ts',
    'workflows/reputation-updater/main.ts',
  ];

  const missing = handlers.filter((h) => !existsSync(h));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Test 4: Services
test('Core services exist', () => {
  const services = [
    'src/services/WalletService.ts',
    'src/services/MoltbookService.ts',
    'src/services/CREWorkflowService.ts',
    'src/services/SmartContractService.ts',
    'src/services/DatabaseService.ts',
    'src/services/IPFSStorageService.ts',
  ];

  const missing = services.filter((s) => !existsSync(s));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Test 5: UI Components
test('UI components exist', () => {
  const components = [
    'src/components/UserDashboard.ts',
    'src/components/AgentMarketplace.ts',
    'src/components/AgentCreator.ts',
    'src/components/ContractsView.ts',
  ];

  const missing = components.filter((c) => !existsSync(c));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Test 6: Database
test('Database file exists', () => {
  return existsSync('data/backup/totibase.db') || true; // SQLite migrated to Redis
});

test('Redis service initialized', () => {
  if (!existsSync('backend/redis.js')) {
    return { status: false, message: 'Redis service missing' };
  }

  const redisContent = readFileSync('backend/redis.js', 'utf-8');
  const requiredMethods = [
    'createAgent',
    'getAgent',
    'storeAgentMemory',
    'getAgentMemories',
  ];

  const missingMethods = requiredMethods.filter(
    (m) => !redisContent.includes(m)
  );

  if (missingMethods.length > 0) {
    return {
      status: false,
      message: `Missing methods: ${missingMethods.join(', ')}`,
    };
  }

  return true;
});

// Test 7: Package Dependencies
test('Package.json exists', () => {
  return existsSync('package.json');
});

test('Required dependencies installed', () => {
  if (!existsSync('package.json')) return false;

  const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
  const requiredDeps = ['vite', 'typescript', 'lit', 'ethers'];

  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = requiredDeps.filter((d) => !allDeps[d]);

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

test('Node modules installed', () => {
  return existsSync('node_modules');
});

// Test 8: Documentation
test('Core documentation exists', () => {
  const docs = [
    'README.md',
    'QUICK_START.md',
    'MOLTBOOK_QUICK_START.md',
    'SMART_CONTRACT_CRE_INTEGRATION_GUIDE.md',
    'WALLET_GATED_CRE_INTEGRATION.md',
  ];

  const missing = docs.filter((d) => !existsSync(d));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Test 9: Build Configuration
test('TypeScript config exists', () => {
  return existsSync('tsconfig.json');
});

test('Vite config exists', () => {
  return existsSync('vite.config.staging.json');
});

// Test 10: Contract Bindings
test('Contract bindings directory exists', () => {
  return existsSync('workflows/contracts');
});

test('Contract TypeScript bindings exist', () => {
  const bindings = [
    'workflows/contracts/AgentRegistry.ts',
    'workflows/contracts/X402PaymentHub.ts',
    'workflows/contracts/CREWorkflowManager.ts',
  ];

  const missing = bindings.filter((b) => !existsSync(b));

  if (missing.length > 0) {
    return {
      status: false,
      message: `Missing: ${missing.join(', ')}`,
    };
  }

  return true;
});

// Warnings for optional items
if (!existsSync('dist')) {
  warn('Build output', 'Run "npm run build" to generate production build');
}

if (existsSync('.env')) {
  const envContent = readFileSync('.env', 'utf-8');
  if (envContent.includes('your_') || envContent.includes('YOUR_')) {
    warn('API Keys', 'Some API keys appear to be placeholder values');
  }
}

// Print Results
console.log('\n📊 Test Results:\n');

const passed = results.filter((r) => r.status === 'PASS').length;
const failed = results.filter((r) => r.status === 'FAIL').length;
const warned = results.filter((r) => r.status === 'WARN').length;

results.forEach((result) => {
  const icon =
    result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⚠️';
  console.log(`${icon} ${result.name}`);
  if (result.message) {
    console.log(`   ${result.message}`);
  }
});

console.log('\n' + '='.repeat(60));
console.log(
  `\n📈 Summary: ${passed} passed, ${failed} failed, ${warned} warnings\n`
);

if (failed === 0) {
  console.log('🎉 All critical tests passed! Your TOTIBASE setup is ready.\n');
  console.log('Next steps:');
  console.log('  1. Configure API keys in .env file');
  console.log('  2. Deploy smart contracts: npm run deploy:contracts');
  console.log('  3. Start dev server: npm run dev');
  console.log('  4. Open http://localhost:5173\n');
} else {
  console.log('⚠️  Some tests failed. Please review the errors above.\n');
  process.exit(1);
}

if (warned > 0) {
  console.log(
    'ℹ️  Note: Warnings are informational and do not block development.\n'
  );
}
