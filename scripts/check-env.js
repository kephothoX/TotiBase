/**
 * Check if environment variables are loaded correctly
 */
import 'dotenv/config';

console.log('\n🔍 Environment Variable Check\n');
console.log('================================');

const requiredVars = {
  'WORLD_RP_ID': process.env.WORLD_RP_ID,
  'RP_SIGNING_KEY': process.env.RP_SIGNING_KEY ? '✓ Set (hidden)' : undefined,
  'VITE_WORLD_APP_ID': process.env.VITE_WORLD_APP_ID,
  'VITE_WORLD_ID_ACTION': process.env.VITE_WORLD_ID_ACTION,
  'PORT': process.env.PORT,
};

let allSet = true;

for (const [key, value] of Object.entries(requiredVars)) {
  if (value) {
    console.log(`✅ ${key}: ${value}`);
  } else {
    console.log(`❌ ${key}: NOT SET`);
    allSet = false;
  }
}

console.log('================================\n');

if (allSet) {
  console.log('✅ All required environment variables are set!\n');
  process.exit(0);
} else {
  console.log('❌ Some environment variables are missing!\n');
  process.exit(1);
}
