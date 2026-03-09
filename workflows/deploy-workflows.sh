#!/bin/bash

# Deploy All TotiBase Chainlink CRE Workflows
# This script deploys all workflows to Chainlink CRE

set -e

echo "🚀 Deploying TotiBase Chainlink CRE Workflows"
echo "=============================================="

# Check if chainlink CLI is installed
if ! command -v chainlink &> /dev/null; then
    echo "❌ Chainlink CLI not found. Please install it first."
    echo "   Visit: https://docs.chain.link/chainlink-nodes/v1/running-a-chainlink-node"
    exit 1
fi

# Check environment variables
if [ -z "$WORKFLOW_SIGNER_ADDRESS" ]; then
    echo "❌ WORKFLOW_SIGNER_ADDRESS not set"
    exit 1
fi

if [ -z "$API_URL" ]; then
    echo "⚠️  API_URL not set, using default: http://localhost:3001"
    export API_URL="http://localhost:3001"
fi

# Network selection
NETWORK=${1:-sepolia}
echo "📡 Deploying to network: $NETWORK"
echo ""

# Deploy Balance Checker Workflow
echo "1️⃣  Deploying Balance Checker Workflow..."
echo "   Purpose: Verify wallet balance before operations"
cd balance-checker

if chainlink cre deploy workflow.yaml --network $NETWORK; then
    echo "   ✅ Balance Checker deployed successfully"
else
    echo "   ❌ Balance Checker deployment failed"
    exit 1
fi

cd ..
echo ""

# Deploy World ID On-Chain Verifier Workflow
echo "2️⃣  Deploying World ID On-Chain Verifier Workflow..."
echo "   Purpose: Verify World ID proofs on-chain"
cd worldid-onchain-verifier

if chainlink cre deploy workflow.yaml --network $NETWORK; then
    echo "   ✅ World ID On-Chain Verifier deployed successfully"
else
    echo "   ❌ World ID On-Chain Verifier deployment failed"
    exit 1
fi

cd ..
echo ""

# Summary
echo "=============================================="
echo "✅ All workflows deployed successfully!"
echo ""
echo "📋 Deployed Workflows:"
echo "   1. Balance Checker"
echo "   2. World ID On-Chain Verifier"
echo ""
echo "🔗 Network: $NETWORK"
echo "📍 API URL: $API_URL"
echo "🔑 Signer: $WORKFLOW_SIGNER_ADDRESS"
echo ""
echo "📝 Next Steps:"
echo "   1. Verify deployments: chainlink cre list --network $NETWORK"
echo "   2. Test workflows: npm run test:workflows"
echo "   3. Monitor executions: chainlink cre logs <workflow-id>"
echo ""
echo "📚 Documentation:"
echo "   - Balance Checker: workflows/balance-checker/README.md"
echo "   - World ID Verifier: workflows/worldid-onchain-verifier/README.md"
echo "   - Overview: workflows/WORKFLOWS_OVERVIEW.md"
echo ""
echo "🎉 Deployment complete!"
