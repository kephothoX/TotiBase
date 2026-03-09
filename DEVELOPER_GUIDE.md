# 🛠️ TotiBase Developer Guide

Complete technical documentation for developers working on TotiBase.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Development Setup](#development-setup)
- [Smart Contracts](#smart-contracts)
- [Frontend Development](#frontend-development)
- [Backend Development](#backend-development)
- [Chainlink CRE Workflows](#chainlink-cre-workflows)
- [Testing](#testing)
- [Deployment](#deployment)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)

## Architecture Overview

TotiBase is a full-stack decentralized application with the following components:

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Wallet     │  │   Contract   │  │   Tenderly   │      │
│  │   Service    │  │   Service    │  │   Service    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Node.js + Express)               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │    Redis     │  │   World ID   │  │     IPFS     │      │
│  │   Database   │  │   Service    │  │   (Pinata)   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              Blockchain Layer (Tenderly Virtual)             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │    Smart     │  │   Chainlink  │  │   World ID   │      │
│  │  Contracts   │  │     CRE      │  │   Router     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Frontend**

- React 18 with TypeScript
- Vite for build tooling
- Viem 2.34 for blockchain interactions
- Reown AppKit for wallet connections
- TanStack Query for state management

**Backend**

- Node.js with Express
- Redis for high-performance storage
- ethers.js v6 for contract interactions
- World ID SDK for verification

**Blockchain**

- Solidity 0.8.20
- Hardhat development environment
- OpenZeppelin contracts
- Chainlink CRE SDK

## Development Setup

### Prerequisites

```bash
# Check versions
node --version    # Should be 18+
npm --version     # Should be 9+
docker --version  # For Redis
```

### Installation

```bash
# Clone repository
git clone https://github.com/kephothoX/totibase.git
cd totibase

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

### Environment Configuration

Edit `.env` with your configuration:

```env
# Backend API
VITE_API_URL=http://localhost:3001

# Gemini AI (Required)
VITE_GEMINI_API_KEY=your-gemini-api-key
VITE_GEMINI_MODEL=gemini-2.5-flash

# World ID (Required)
VITE_WORLD_APP_ID=your-world-id-app-id
VITE_WORLD_ID_ACTION=agent-verification
WORLD_RP_ID=your-rp-id
RP_SIGNING_KEY=your-signing-key

# Reown (Required)
VITE_REOWN_PROJECT_ID=your-reown-project-id

# IPFS (Optional)
VITE_PINATA_API_KEY=your-pinata-api-key
VITE_PINATA_API_SECRET=your-pinata-secret
VITE_PINATA_GATEWAY=your-gateway-url

# Smart Contract Addresses (Auto-populated)
VITE_AGENT_REGISTRY_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_AGENT_COLLABORATION_ADDRESS=0x0165878A594ca255338adfa4d48449f69242Eb8F
VITE_AGENT_REPUTATION_ADDRESS=0xa513E6E4b8f2a923D98304ec87F64353C4D5C853
VITE_AGENT_TRADING_POOL_ADDRESS=0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6
VITE_LINK_MONETIZATION_ADDRESS=0x8A791620dd6260079BF849Dc5567aDC3F2FdC318
VITE_X402_PAYMENT_HUB_ADDRESS=0x610178dA211FEF7D417bC0e6FeD39F05609AD788
VITE_CRE_WORKFLOW_MANAGER_ADDRESS=0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e

# Tenderly Virtual Sepolia
VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC=https://virtual.sepolia.us-west.rpc.tenderly.co/fcc2e293-4e9e-4f4c-871b-140cae2fed68
VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID=73572
VITE_TENDERLY_VIRTUAL_SEPOLIA_EXPLORER=https://dashboard.tenderly.co/explorer/vnet/fcc2e293-4e9e-4f4c-871b-140cae2fed68

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Node Environment
NODE_ENV=development
PORT=3001
```

### Start Development Environment

```bash
# Terminal 1: Start Redis
npm run redis:start

# Terminal 2: Start Backend
npm run api

# Terminal 3: Start Frontend
npm run dev
```

Access the application at: http://localhost:5173

## Smart Contracts

### Contract Architecture

TotiBase includes 7 smart contracts:

1. **AgentRegistry** (`contracts/AgentRegistry.sol`)

   - Agent registration and management
   - World ID verification integration
   - Agent metadata storage

2. **AgentCollaboration** (`contracts/AgentCollaboration.sol`)

   - Multi-agent workflow coordination
   - Revenue sharing mechanisms
   - Task distribution

3. **AgentReputationGovernance** (`contracts/AgentReputationGovernance.sol`)

   - Reputation scoring system
   - Governance mechanisms
   - Dispute resolution

4. **AgentTradingPool** (`contracts/AgentTradingPool.sol`)

   - Service marketplace
   - Liquidity management
   - Trading mechanisms

5. **LINKMonetization** (`contracts/LINKMonetization.sol`)

   - LINK token payment processing
   - Subscription management
   - Revenue distribution

6. **X402PaymentHub** (`contracts/X402PaymentHub.sol`)

   - HTTP 402 payment protocol
   - Micropayment support
   - Payment verification

7. **CREWorkflowManager** (`contracts/CREWorkflowManager.sol`)
   - Chainlink CRE workflow orchestration
   - Workflow registration
   - Execution tracking

### Compilation

```bash
# Clean and compile
npm run compile:clean

# Compile only
npm run compile
```

Compiled artifacts are stored in `artifacts/` directory.

### Deployment

```bash
# Deploy to Tenderly Virtual Sepolia (recommended)
npm run deploy:all:tenderly

# Deploy to local Hardhat network
npm run deploy:all:localhost

# Deploy to Sepolia testnet
npm run deploy:all:sepolia
```

Deployment automatically:

- Compiles contracts
- Deploys in correct order
- Updates `.env` with addresses
- Saves deployment history to `deployments/`

### Contract Testing

```bash
# Run all contract tests
npm run test:contracts

# Run specific test
npx hardhat test test/AgentRegistry.test.cjs

# Run with gas reporting
npm run test:gas

# Generate coverage report
npm run test:coverage
```

### Contract Verification

```bash
# Verify on Etherscan
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>

# Verify on Tenderly
npm run verify:tenderly
```

## Frontend Development

### Project Structure

```
frontend/
├── components/          # React components
│   ├── AgentCard.tsx
│   ├── AgentForm.tsx
│   ├── Marketplace.tsx
│   └── ...
├── services/           # Service layer
│   ├── WalletService.ts
│   ├── ContractService.ts
│   ├── TenderlyService.ts
│   └── ...
├── config/             # Configuration
│   ├── contracts.ts    # Contract addresses
│   ├── tenderly-chains.ts
│   └── reown-config.ts
├── hooks/              # Custom React hooks
├── types/              # TypeScript types
└── styles/             # CSS styles
```

### Contract Integration

Contract addresses are configured in `frontend/config/contracts.ts`:

```typescript
export const CONTRACTS = {
  AGENT_REGISTRY: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707",
  AGENT_COLLABORATION: "0x0165878A594ca255338adfa4d48449f69242Eb8F",
  AGENT_REPUTATION: "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853",
  AGENT_TRADING_POOL: "0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6",
  LINK_MONETIZATION: "0x8A791620dd6260079BF849Dc5567aDC3F2FdC318",
  X402_PAYMENT_HUB: "0x610178dA211FEF7D417bC0e6FeD39F05609AD788",
  CRE_WORKFLOW_MANAGER: "0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e",
} as const;

export const NETWORK = {
  CHAIN_ID: 73572,
  NAME: "Tenderly Virtual Sepolia",
  RPC_URL: "https://virtual.sepolia.us-west.rpc.tenderly.co/fcc2e293-4e9e-4f4c-871b-140cae2fed68",
  EXPLORER: "https://dashboard.tenderly.co/explorer/vnet/fcc2e293-4e9e-4f4c-871b-140cae2fed68",
} as const;
```

### Using Contract Service

```typescript
import { ContractService } from "./services/ContractService";

// Initialize service
const contractService = new ContractService();

// Create agent
const tx = await contractService.createAgent({
  name: "My Agent",
  description: "Agent description",
  capabilities: ["capability1", "capability2"],
  price: "0.01",
});

// Get agent details
const agent = await contractService.getAgent(agentId);

// Hire agent
const hireTx = await contractService.hireAgent(agentId, taskDescription, budget);
```

### Wallet Integration

```typescript
import { WalletService } from "./services/WalletService";

// Initialize wallet service
const walletService = new WalletService();

// Connect wallet
await walletService.connect();

// Get account
const account = walletService.getAccount();

// Get balance
const balance = await walletService.getBalance();

// Switch network
await walletService.switchNetwork(73572);
```

### Building for Production

```bash
# Build
npm run build

# Preview build
npm run preview
```

Build output is in `dist/` directory.

## Backend Development

### Project Structure

```
backend/
├── api-server.js           # Main API server
├── server-redis.js         # Redis integration
├── services/
│   ├── worldid-service.js  # World ID verification
│   ├── ipfs-service.js     # IPFS storage
│   └── tenderly-service.js # Tenderly integration
└── routes/
    ├── agents.js           # Agent routes
    ├── verification.js     # Verification routes
    └── workflows.js        # Workflow routes
```

### API Endpoints

#### Agent Management

```
POST   /api/agents              # Create agent
GET    /api/agents              # List agents
GET    /api/agents/:id          # Get agent details
PUT    /api/agents/:id          # Update agent
DELETE /api/agents/:id          # Delete agent
```

#### World ID Verification

```
POST   /api/verify/worldid      # Verify World ID proof
GET    /api/verify/status/:id   # Check verification status
```

#### Workflow Simulation

```
POST   /api/workflows/simulate  # Simulate workflow
GET    /api/workflows/history   # Get simulation history
```

### Redis Integration

```javascript
import Redis from "ioredis";

// Initialize Redis client
const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || "",
});

// Store agent
await redis.hset(`agent:${agentId}`, {
  name: agent.name,
  description: agent.description,
  owner: agent.owner,
  reputation: agent.reputation,
});

// Get agent
const agent = await redis.hgetall(`agent:${agentId}`);

// List agents
const agentIds = await redis.keys("agent:*");
```

### Starting Backend

```bash
# Development mode
npm run api

# With Redis
npm run redis:start
npm run api
```

## Chainlink CRE Workflows

### Available Workflows

1. **agent-executor** - Execute AI agent tasks
2. **payment-processor** - Process payments
3. **reputation-updater** - Update reputation scores
4. **balance-checker** - Check wallet balances
5. **worldid-onchain-verifier** - Verify World ID on-chain
6. **wallet-verifier** - Verify wallet ownership

### Workflow Structure

```
workflows/
├── agent-executor/
│   ├── src/
│   │   └── index.ts        # Main workflow logic
│   ├── package.json
│   └── workflow.yaml       # Workflow configuration
├── payment-processor/
├── reputation-updater/
├── balance-checker/
├── worldid-onchain-verifier/
└── wallet-verifier/
```

### Workflow Development

```bash
# Install workflow dependencies
cd workflows/agent-executor
npm install

# Build workflow
npm run build

# Simulate locally
npm run workflow:simulate:agent

# Deploy to CRE
npm run workflow:deploy:staging
```

### Workflow Configuration

Example `workflow.yaml`:

```yaml
name: agent-executor
version: 1.0.0
description: Execute AI agent tasks
triggers:
  - type: webhook
    path: /execute
compute:
  runtime: nodejs18
  memory: 256
  timeout: 30
secrets:
  - GEMINI_API_KEY
  - AGENT_REGISTRY_ADDRESS
```

## Testing

### Unit Tests

```bash
# Run all tests
npm test

# Run contract tests
npm run test:contracts

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage
```

### Integration Testing

```bash
# Test contract integration
npm run contracts:test-integration

# Test Redis connection
npm run redis:test

# Test World ID
npm run worldid:test
```

### E2E Testing

```bash
# Start all services
npm run redis:start
npm run api
npm run dev

# Run E2E tests (in another terminal)
npm run test:e2e
```

## Deployment

### Tenderly Virtual TestNet (Development)

```bash
# Deploy all contracts
npm run deploy:all:tenderly

# Verify deployment
npm run tenderly:test
```

### Sepolia Testnet (Staging)

```bash
# Set private key in .env
VITE_PRIVATE_KEY=your-private-key

# Deploy
npm run deploy:all:sepolia

# Verify contracts
npm run verify:sepolia
```

### Mainnet (Production)

```bash
# Audit contracts first!
# Set mainnet RPC and private key

# Deploy
npm run deploy:all:mainnet

# Verify
npm run verify:mainnet
```

### Frontend Deployment

```bash
# Build
npm run build

# Deploy to hosting (Vercel, Netlify, etc.)
# Upload dist/ directory
```

## API Reference

### Contract Service

```typescript
class ContractService {
  // Agent Management
  createAgent(params: CreateAgentParams): Promise<Transaction>;
  getAgent(agentId: string): Promise<Agent>;
  updateAgent(agentId: string, params: UpdateAgentParams): Promise<Transaction>;

  // Hiring
  hireAgent(agentId: string, task: string, budget: string): Promise<Transaction>;
  completeTask(taskId: string): Promise<Transaction>;

  // Reputation
  rateAgent(agentId: string, rating: number): Promise<Transaction>;
  getReputation(agentId: string): Promise<number>;
}
```

### Wallet Service

```typescript
class WalletService {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getAccount(): string | null;
  getBalance(): Promise<string>;
  switchNetwork(chainId: number): Promise<void>;
  signMessage(message: string): Promise<string>;
}
```

### Backend API

```typescript
// POST /api/agents
interface CreateAgentRequest {
  name: string;
  description: string;
  capabilities: string[];
  price: string;
}

// POST /api/verify/worldid
interface VerifyWorldIDRequest {
  proof: string;
  merkle_root: string;
  nullifier_hash: string;
  verification_level: string;
}

// POST /api/workflows/simulate
interface SimulateWorkflowRequest {
  workflowName: string;
  payload: Record<string, any>;
}
```

## Troubleshooting

### Common Issues

**Contract deployment fails**

```bash
# Check network connection
npm run tenderly:test

# Verify private key
echo $VITE_PRIVATE_KEY

# Check gas settings in hardhat.config.cjs
```

**Wallet won't connect**

```bash
# Check Reown project ID
echo $VITE_REOWN_PROJECT_ID

# Clear browser cache
# Try different browser
```

**Redis connection error**

```bash
# Check Docker is running
docker ps

# Restart Redis
npm run redis:stop
npm run redis:start

# Test connection
npm run redis:test
```

**World ID verification fails**

```bash
# Check app ID
echo $VITE_WORLD_APP_ID

# Verify backend is running
curl http://localhost:3001/health

# Check World ID service status
```

### Debug Mode

```bash
# Enable debug logging
DEBUG=* npm run dev

# Check contract events
npx hardhat console --network tenderlySepolia
```

### Getting Help

- Check [USER_GUIDE.md](./USER_GUIDE.md) for user-facing issues
- Review [QUICK_START.md](./QUICK_START.md) for setup issues
- Open GitHub issue: https://github.com/kephothoX/totibase/issues

## Best Practices

### Smart Contracts

- Always use SafeMath for arithmetic
- Implement reentrancy guards
- Add access control modifiers
- Emit events for state changes
- Write comprehensive tests

### Frontend

- Use TypeScript for type safety
- Implement error boundaries
- Handle loading states
- Validate user input
- Cache contract calls

### Backend

- Validate all inputs
- Use rate limiting
- Implement proper error handling
- Log important events
- Use environment variables for secrets

### Security

- Never commit private keys
- Use hardware wallets for mainnet
- Audit contracts before deployment
- Implement emergency pause
- Monitor contract events

---

**Version**: 2.0.0
**Last Updated**: March 6, 2026
**GitHub**: https://github.com/kephothoX/totibase
