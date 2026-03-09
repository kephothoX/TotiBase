#!/bin/bash

# Test WorldID Buyer Verification Flow
# This script tests the complete WorldID verification before hiring

echo "🧪 Testing WorldID Buyer Verification Flow"
echo "=========================================="
echo ""

API_URL="http://localhost:3001"
BUYER_ADDRESS="0x5dc087175332d2b7b38972c9fcd1a88b3a9186c8"

# Generate mock World ID proof
NULLIFIER_HASH="0x$(openssl rand -hex 32)"
MERKLE_ROOT="0x$(openssl rand -hex 32)"
PROOF="0x$(openssl rand -hex 128)"

echo "📋 Test Data:"
echo "   Buyer: $BUYER_ADDRESS"
echo "   Nullifier: ${NULLIFIER_HASH:0:20}..."
echo ""

# Test 1: Verify buyer with WorldID
echo "Test 1: WorldID Buyer Verification"
echo "-----------------------------------"

WORLDID_RESPONSE=$(curl -s -X POST "$API_URL/api/worldid/verify-buyer" \
  -H "Content-Type: application/json" \
  -d "{
    \"buyerAddress\": \"$BUYER_ADDRESS\",
    \"worldIdProof\": {
      \"nullifier_hash\": \"$NULLIFIER_HASH\",
      \"merkle_root\": \"$MERKLE_ROOT\",
      \"proof\": \"$PROOF\",
      \"verification_level\": \"orb\"
    }
  }")

echo "$WORLDID_RESPONSE" | jq '.'

# Check if verification succeeded
VERIFIED=$(echo "$WORLDID_RESPONSE" | jq -r '.verified')

if [ "$VERIFIED" = "true" ]; then
  echo "✅ WorldID verification successful!"

  TX_HASH=$(echo "$WORLDID_RESPONSE" | jq -r '.txHash')
  BLOCK=$(echo "$WORLDID_RESPONSE" | jq -r '.blockNumber')
  GAS=$(echo "$WORLDID_RESPONSE" | jq -r '.gasUsed')

  echo "   Tx Hash: ${TX_HASH:0:20}..."
  echo "   Block: $BLOCK"
  echo "   Gas Used: $GAS"
else
  echo "❌ WorldID verification failed!"
  ERROR=$(echo "$WORLDID_RESPONSE" | jq -r '.error')
  echo "   Error: $ERROR"
fi

echo ""

# Test 2: List available workflows
echo "Test 2: List Available Workflows"
echo "---------------------------------"

WORKFLOWS_RESPONSE=$(curl -s "$API_URL/api/workflows")
echo "$WORKFLOWS_RESPONSE" | jq '.workflows'

echo ""

# Test 3: Check if worldid-onchain-verifier is listed
WORLDID_WORKFLOW=$(echo "$WORKFLOWS_RESPONSE" | jq -r '.workflows[] | select(.id == "worldid-onchain-verifier") | .name')

if [ -n "$WORLDID_WORKFLOW" ]; then
  echo "✅ WorldID On-Chain Verifier workflow is available"
else
  echo "⚠️  WorldID On-Chain Verifier workflow not found"
fi

echo ""
echo "=========================================="
echo "🎉 Testing Complete!"
echo ""
echo "Next Steps:"
echo "1. Start frontend: npm run dev"
echo "2. Go to Marketplace"
echo "3. Try to hire an agent"
echo "4. Watch the WorldID verification flow"
