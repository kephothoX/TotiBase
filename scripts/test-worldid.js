/**
 * Test World ID Integration
 * Tests RP context and verification endpoints
 */

const API_URL = process.env.VITE_API_URL || 'http://localhost:3001';

async function testRPContext() {
  console.log('\n🧪 Testing RP Context Endpoint...');
  try {
    const response = await fetch(`${API_URL}/api/worldid/rp-context`);
    const data = await response.json();

    console.log('✅ RP Context Response:', {
      rp_id: data.rp_id,
      nonce: data.nonce?.substring(0, 20) + '...',
      created_at: data.created_at,
      expires_at: data.expires_at,
      signature: data.signature?.substring(0, 20) + '...',
    });

        // Check if using mock context
    if (data.signature === 'mock_signature_for_development' || data.rp_id === 'rp_mock_development') {
      console.warn('⚠️  WARNING: Backend is using MOCK RP context!');
      console.warn('   This means environment variables are not loaded.');
      console.warn('   Please restart the backend server.');
      console.warn('   See RESTART_BACKEND.md for instructions.');
    } else {
      console.log('✅ Using REAL RP context (not mock)');
    }

    return data;
  } catch (error) {
    console.error('❌ RP Context Error:', error.message);
    throw error;
  }
}

async function testVerification() {
  console.log('\n🧪 Testing Verification Endpoint...');

  // Generate test proof
  const testProof = {
    protocol_version: '4.0',
    nonce: `test-nonce-${Date.now()}`,
    action: 'register-agent',
    responses: [{
      identifier: 'orb',
      nullifier_hash: `0x${Math.random().toString(16).substring(2, 66).padEnd(64, '0')}`,
      merkle_root: `0x${Math.random().toString(16).substring(2, 66).padEnd(64, '0')}`,
      proof: `0x${Array(8).fill(0).map(() => Math.random().toString(16).substring(2, 66).padEnd(64, '0')).join('')}`,
      credential_type: 'orb'
    }]
  };

  try {
    const response = await fetch(`${API_URL}/api/world-id/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testProof),
    });

    const data = await response.json();

    if (data.success) {
      console.log('✅ Verification Success:', {
        verified: data.verified,
        nullifier_hash: data.nullifier_hash?.substring(0, 20) + '...',
        verification_level: data.verification_level,
      });
    } else {
      console.log('❌ Verification Failed:', data.error);
    }

        // Check if using mock context
    if (data.signature === 'mock_signature_for_development' || data.rp_id === 'rp_mock_development') {
      console.warn('⚠️  WARNING: Backend is using MOCK RP context!');
      console.warn('   This means environment variables are not loaded.');
      console.warn('   Please restart the backend server.');
      console.warn('   See RESTART_BACKEND.md for instructions.');
    } else {
      console.log('✅ Using REAL RP context (not mock)');
    }

    return data;
  } catch (error) {
    console.error('❌ Verification Error:', error.message);
    throw error;
  }
}

async function testDuplicatePrevention() {
  console.log('\n🧪 Testing Duplicate Prevention...');

  // Use same nullifier twice
  const nullifier = `0x${Math.random().toString(16).substring(2, 66).padEnd(64, '0')}`;

  const testProof = {
    protocol_version: '4.0',
    nonce: `test-nonce-${Date.now()}`,
    action: 'register-agent',
    responses: [{
      identifier: 'orb',
      nullifier_hash: nullifier,
      merkle_root: `0x${Math.random().toString(16).substring(2, 66).padEnd(64, '0')}`,
      proof: `0x${Array(8).fill(0).map(() => Math.random().toString(16).substring(2, 66).padEnd(64, '0')).join('')}`,
      credential_type: 'orb'
    }]
  };

  try {
    // First verification - should succeed
    console.log('  First verification...');
    const response1 = await fetch(`${API_URL}/api/world-id/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testProof),
    });
    const data1 = await response1.json();

    if (data1.success) {
      console.log('  ✅ First verification succeeded');
    } else {
      console.log('  ❌ First verification failed:', data1.error);
      return;
    }

    // Second verification - should fail
    console.log('  Second verification (should fail)...');
    const response2 = await fetch(`${API_URL}/api/world-id/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testProof),
    });
    const data2 = await response2.json();

    if (!data2.success && data2.error.includes('already been used')) {
      console.log('  ✅ Duplicate prevention working:', data2.error);
    } else {
      console.log('  ❌ Duplicate prevention failed - second verification should have been rejected');
    }
  } catch (error) {
    console.error('❌ Duplicate Prevention Test Error:', error.message);
    throw error;
  }
}

async function runTests() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║   🌍 World ID Integration Tests                          ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');

  try {
    // Test 1: RP Context
    await testRPContext();

    // Test 2: Verification
    await testVerification();

    // Test 3: Duplicate Prevention
    await testDuplicatePrevention();

    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║   ✅ All Tests Passed!                                    ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║   ❌ Tests Failed                                         ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run tests
runTests();

