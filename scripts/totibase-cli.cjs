#!/usr/bin/env node

/**
 * TotiBase CLI - Unified Management Tool
 * 
 * Consolidates all TotiBase operations into a single command-line interface
 * 
 * Usage:
 *   node scripts/totibase-cli.cjs <command> [options]
 *   npm run cli <command> [options]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

// Helper functions
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function error(message) {
  log(`❌ ${message}`, 'red');
}

function info(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function header(message) {
  log('\n' + '='.repeat(60), 'cyan');
  log(message, 'bright');
  log('='.repeat(60) + '\n', 'cyan');
}

function exec(command, options = {}) {
  try {
    return execSync(command, {
      stdio: options.silent ? 'pipe' : 'inherit',
      encoding: 'utf-8',
      ...options,
    });
  } catch (err) {
    if (!options.ignoreError) {
      error(`Command failed: ${command}`);
      if (err.stdout) console.log(err.stdout);
      if (err.stderr) console.error(err.stderr);
      process.exit(1);
    }
    return null;
  }
}

// Command implementations
const commands = {
  // Help command
  help() {
    header('🚀 TotiBase CLI - Unified Management Tool');
    
    log('Usage:', 'bright');
    log('  node scripts/totibase-cli.cjs <command> [options]');
    log('  npm run cli <command> [options]\n');
    
    log('Available Commands:', 'bright');
    log('\n📦 Setup & Installation:', 'cyan');
    log('  setup              - Install dependencies and compile contracts');
    log('  setup:full         - Full setup including workflows');
    log('  clean              - Clean build artifacts');
    log('  clean:all          - Deep clean (including node_modules)');
    
    log('\n🚀 Development:', 'cyan');
    log('  dev                - Start development server');
    log('  build              - Build for production');
    log('  preview            - Preview production build');
    
    log('\n🔧 Services:', 'cyan');
    log('  services:start     - Start all services (Redis, Backend, Frontend)');
    log('  services:stop      - Stop all services');
    log('  services:status    - Check service status');
    log('  services:restart   - Restart all services');
    
    log('\n🗄️  Redis:', 'cyan');
    log('  redis:start        - Start Redis container');
    log('  redis:stop         - Stop Redis container');
    log('  redis:cli          - Open Redis CLI');
    log('  redis:test         - Test Redis connection');
    
    log('\n🔗 Backend:', 'cyan');
    log('  backend:start      - Start backend API server');
    log('  backend:check      - Check backend configuration');
    
    log('\n📄 Smart Contracts:', 'cyan');
    log('  contracts:compile  - Compile smart contracts');
    log('  contracts:test     - Run contract tests');
    log('  contracts:coverage - Generate test coverage report');
    
    log('\n🚀 Deployment:', 'cyan');
    log('  deploy:tenderly    - Deploy to Tenderly Virtual Sepolia');
    log('  deploy:remaining   - Deploy remaining contracts');
    log('  deploy:all         - Deploy all contracts');
    log('  deploy:verify      - Verify deployment');
    
    log('\n⚡ CRE Workflows:', 'cyan');
    log('  workflow:install   - Install workflow dependencies');
    log('  workflow:validate  - Validate workflow configurations');
    log('  workflow:test      - Test workflows locally');
    log('  workflow:simulate  - Simulate workflow execution');
    log('  workflow:deploy    - Deploy workflows to CRE platform');
    log('  workflow:status    - Check workflow status');
    
    log('\n🌍 World ID:', 'cyan');
    log('  worldid:test       - Test World ID integration');
    log('  worldid:verify     - Verify World ID configuration');
    
    log('\n🔍 Status & Info:', 'cyan');
    log('  status             - Show complete system status');
    log('  info               - Show project information');
    log('  config             - Show configuration');
    log('  docs               - Open documentation');
    
    log('\n📊 Testing:', 'cyan');
    log('  test               - Run all tests');
    log('  test:unit          - Run unit tests');
    log('  test:integration   - Run integration tests');
    log('  test:e2e           - Run end-to-end tests');
    
    log('\n🛠️  Utilities:', 'cyan');
    log('  check              - Run all health checks');
    log('  migrate            - Run database migrations');
    log('  update:env         - Update .env with deployed addresses');
    
    log('\nExamples:', 'bright');
    log('  node scripts/totibase-cli.cjs setup');
    log('  node scripts/totibase-cli.cjs services:start');
    log('  node scripts/totibase-cli.cjs deploy:tenderly');
    log('  node scripts/totibase-cli.cjs status\n');
  },

  // Setup commands
  setup() {
    header('📦 Setting up TotiBase');
    info('Installing dependencies...');
    exec('npm install');
    info('Compiling contracts...');
    exec('npm run compile');
    success('Setup complete!');
  },

  'setup:full'() {
    header('📦 Full TotiBase Setup');
    info('Installing dependencies...');
    exec('npm install');
    info('Compiling contracts...');
    exec('npm run compile');
    info('Installing workflow dependencies...');
    exec('npm run workflow:install');
    success('Full setup complete!');
  },

  clean() {
    header('🧹 Cleaning build artifacts');
    exec('npm run clean');
    success('Clean complete!');
  },

  'clean:all'() {
    header('🧹 Deep cleaning project');
    exec('npm run clean:all');
    success('Deep clean complete!');
  },

  // Development commands
  dev() {
    header('🚀 Starting development server');
    exec('npm run dev');
  },

  build() {
    header('🏗️  Building for production');
    exec('npm run build');
    success('Build complete!');
  },

  preview() {
    header('👀 Previewing production build');
    exec('npm run preview');
  },

  // Service commands
  'services:start'() {
    header('🚀 Starting all services');
    info('Starting Redis...');
    exec('npm run redis:start', { ignoreError: true });
    info('Starting backend...');
    exec('npm run backend &', { ignoreError: true });
    info('Starting frontend...');
    exec('npm run dev');
  },

  'services:stop'() {
    header('🛑 Stopping all services');
    info('Stopping Redis...');
    exec('npm run redis:stop', { ignoreError: true });
    info('Stopping backend...');
    exec('pkill -f "node backend"', { ignoreError: true });
    success('Services stopped!');
  },

  'services:status'() {
    header('📊 Service Status');
    exec('npm run status');
  },

  'services:restart'() {
    commands['services:stop']();
    commands['services:start']();
  },

  // Redis commands
  'redis:start'() {
    header('🗄️  Starting Redis');
    exec('npm run redis:start');
    success('Redis started!');
  },

  'redis:stop'() {
    header('🛑 Stopping Redis');
    exec('npm run redis:stop');
    success('Redis stopped!');
  },

  'redis:cli'() {
    header('🗄️  Opening Redis CLI');
    exec('npm run redis:cli');
  },

  'redis:test'() {
    header('🧪 Testing Redis connection');
    exec('npm run redis:test');
  },

  // Backend commands
  'backend:start'() {
    header('🔗 Starting backend API');
    exec('npm run backend');
  },

  'backend:check'() {
    header('🔍 Checking backend configuration');
    exec('npm run backend:check');
  },

  // Contract commands
  'contracts:compile'() {
    header('📄 Compiling smart contracts');
    exec('npm run compile');
    success('Contracts compiled!');
  },

  'contracts:test'() {
    header('🧪 Testing smart contracts');
    exec('npm run test:contracts');
  },

  'contracts:coverage'() {
    header('📊 Generating test coverage');
    exec('npm run test:coverage');
  },

  // Deployment commands
  'deploy:tenderly'() {
    header('🚀 Deploying to Tenderly Virtual Sepolia');
    info('Network: Tenderly Virtual Sepolia (Chain ID 73572)');
    exec('npm run deploy:tenderly');
    success('Deployment complete!');
    info('Run "npm run cli update:env" to update .env with addresses');
  },

  'deploy:remaining'() {
    header('🚀 Deploying remaining contracts');
    exec('npm run deploy:remaining');
    success('Deployment complete!');
  },

  'deploy:all'() {
    header('🚀 Deploying all contracts');
    exec('npm run deploy:all');
    success('Deployment complete!');
  },

  'deploy:verify'() {
    header('🔍 Verifying deployment');
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    const latestFile = path.join(deploymentsDir, 'tenderlySepolia-latest.json');
    
    if (fs.existsSync(latestFile)) {
      const deployment = JSON.parse(fs.readFileSync(latestFile, 'utf-8'));
      log('\n📋 Deployed Contracts:', 'bright');
      for (const [name, address] of Object.entries(deployment.addresses || {})) {
        log(`  ${name}: ${address}`, 'green');
      }
      log(`\n🔗 Network: ${deployment.network}`, 'cyan');
      log(`🔗 Chain ID: ${deployment.chainId}`, 'cyan');
      log(`👤 Deployer: ${deployment.deployer}`, 'cyan');
      log(`📅 Timestamp: ${deployment.timestamp}\n`, 'cyan');
    } else {
      warning('No deployment found. Run "npm run cli deploy:tenderly" first.');
    }
  },

  // Workflow commands
  'workflow:install'() {
    header('📦 Installing workflow dependencies');
    exec('npm run workflow:install');
    success('Workflow dependencies installed!');
  },

  'workflow:validate'() {
    header('✅ Validating workflows');
    exec('npm run workflow:validate');
  },

  'workflow:test'() {
    header('🧪 Testing workflows');
    exec('npm run workflow:test');
  },

  'workflow:simulate'() {
    header('⚡ Simulating workflow');
    info('Available workflows:');
    log('  - agent-executor');
    log('  - payment-processor');
    log('  - reputation-updater');
    log('  - balance-checker');
    log('  - worldid-verifier\n');
    info('Run: npm run workflow:simulate:<workflow-name>');
  },

  'workflow:deploy'() {
    header('🚀 Deploying workflows');
    warning('This will deploy workflows to CRE platform');
    info('Run: npm run workflow:deploy:staging');
    info('Or: npm run workflow:deploy:production');
  },

  'workflow:status'() {
    header('📊 Workflow Status');
    exec('npm run workflow:status');
  },

  // World ID commands
  'worldid:test'() {
    header('🌍 Testing World ID integration');
    exec('npm run worldid:test');
  },

  'worldid:verify'() {
    header('🔍 Verifying World ID configuration');
    const envPath = path.join(__dirname, '..', '.env');
    if (fs.existsSync(envPath)) {
      const env = fs.readFileSync(envPath, 'utf-8');
      const hasAppId = env.includes('VITE_WORLD_APP_ID=');
      const hasAction = env.includes('VITE_WORLD_ID_ACTION=');
      
      if (hasAppId && hasAction) {
        success('World ID configuration found!');
      } else {
        warning('World ID configuration incomplete');
        info('Add VITE_WORLD_APP_ID and VITE_WORLD_ID_ACTION to .env');
      }
    } else {
      error('.env file not found');
    }
  },

  // Status commands
  status() {
    header('📊 TotiBase System Status');
    
    // Check services
    log('\n🔧 Services:', 'bright');
    const redisRunning = exec('docker ps | grep totibase-redis', { silent: true, ignoreError: true });
    log(`  Redis: ${redisRunning ? '✅ Running' : '❌ Stopped'}`, redisRunning ? 'green' : 'red');
    
    // Check deployment
    log('\n📄 Smart Contracts:', 'bright');
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    const latestFile = path.join(deploymentsDir, 'tenderlySepolia-latest.json');
    
    if (fs.existsSync(latestFile)) {
      const deployment = JSON.parse(fs.readFileSync(latestFile, 'utf-8'));
      const contractCount = Object.keys(deployment.addresses || {}).length;
      log(`  Deployed: ✅ ${contractCount} contracts`, 'green');
      log(`  Network: ${deployment.network} (Chain ID ${deployment.chainId})`, 'cyan');
    } else {
      log('  Deployed: ❌ No deployment found', 'red');
    }
    
    // Check configuration
    log('\n⚙️  Configuration:', 'bright');
    const envPath = path.join(__dirname, '..', '.env');
    if (fs.existsSync(envPath)) {
      const env = fs.readFileSync(envPath, 'utf-8');
      const hasGemini = env.includes('VITE_GEMINI_API_KEY=') && !env.includes('VITE_GEMINI_API_KEY=your-');
      const hasWorldID = env.includes('VITE_WORLD_APP_ID=') && !env.includes('VITE_WORLD_APP_ID=your-');
      const hasReown = env.includes('VITE_REOWN_PROJECT_ID=') && !env.includes('VITE_REOWN_PROJECT_ID=your-');
      
      log(`  Gemini AI: ${hasGemini ? '✅ Configured' : '⚠️  Not configured'}`, hasGemini ? 'green' : 'yellow');
      log(`  World ID: ${hasWorldID ? '✅ Configured' : '⚠️  Not configured'}`, hasWorldID ? 'green' : 'yellow');
      log(`  Reown: ${hasReown ? '✅ Configured' : '⚠️  Not configured'}`, hasReown ? 'green' : 'yellow');
    } else {
      log('  .env: ❌ Not found', 'red');
    }
    
    log('\n📚 Documentation:', 'bright');
    const docs = [
      'COMPLETE_PROJECT_STATUS.md',
      'DEPLOYMENT_SUMMARY.md',
      'TENDERLY_DEPLOYMENT_GUIDE.md',
      'CHAIN_ID_REFERENCE.md',
    ];
    docs.forEach(doc => {
      const exists = fs.existsSync(path.join(__dirname, '..', doc));
      log(`  ${doc}: ${exists ? '✅' : '❌'}`, exists ? 'green' : 'red');
    });
    
    log('');
  },

  info() {
    header('ℹ️  TotiBase Project Information');
    
    const packageJson = require('../package.json');
    
    log('\n📦 Project:', 'bright');
    log(`  Name: ${packageJson.name}`);
    log(`  Version: ${packageJson.version}`);
    log(`  Description: AI Agent Marketplace with World ID & Chainlink CRE`);
    
    log('\n🏗️  Architecture:', 'bright');
    log('  Frontend: React 18 + TypeScript + Vite');
    log('  Backend: Node.js + Express + Redis');
    log('  Contracts: Solidity 0.8.20 + Hardhat');
    log('  Workflows: Chainlink CRE + TypeScript');
    log('  Identity: World ID 4.0');
    log('  Wallet: Reown AppKit (WalletConnect v3)');
    
    log('\n📊 Statistics:', 'bright');
    log('  Smart Contracts: 14');
    log('  CRE Workflows: 8');
    log('  Frontend Components: 15+');
    log('  Services: 10+');
    
    log('\n🌐 Networks:', 'bright');
    log('  Development: Tenderly Virtual Sepolia (Chain ID 73572)');
    log('  Testnet: Ethereum Sepolia (Chain ID 11155111)');
    log('  Production: Ethereum Mainnet (Chain ID 1)');
    
    log('');
  },

  config() {
    header('⚙️  Configuration');
    
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) {
      error('.env file not found');
      info('Copy .env.example to .env and configure');
      return;
    }
    
    const env = fs.readFileSync(envPath, 'utf-8');
    const lines = env.split('\n').filter(line => 
      line.trim() && 
      !line.startsWith('#') && 
      line.includes('=')
    );
    
    log('\n🔑 Environment Variables:', 'bright');
    lines.forEach(line => {
      const [key, value] = line.split('=');
      const masked = value && value.length > 20 ? 
        value.substring(0, 10) + '...' + value.substring(value.length - 10) : 
        value;
      log(`  ${key}: ${masked || '(empty)'}`, value ? 'green' : 'yellow');
    });
    
    log('');
  },

  docs() {
    header('📚 Opening Documentation');
    info('Available documentation:');
    log('  - COMPLETE_PROJECT_STATUS.md - Project overview');
    log('  - DEPLOYMENT_SUMMARY.md - Deployment status');
    log('  - TENDERLY_DEPLOYMENT_GUIDE.md - Deployment guide');
    log('  - CHAIN_ID_REFERENCE.md - Chain ID explanation');
    log('  - QUICK_REFERENCE.md - Quick reference');
    log('  - README_DOCUMENTATION.md - Documentation index\n');
  },

  // Testing commands
  test() {
    header('🧪 Running all tests');
    exec('npm run test:all');
  },

  'test:unit'() {
    header('🧪 Running unit tests');
    exec('npm run test:unit');
  },

  'test:integration'() {
    header('🧪 Running integration tests');
    exec('npm run test:integration');
  },

  'test:e2e'() {
    header('🧪 Running end-to-end tests');
    warning('E2E tests not yet implemented');
  },

  // Utility commands
  check() {
    header('🔍 Running health checks');
    exec('npm run check-status');
    exec('npm run check-config');
  },

  migrate() {
    header('🔄 Running migrations');
    exec('npm run migrate:redis');
  },

  'update:env'() {
    header('📝 Updating .env with deployed addresses');
    exec('npm run update:env');
    success('.env updated!');
  },
};

// Main CLI logic
function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    commands.help();
    return;
  }

  if (commands[command]) {
    try {
      commands[command]();
    } catch (err) {
      error(`Command failed: ${err.message}`);
      process.exit(1);
    }
  } else {
    error(`Unknown command: ${command}`);
    info('Run "npm run cli help" to see available commands');
    process.exit(1);
  }
}

// Run CLI
if (require.main === module) {
  main();
}

module.exports = { commands };
