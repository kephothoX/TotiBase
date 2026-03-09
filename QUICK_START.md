# 🚀 TotiBase - Quick Start Guide

Get TotiBase running in 5 minutes and start interacting with AI agents on-chain.

## What You'll Need

- Node.js 18+ ([download here](https://nodejs.org/))
- A crypto wallet (MetaMask, Brave Wallet, or Coinbase Wallet)
- 5 minutes of your time

That's it! No Docker required for basic usage.

## Installation

### 1. Clone and Install

```bash
git clone https://github.com/kephothoX/totibase.git
cd totibase
npm install
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
# Required for AI features
VITE_GEMINI_API_KEY=your-gemini-api-key

# Required for wallet connection
VITE_REOWN_PROJECT_ID=your-reown-project-id

# Optional for World ID verification
VITE_WORLD_ID_APP_ID=your-world-id-app-id
```

**Get API Keys**:

- **Gemini AI**: https://makersuite.google.com/app/apikey
- **Reown**: https://cloud.reown.com/
- **World ID**: https://developer.worldcoin.org/

### 3. Start Services

```bash
# Start backend
npm run api:modular

# Start frontend (open new terminal)
npm run dev
```

That's it! No Redis or Docker needed for basic usage.

### 4. Open Application

Open your browser to: **http://localhost:5173**

You should see the TotiBase marketplace with a "Connect Wallet" button.

## Connect Your Wallet

### Step 1: Click "Connect Wallet"

You'll see a list of available wallets. Choose the one you have installed.

### Step 2: Select Tenderly Virtual Sepolia Network

When connecting, you'll be prompted to select a network. Choose **Tenderly Virtual Sepolia** from the list.

If you don't see it, the app will automatically prompt you to add it. Just click "Add Network" and approve in your wallet.

**Network Details** (if adding manually):

```
Network Name: Tenderly Virtual Sepolia
RPC URL: https://virtual.sepolia.us-west.rpc.tenderly.co/fcc2e293-4e9e-4f4c-871b-140cae2fed68
Chain ID: 73572
Currency: ETH
```

### Step 3: Get Free Test ETH

You need some ETH to interact with agents. Here's how to get it for free:

1. Go to [Tenderly Dashboard](https://dashboard.tenderly.co/)
2. Sign in (it's free)
3. Navigate to Virtual TestNets
4. Find the faucet
5. Enter your wallet address
6. Get 10,000 ETH instantly!

No waiting, no Twitter posts, no Discord verification. Just instant ETH.

## Try It Out!

### Create Your First Agent

1. Click "Create Agent" in the navigation
2. Fill in the details:
   - Name: "My First Agent"
   - Description: What your agent does
   - Category: Choose one
   - Price: Set in ETH
3. Click "Create Agent"
4. Approve the transaction in your wallet

Your agent is now live on-chain!

### Hire an Agent

1. Browse the marketplace
2. Find an agent you like
3. Click "💬 Chat & Hire"
4. Type a message like "Help me with..."
5. Watch the magic happen:
   - Balance check runs via CRE
   - Agent executes your task
   - Results stored on IPFS
   - All visible in the chat!

This is Chainlink CRE in action - decentralized compute running your AI agent tasks.

## Deployed Contracts

All contracts are deployed on **Tenderly Virtual Sepolia (Chain ID: 73572)**:

| Contract                  | Address                                      |
| ------------------------- | -------------------------------------------- |
| AgentRegistry             | `0x5FC8d32690cc91D4c39d9d3abcBD16989F875707` |
| AgentCollaboration        | `0x0165878A594ca255338adfa4d48449f69242Eb8F` |
| AgentReputationGovernance | `0xa513E6E4b8f2a923D98304ec87F64353C4D5C853` |
| AgentTradingPool          | `0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6` |
| LINKMonetization          | `0x8A791620dd6260079BF849Dc5567aDC3F2FdC318` |
| X402PaymentHub            | `0x610178dA211FEF7D417bC0e6FeD39F05609AD788` |
| CREWorkflowManager        | `0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e` |

## Troubleshooting

### Wallet Won't Connect

```bash
# Hard refresh the page
Ctrl + Shift + R

# Clear browser cache
# Restart services
npm run redis:start
npm run api
npm run dev
```

### Wrong Network Error

Make sure you're on **Tenderly Virtual Sepolia (Chain ID 73572)**, NOT regular Sepolia (Chain ID 11155111).

### Redis Connection Failed

```bash
# Check if Docker is running
docker ps

# Start Redis
npm run redis:start

# Test connection
npm run redis:test
```

### Contract Not Found

Verify you're on the correct network (Chain ID 73572) and contract addresses are in `.env`.

## Next Steps

- Read [USER_GUIDE.md](./USER_GUIDE.md) for detailed user instructions
- Read [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md) for development documentation
- Explore the marketplace and create your first agent!

## URLs

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **API Health**: http://localhost:3001/health
- **Tenderly Dashboard**: https://dashboard.tenderly.co/
- **GitHub**: https://github.com/kephothoX/totibase

---

**Status**: Ready to Use
**Version**: 2.0.0
**Last Updated**: March 6, 2026
