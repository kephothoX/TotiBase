/**
 * CRE Workflow Simulator
 * Executes CRE workflow simulations from backend API
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

const execAsync = promisify(exec);

/**
 * Available workflows for simulation
 */
const WORKFLOWS = {
  'agent-executor': {
    name: 'Agent Executor',
    path: 'workflows/agent-executor',
    type: 'http',
    description: 'Executes AI agent tasks using Gemini AI',
  },
  'payment-processor': {
    name: 'Payment Processor',
    path: 'workflows/payment-processor',
    type: 'evm-log',
    description: 'Processes x402 micropayments',
  },
  'reputation-updater': {
    name: 'Reputation Updater',
    path: 'workflows/reputation-updater',
    type: 'cron',
    description: 'Updates agent reputation scores',
  },
  'balance-checker': {
    name: 'Balance Checker',
    path: 'workflows/balance-checker',
    type: 'http',
    description: 'Checks wallet balance before operations',
  },
  'worldid-onchain-verifier': {
    name: 'World ID Verifier',
    path: 'workflows/worldid-onchain-verifier',
    type: 'http',
    description: 'Verifies World ID proofs on-chain',
  },
};

/**
 * Sample payloads for each workflow type
 */
const SAMPLE_PAYLOADS = {
  'agent-executor': {
    agentId: 'agent-demo-123',
    taskInput: 'Analyze the following data and provide insights: [1, 2, 3, 4, 5]',
    paymentId: 'payment-demo-456',
    userId: 'user-demo-789',
  },
  'payment-processor': {
    blockNumber: '0x1234567',
    transactionHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    topics: [
      '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
      '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
      '0x1234567890abcdef1234567890abcdef12345678',
    ],
    data: '0x0000000000000000000000000000000000000000000000000de0b6b3a7640000',
  },
  'reputation-updater': {
    timestamp: new Date().toISOString(),
  },
  'balance-checker': {
    walletAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    action: 'create_agent',
    currentBalance: '20000000000000000', // 0.02 ETH in wei
  },
  'worldid-onchain-verifier': {
    agentId: 'agent-demo-123',
    nullifierHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    merkleRoot: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    proof: '0x1234567890abcdef',
    verificationLevel: 'orb',
    action: 'agent-verification',
  },
};

/**
 * Get list of available workflows
 */
export function getAvailableWorkflows() {
  return Object.entries(WORKFLOWS).map(([id, workflow]) => ({
    id,
    ...workflow,
    samplePayload: SAMPLE_PAYLOADS[id],
  }));
}

/**
 * Get workflow details
 */
export function getWorkflowDetails(workflowId) {
  const workflow = WORKFLOWS[workflowId];
  if (!workflow) {
    throw new Error(`Workflow not found: ${workflowId}`);
  }

  return {
    id: workflowId,
    ...workflow,
    samplePayload: SAMPLE_PAYLOADS[workflowId],
  };
}

/**
 * Create temporary payload file for simulation
 */
async function createPayloadFile(workflowId, payload) {
  const tempDir = path.join(process.cwd(), 'temp', 'workflow-payloads');
  await fs.mkdir(tempDir, { recursive: true });

  const filename = `${workflowId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.json`;
  const filepath = path.join(tempDir, filename);

  await fs.writeFile(filepath, JSON.stringify(payload, null, 2));

  return filepath;
}

/**
 * Clean up temporary payload file
 */
async function cleanupPayloadFile(filepath) {
  try {
    await fs.unlink(filepath);
  } catch (error) {
    console.warn('Failed to cleanup payload file:', error.message);
  }
}

/**
 * Parse simulation output
 */
function parseSimulationOutput(stdout, stderr) {
  const output = {
    success: false,
    logs: [],
    result: null,
    error: null,
    executionTime: null,
    rawOutput: stdout,
    rawError: stderr,
  };

  // Check for success indicators
  if (stdout.includes('✅') || stdout.includes('success')) {
    output.success = true;
  }

  // Extract logs
  const logLines = stdout.split('\n').filter((line) => line.trim());
  output.logs = logLines;

  // Try to extract JSON result
  try {
    const jsonMatch = stdout.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      output.result = JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    // Not JSON output, that's okay
  }

  // Extract execution time
  const timeMatch = stdout.match(/(\d+)ms|(\d+\.\d+)s/);
  if (timeMatch) {
    output.executionTime = timeMatch[0];
  }

  // Check for errors
  if (stderr || stdout.includes('❌') || stdout.includes('Error')) {
    output.success = false;
    output.error = stderr || 'Simulation failed';
  }

  return output;
}

/**
 * Simulate workflow execution
 */
export async function simulateWorkflow(workflowId, payload, options = {}) {
  const workflow = WORKFLOWS[workflowId];
  if (!workflow) {
    throw new Error(`Workflow not found: ${workflowId}`);
  }

  const startTime = Date.now();
  const simulationId = `sim-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

  console.log(`🔄 Starting simulation: ${simulationId}`);
  console.log(`   Workflow: ${workflow.name}`);
  console.log(`   Type: ${workflow.type}`);

  try {
    // Check if workflow is implemented
    if (workflow.status === 'needs-implementation') {
      console.warn(`⚠️ Workflow ${workflowId} needs implementation`);
      return {
        simulationId,
        workflowId,
        workflowName: workflow.name,
        success: false,
        error: 'Workflow implementation not complete. main.ts file needs to be created.',
        needsImplementation: true,
        implementationGuide: 'See workflows/CRE_COMPLIANCE_REPORT.md for implementation examples',
        payload,
        executionTime: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      };
    }

    // Create payload file if needed
    let payloadFile = null;
    if (payload && Object.keys(payload).length > 0) {
      payloadFile = await createPayloadFile(workflowId, payload);
      console.log(`   Payload file: ${payloadFile}`);
    }

    // Build CRE simulate command with target flag
    const workflowPath = path.join(process.cwd(), workflow.path);
    const target = options.target || process.env.CRE_TARGET || 'local-simulation';
    const command = `cre workflow simulate "${workflowPath}" --target ${target} --non-interactive --trigger-index 0`;

    console.log(`   Command: ${command}`);
    console.log(`   Target: ${target}`);

    // Execute simulation
    const { stdout, stderr } = await execAsync(command, {
      timeout: options.timeout || 60000, // 60 second timeout
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    // Parse output
    const output = parseSimulationOutput(stdout, stderr);

    // Cleanup
    if (payloadFile) {
      await cleanupPayloadFile(payloadFile);
    }

    const executionTime = Date.now() - startTime;

    console.log(`✅ Simulation completed: ${simulationId}`);
    console.log(`   Success: ${output.success}`);
    console.log(`   Execution time: ${executionTime}ms`);

    return {
      simulationId,
      workflowId,
      workflowName: workflow.name,
      success: output.success,
      result: output.result,
      logs: output.logs,
      error: output.error,
      executionTime,
      payload,
      timestamp: new Date().toISOString(),
      rawOutput: options.includeRawOutput ? output.rawOutput : undefined,
      rawError: options.includeRawOutput ? output.rawError : undefined,
    };
  } catch (error) {
    const executionTime = Date.now() - startTime;

    console.error(`❌ Simulation failed: ${simulationId}`);
    console.error(`   Error: ${error.message}`);

    // Check if it's a timeout
    if (error.killed && error.signal === 'SIGTERM') {
      return {
        simulationId,
        workflowId,
        workflowName: workflow.name,
        success: false,
        error: 'Simulation timed out',
        timeout: true,
        executionTime,
        payload,
        timestamp: new Date().toISOString(),
      };
    }

    // Check if CRE SDK is not installed
    if (error.message.includes('cre: command not found')) {
      return {
        simulationId,
        workflowId,
        workflowName: workflow.name,
        success: false,
        error: 'CRE SDK not installed. Run: npm install -g @chainlink/cre-sdk',
        missingDependency: true,
        executionTime,
        payload,
        timestamp: new Date().toISOString(),
      };
    }

    return {
      simulationId,
      workflowId,
      workflowName: workflow.name,
      success: false,
      error: error.message,
      executionTime,
      payload,
      timestamp: new Date().toISOString(),
      rawOutput: options.includeRawOutput ? error.stdout : undefined,
      rawError: options.includeRawOutput ? error.stderr : undefined,
    };
  }
}

/**
 * Get simulation history from Redis
 */
export async function getSimulationHistory(redisClient, limit = 50) {
  try {
    // Get simulation IDs from history list
    const simulationIds = await redisClient.lrange('simulation:history', 0, limit - 1);
    const simulations = [];

    for (const simulationId of simulationIds) {
      const key = `simulation:${simulationId}`;
      const data = await redisClient.get(key);
      if (data) {
        simulations.push(JSON.parse(data));
      }
    }

    return simulations;
  } catch (error) {
    console.error('Failed to get simulation history:', error);
    return [];
  }
}

/**
 * Save simulation result to Redis
 */
export async function saveSimulationResult(redisClient, result) {
  try {
    const key = `simulation:${result.simulationId}`;
    await redisClient.set(key, JSON.stringify(result), 'EX', 86400); // 24 hours

    // Add to history list
    await redisClient.lpush('simulation:history', result.simulationId);
    await redisClient.ltrim('simulation:history', 0, 99); // Keep last 100

    console.log(`💾 Saved simulation result: ${result.simulationId}`);
  } catch (error) {
    console.error('Failed to save simulation result:', error);
  }
}

/**
 * Get simulation result by ID
 */
export async function getSimulationResult(redisClient, simulationId) {
  try {
    const key = `simulation:${simulationId}`;
    const data = await redisClient.get(key);

    if (!data) {
      return null;
    }

    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to get simulation result:', error);
    return null;
  }
}

export default {
  getAvailableWorkflows,
  getWorkflowDetails,
  simulateWorkflow,
  getSimulationHistory,
  saveSimulationResult,
  getSimulationResult,
};
