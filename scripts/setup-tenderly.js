/**
 * Tenderly Virtual TestNet Setup Helper
 * Helps configure Tenderly Virtual TestNets
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║         Tenderly Virtual TestNet Setup Helper            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`);

console.log('📋 Setup Instructions:\n');

console.log('1️⃣  Create Virtual TestNets in Tenderly Dashboard');
console.log('   → Go to: https://dashboard.tenderly.co/');
console.log('   → Click "Virtual TestNets" in sidebar');
console.log('   → Click "Create Virtual TestNet"\n');

console.log('2️⃣  Configure Virtual Mainnet');
console.log('   → Base Network: Ethereum Mainnet');
console.log('   → Name: TotiBase Virtual Mainnet');
console.log('   → Chain ID: 73571 (or your choice)');
console.log('   → Enable Public Explorer: ✓');
console.log('   → Click "Create"\n');

console.log('3️⃣  Configure Virtual Sepolia (Optional)');
console.log('   → Base Network: Sepolia');
console.log('   → Name: TotiBase Virtual Sepolia');
console.log('   → Chain ID: 73572 (or your choice)');
console.log('   → Enable Public Explorer: ✓');
console.log('   → Click "Create"\n');

console.log('4️⃣  Copy RPC URLs');
console.log('   → Open your Virtual TestNet');
console.log('   → Copy "Public RPC URL"');
console.log('   → Copy "Admin RPC URL"');
console.log('   → Copy "Explorer URL"\n');

console.log('5️⃣  Update .env file');
console.log('   → Add the following variables:\n');

console.log('# Virtual Mainnet');
console.log('VITE_TENDERLY_VIRTUAL_MAINNET_RPC=<your-public-rpc-url>');
console.log('VITE_TENDERLY_VIRTUAL_MAINNET_ADMIN_RPC=<your-admin-rpc-url>');
console.log('VITE_TENDERLY_VIRTUAL_MAINNET_CHAIN_ID=73571');
console.log('VITE_TENDERLY_VIRTUAL_MAINNET_EXPLORER=<your-explorer-url>\n');

console.log('# Virtual Sepolia (Optional)');
console.log('VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC=<your-public-rpc-url>');
console.log('VITE_TENDERLY_VIRTUAL_SEPOLIA_ADMIN_RPC=<your-admin-rpc-url>');
console.log('VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID=73572');
console.log('VITE_TENDERLY_VIRTUAL_SEPOLIA_EXPLORER=<your-explorer-url>\n');

console.log('6️⃣  Verify Configuration');
console.log('   → Run: npm run dev');
console.log('   → Connect wallet');
console.log('   → Look for Tenderly networks in network switcher\n');

console.log('📚 Documentation:');
console.log('   → See TENDERLY_INTEGRATION.md for detailed guide');
console.log('   → Tenderly Docs: https://docs.tenderly.co/virtual-testnets\n');

// Check if .env exists
const envPath = path.join(__dirname, '..', '.env');
const envExamplePath = path.join(__dirname, '..', '.env.example');

if (!fs.existsSync(envPath)) {
  console.log('⚠️  .env file not found!');
  console.log('   → Copy .env.example to .env');
  console.log('   → Run: cp .env.example .env\n');
} else {
  const envContent = fs.readFileSync(envPath, 'utf-8');

  const hasMainnetRPC = envContent.includes('VITE_TENDERLY_VIRTUAL_MAINNET_RPC=');
  const hasSepoliaRPC = envContent.includes('VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC=');

  if (!hasMainnetRPC && !hasSepoliaRPC) {
    console.log('⚠️  Tenderly variables not found in .env');
    console.log('   → Add the variables shown above to your .env file\n');
  } else {
    console.log('✅ Tenderly variables found in .env');

    if (hasMainnetRPC) {
      const mainnetRPC = envContent.match(/VITE_TENDERLY_VIRTUAL_MAINNET_RPC=(.+)/)?.[1];
      if (mainnetRPC && mainnetRPC !== '<your-public-rpc-url>' && !mainnetRPC.includes('your-vnet-id')) {
        console.log('   ✓ Virtual Mainnet configured');
      } else {
        console.log('   ⚠️  Virtual Mainnet RPC needs to be updated');
      }
    }

    if (hasSepoliaRPC) {
      const sepoliaRPC = envContent.match(/VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC=(.+)/)?.[1];
      if (sepoliaRPC && sepoliaRPC !== '<your-public-rpc-url>' && !sepoliaRPC.includes('your-vnet-id')) {
        console.log('   ✓ Virtual Sepolia configured');
      } else {
        console.log('   ⚠️  Virtual Sepolia RPC needs to be updated');
      }
    }
    console.log('');
  }
}

console.log('🚀 Quick Start:');
console.log('   1. Create Virtual TestNets in Tenderly Dashboard');
console.log('   2. Copy RPC URLs to .env');
console.log('   3. Run: npm run dev');
console.log('   4. Connect wallet and switch to Tenderly network');
console.log('   5. Start building!\n');

console.log('💡 Tips:');
console.log('   → Use Admin RPC for custom methods (setBalance, etc.)');
console.log('   → Use Public RPC for standard operations');
console.log('   → Fund test accounts with tenderly_setBalance');
console.log('   → Simulate transactions before sending');
console.log('   → Debug with transaction traces\n');

console.log('Need help? Check TENDERLY_INTEGRATION.md\n');
