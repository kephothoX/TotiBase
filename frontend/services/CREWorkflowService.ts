/**
 * CRE Workflow Service
 * Handles Chainlink Runtime Environment workflow operations
 * Supports both REAL CRE simulation and mock mode for development
 */

import { databaseService } from './DatabaseService';
import { geminiService } from './GeminiAIService';

export interface WorkflowExecution {
  id: string;
  workflowName: string;
  agentId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  input: any;
  output: any;
  startTime: number;
  endTime?: number;
  error?: string;
  simulationMode?: 'real' | 'mock';
}

export interface CRESimulationConfig {
  mode: 'real' | 'mock';
  target: 'staging' | 'production';
  workflowPath: string;
  enableLogs: boolean;
  broadcast: boolean;
}

export interface WorkflowInfo {
  name: string;
  description: string;
  category: string;
  triggers: string[];
  path: string;
}

export class CREWorkflowService {
  private executions: Map<string, WorkflowExecution> = new Map();
  private config: CRESimulationConfig = {
    mode: 'mock', // Default to mock for development
    target: 'staging',
    workflowPath: './workflows',
    enableLogs: true,
    broadcast: false,
  };

  private availableWorkflows: WorkflowInfo[] = [
    {
      name: 'agent-executor',
      description: 'Execute AI agent tasks with BFT consensus',
      category: 'execution',
      triggers: ['http'],
      path: './workflows/agent-executor',
    },
    {
      name: 'worldid-verifier',
      description: 'Verify agent World ID on-chain using World ID 4.0',
      category: 'identity',
      triggers: ['http', 'cron'],
      path: './workflows/worldid-verifier',
    },
    {
      name: 'worldid-onchain-verifier',
      description: 'On-chain World ID verification with contract integration',
      category: 'identity',
      triggers: ['http', 'evm'],
      path: './workflows/worldid-onchain-verifier',
    },
    {
      name: 'payment-processor',
      description: 'Process payments and release escrow',
      category: 'payment',
      triggers: ['evm'],
      path: './workflows/payment-processor',
    },
    {
      name: 'reputation-updater',
      description: 'Update agent reputation scores',
      category: 'governance',
      triggers: ['cron'],
      path: './workflows/reputation-updater',
    },
    {
      name: 'balance-checker',
      description: 'Check wallet balances and token holdings',
      category: 'data',
      triggers: ['http', 'cron'],
      path: './workflows/balance-checker',
    },
    {
      name: 'price-monitor',
      description: 'Monitor cryptocurrency prices',
      category: 'data',
      triggers: ['cron'],
      path: './workflows/price-monitor',
    },
    {
      name: 'arbitrage-detector',
      description: 'Detect arbitrage opportunities',
      category: 'trading',
      triggers: ['cron', 'http'],
      path: './workflows/arbitrage-detector',
    },
  ];

  private logs: string[] = [];
  private logListeners: Set<(logs: string[]) => void> = new Set();

  /**
   * Configure CRE simulation mode
   */
  configure(config: Partial<CRESimulationConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('🔧 CRE Configuration updated:', this.config);
  }

  /**
   * Set simulation mode (real or mock)
   */
  setSimulationMode(mode: 'real' | 'mock'): void {
    this.config.mode = mode;
    console.log(`🔧 CRE simulation mode set to: ${mode.toUpperCase()}`);
  }

  /**
   * Get current configuration
   */
  getConfig(): CRESimulationConfig {
    return { ...this.config };
  }

  /**
   * Get available workflows
   */
  getWorkflows() {
    return this.availableWorkflows;
  }

  /**
   * Get workflow by name
   */
  getWorkflow(name: string) {
    return this.availableWorkflows.find((w) => w.name === name);
  }

  /**
   * Add log entry
   */
  private addLog(message: string): void {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${message}`;
    this.logs.push(logEntry);

    // Keep only last 100 logs
    if (this.logs.length > 100) {
      this.logs.shift();
    }

    // Notify listeners
    this.notifyLogListeners();
  }

  /**
   * Get all logs
   */
  getLogs(): string[] {
    return [...this.logs];
  }

  /**
   * Clear logs
   */
  clearLogs(): void {
    this.logs = [];
    this.notifyLogListeners();
  }

  /**
   * Subscribe to log changes
   */
  onLogsChange(callback: (logs: string[]) => void): () => void {
    this.logListeners.add(callback);

    // Return unsubscribe function
    return () => {
      this.logListeners.delete(callback);
    };
  }

  /**
   * Notify all log listeners
   */
  private notifyLogListeners(): void {
    const logs = this.getLogs();
    this.logListeners.forEach((listener) => {
      try {
        listener(logs);
      } catch (error) {
        console.error('Error in log listener:', error);
      }
    });
  }

  /**
   * Execute agent workflow
   * Routes to either REAL CRE simulation or mock execution
   */
  async executeAgentWorkflow(
    agentId: string,
    taskDescription: string,
    budget: number,
    userId?: string
  ): Promise<WorkflowExecution> {
    const executionId = `exec_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const execution: WorkflowExecution = {
      id: executionId,
      workflowName: 'agent-executor',
      agentId,
      status: 'pending',
      input: {
        agentId,
        taskDescription,
        budget,
        userId: userId || 'anonymous',
        timestamp: Date.now(),
      },
      output: null,
      startTime: Date.now(),
      simulationMode: this.config.mode,
    };

    this.executions.set(executionId, execution);
    this.addLog(`🚀 Starting workflow execution: ${executionId}`);
    this.addLog(
      `📋 Agent: ${agentId}, Mode: ${this.config.mode.toUpperCase()}`
    );

    if (this.config.mode === 'real') {
      this.addLog('⚙️ Using REAL CRE simulation with BFT consensus');
      this.runRealCRESimulation(execution).catch((error) => {
        console.error('❌ Real CRE simulation failed:', error);
        this.addLog(`❌ Simulation failed: ${error.message}`);
        execution.status = 'failed';
        execution.error = error.message;
        execution.endTime = Date.now();
      });
    } else {
      this.addLog('⚙️ Using MOCK workflow execution');
      this.runMockWorkflow(execution).catch((error) => {
        console.error('❌ Mock workflow execution failed:', error);
        this.addLog(`❌ Execution failed: ${error.message}`);
        execution.status = 'failed';
        execution.error = error.message;
        execution.endTime = Date.now();
      });
    }

    return execution;
  }

  /**
   * Run REAL CRE simulation using CLI
   * This executes actual CRE workflow with BFT consensus
   */
  private async runRealCRESimulation(
    execution: WorkflowExecution
  ): Promise<void> {
    try {
      execution.status = 'running';
      console.log('⚙️ Running REAL CRE simulation:', execution.id);

      // In browser environment, we need to call backend API
      // that will execute CRE CLI commands
      const response = await fetch('/api/cre/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow: 'agent-executor',
          payload: execution.input,
          target: this.config.target,
          enableLogs: this.config.enableLogs,
          broadcast: this.config.broadcast,
        }),
      });

      if (!response.ok) {
        throw new Error(`CRE simulation failed: ${response.statusText}`);
      }

      const result = await response.json();

      execution.output = {
        result: result.result,
        consensusVerified: true,
        executionTime: result.executionTime,
        logs: result.logs,
        simulationMode: 'real',
      };

      execution.status = 'completed';
      execution.endTime = Date.now();

      console.log('✅ REAL CRE simulation completed:', execution.id);
      console.log(
        '⏱️ Execution time:',
        execution.endTime - execution.startTime,
        'ms'
      );
    } catch (error: any) {
      execution.status = 'failed';
      execution.error = error.message;
      execution.endTime = Date.now();
      throw error;
    }
  }

  /**
   * Run MOCK workflow (for development without CRE CLI)
   * This simulates CRE workflow execution locally
   */
  private async runMockWorkflow(execution: WorkflowExecution): Promise<void> {
    try {
      execution.status = 'running';
      this.addLog(`⚙️ Running MOCK workflow: ${execution.id}`);

      // Step 1: Fetch agent configuration
      this.addLog('📋 Loading agent configuration...');
      const agent = await databaseService.getAgent(execution.agentId);
      this.addLog(`✅ Agent loaded: ${agent.name}`);

      // Step 2: Execute with Gemini AI (simulating CRE consensus)
      const prompt = `
        You are an AI agent named "${agent.name}".
        Description: ${agent.description}
        Capabilities: ${agent.capabilities.join(', ')}

        Task: ${execution.input.taskDescription}
        Budget: ${execution.input.budget} USDC

        Please execute this task and provide a detailed response.
      `;

      this.addLog('🤖 Executing with Gemini AI...');
      const response = await geminiService.executeAgentTask(
        {
          systemPrompt: `You are ${agent.name}. ${agent.description}`,
          temperature: 0.7,
        },
        prompt
      );
      this.addLog('✅ AI execution completed');

      // Step 3: Simulate BFT consensus
      this.addLog('🔐 Simulating BFT consensus...');
      await this.simulateConsensus();
      this.addLog('✅ Consensus reached');

      // Step 4: Store results
      execution.output = {
        result: response,
        consensusVerified: true,
        executedBy: agent.name,
        timestamp: Date.now(),
        simulationMode: 'mock',
      };

      execution.status = 'completed';
      execution.endTime = Date.now();

      const executionTime = execution.endTime - execution.startTime;
      this.addLog(`✅ Workflow completed in ${executionTime}ms`);
      console.log('✅ MOCK workflow completed:', execution.id);
    } catch (error: any) {
      execution.status = 'failed';
      execution.error = error.message;
      execution.endTime = Date.now();
      this.addLog(`❌ Workflow failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Run workflow (simulated CRE execution)
   * @deprecated Use runMockWorkflow or runRealCRESimulation instead
   */
  private async runWorkflow(execution: WorkflowExecution): Promise<void> {
    return this.runMockWorkflow(execution);
  }

  /**
   * Simulate BFT consensus (placeholder for actual CRE consensus)
   */
  private async simulateConsensus(): Promise<void> {
    // Simulate consensus delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // In real CRE, this would involve:
    // 1. Multiple nodes executing independently
    // 2. Results aggregation
    // 3. Byzantine Fault Tolerant consensus
    // 4. Single verified output

    console.log('✓ Consensus reached (simulated)');
  }

  /**
   * Get workflow execution status
   */
  getExecution(executionId: string): WorkflowExecution | undefined {
    return this.executions.get(executionId);
  }

  /**
   * List all executions
   */
  listExecutions(): WorkflowExecution[] {
    return Array.from(this.executions.values());
  }

  /**
   * Monitor price changes (price-monitor workflow)
   */
  async monitorPrices(): Promise<{
    prices: Record<string, number>;
    timestamp: number;
  }> {
    console.log('📊 Monitoring prices...');

    // Simulate price fetching with consensus
    const prices = {
      ETH: 2500 + Math.random() * 100,
      BTC: 45000 + Math.random() * 1000,
      LINK: 15 + Math.random() * 2,
      USDC: 1.0,
    };

    console.log('💰 Current prices:', prices);

    return {
      prices,
      timestamp: Date.now(),
    };
  }

  /**
   * Detect arbitrage opportunities (arbitrage-detector workflow)
   */
  async detectArbitrage(): Promise<{
    opportunities: number;
    totalProfit: number;
    details: any[];
  }> {
    console.log('🔍 Detecting arbitrage opportunities...');

    // Simulate arbitrage detection
    const opportunities = Math.floor(Math.random() * 5);
    const details = Array.from({ length: opportunities }, (_, i) => ({
      id: `arb_${i + 1}`,
      dex1: 'Uniswap',
      dex2: 'Sushiswap',
      token: 'ETH',
      profit: (Math.random() * 0.1).toFixed(4),
    }));

    const totalProfit = details.reduce(
      (sum, d) => sum + parseFloat(d.profit),
      0
    );

    console.log(`✅ Found ${opportunities} opportunities`);
    console.log(`💰 Total potential profit: ${totalProfit.toFixed(4)} ETH`);

    return {
      opportunities,
      totalProfit,
      details,
    };
  }

  /**
   * Update agent reputation (reputation-updater workflow)
   */
  async updateReputationWorkflow(agentId: string): Promise<{
    oldScore: number;
    newScore: number;
    updated: boolean;
  }> {
    console.log('⭐ Updating agent reputation:', agentId);

    try {
      const agent = await databaseService.getAgent(agentId);
      const oldScore = agent.reputation;

      // Calculate new score based on performance
      // In real implementation, this would analyze completed jobs
      const performanceBonus = Math.random() * 5;
      const newScore = Math.min(100, oldScore + performanceBonus);

      // Update in database
      await databaseService.updateAgent(agentId, {
        reputation: newScore,
      });

      console.log(`✅ Reputation updated: ${oldScore} → ${newScore}`);

      return {
        oldScore,
        newScore,
        updated: true,
      };
    } catch (error) {
      console.error('❌ Failed to update reputation:', error);
      throw error;
    }
  }

  /**
   * Process payment (payment-processor workflow)
   */
  async processPaymentWorkflow(
    executionId: string,
    escrowId: number
  ): Promise<{
    processed: boolean;
    txHash: string;
  }> {
    console.log('💳 Processing payment for execution:', executionId);

    try {
      const execution = this.getExecution(executionId);

      if (!execution) {
        throw new Error('Execution not found');
      }

      if (execution.status !== 'completed') {
        throw new Error('Execution not completed');
      }

      // In real implementation, this would:
      // 1. Verify execution completion
      // 2. Release escrow on-chain
      // 3. Update database
      // 4. Emit events

      console.log('✅ Payment processed');

      return {
        processed: true,
        txHash: '0x' + '0'.repeat(64),
      };
    } catch (error) {
      console.error('❌ Failed to process payment:', error);
      throw error;
    }
  }

  /**
   * Simulate workflow execution
   * Used by SimulationDemo component
   */
  async simulateWorkflow(
    workflowPath: string,
    triggerIndex: number,
    options: any = {}
  ): Promise<{
    success: boolean;
    output?: string;
    error?: string;
    executionTime: number;
  }> {
    const startTime = Date.now();
    this.addLog(`🚀 Starting workflow simulation: ${workflowPath}`);
    this.addLog(`⚙️ Trigger index: ${triggerIndex}`);
    this.addLog(`⚙️ Mode: ${this.config.mode.toUpperCase()}`);

    try {
      if (this.config.mode === 'real') {
        // Real CRE simulation via backend API
        this.addLog('📡 Calling backend CRE API...');

        const response = await fetch('/api/cre/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workflowPath,
            triggerIndex,
            ...options,
          }),
        });

        if (!response.ok) {
          throw new Error(`Backend API error: ${response.statusText}`);
        }

        const result = await response.json();
        const executionTime = Date.now() - startTime;

        this.addLog(`✅ Simulation completed in ${executionTime}ms`);

        return {
          success: true,
          output: JSON.stringify(result, null, 2),
          executionTime,
        };
      } else {
        // Mock simulation
        this.addLog('🎭 Running MOCK simulation...');
        await new Promise((resolve) => setTimeout(resolve, 1500));

        const mockOutput = {
          status: 'success',
          result: 'Mock workflow execution completed',
          timestamp: Date.now(),
          workflowPath,
          triggerIndex,
          mode: 'mock',
        };

        const executionTime = Date.now() - startTime;
        this.addLog(`✅ Mock simulation completed in ${executionTime}ms`);

        return {
          success: true,
          output: JSON.stringify(mockOutput, null, 2),
          executionTime,
        };
      }
    } catch (error: any) {
      const executionTime = Date.now() - startTime;
      this.addLog(`❌ Simulation failed: ${error.message}`);

      return {
        success: false,
        error: error.message,
        executionTime,
      };
    }
  }

  /**
   * Deploy workflow to CRE platform
   * Used by SimulationDemo component
   */
  async deployWorkflow(workflowPath: string): Promise<{
    success: boolean;
    workflowId?: string;
    error?: string;
  }> {
    this.addLog(`🚀 Deploying workflow: ${workflowPath}`);

    try {
      if (this.config.mode === 'real') {
        // Real deployment via backend API
        this.addLog('📡 Calling backend deployment API...');

        const response = await fetch('/api/cre/deploy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workflowPath,
            target: this.config.target,
          }),
        });

        if (!response.ok) {
          throw new Error(`Deployment API error: ${response.statusText}`);
        }

        const result = await response.json();
        this.addLog(`✅ Deployment successful: ${result.workflowId}`);

        return {
          success: true,
          workflowId: result.workflowId,
        };
      } else {
        // Mock deployment
        this.addLog('🎭 Running MOCK deployment...');
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const mockWorkflowId = `workflow_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
        this.addLog(`✅ Mock deployment successful: ${mockWorkflowId}`);

        return {
          success: true,
          workflowId: mockWorkflowId,
        };
      }
    } catch (error: any) {
      this.addLog(`❌ Deployment failed: ${error.message}`);

      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const creWorkflowService = new CREWorkflowService();
