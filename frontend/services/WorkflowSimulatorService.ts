/**
 * Workflow Simulator Service
 * Handles CRE workflow simulation from frontend
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface Workflow {
  id: string;
  name: string;
  path: string;
  type: 'http' | 'evm-log' | 'cron';
  description: string;
  status?: 'needs-implementation';
  samplePayload: any;
}

export interface SimulationResult {
  simulationId: string;
  workflowId: string;
  workflowName: string;
  success: boolean;
  result?: any;
  logs?: string[];
  error?: string;
  executionTime: number;
  payload: any;
  timestamp: string;
  needsImplementation?: boolean;
  implementationGuide?: string;
  timeout?: boolean;
  missingDependency?: boolean;
  rawOutput?: string;
  rawError?: string;
}

export interface SimulationOptions {
  timeout?: number;
  includeRawOutput?: boolean;
}

class WorkflowSimulatorService {
  /**
   * Get list of available workflows
   */
  async getWorkflows(): Promise<Workflow[]> {
    try {
      const response = await fetch(`${API_URL}/api/workflows`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to get workflows');
      }

      return data.workflows;
    } catch (error: any) {
      console.error('Get workflows error:', error);
      throw new Error(error.message || 'Failed to get workflows');
    }
  }

  /**
   * Get workflow details
   */
  async getWorkflowDetails(workflowId: string): Promise<Workflow> {
    try {
      const response = await fetch(`${API_URL}/api/workflows/${workflowId}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to get workflow details');
      }

      return data.workflow;
    } catch (error: any) {
      console.error('Get workflow details error:', error);
      throw new Error(error.message || 'Failed to get workflow details');
    }
  }

  /**
   * Simulate workflow execution
   */
  async simulateWorkflow(
    workflowId: string,
    payload: any,
    options?: SimulationOptions
  ): Promise<SimulationResult> {
    try {
      const response = await fetch(
        `${API_URL}/api/workflows/${workflowId}/simulate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ payload, options }),
        }
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Simulation failed');
      }

      return data.result;
    } catch (error: any) {
      console.error('Simulate workflow error:', error);
      throw new Error(error.message || 'Failed to simulate workflow');
    }
  }

  /**
   * Get simulation history
   */
  async getSimulationHistory(limit: number = 50): Promise<SimulationResult[]> {
    try {
      const response = await fetch(`${API_URL}/api/simulations?limit=${limit}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to get simulation history');
      }

      return data.simulations;
    } catch (error: any) {
      console.error('Get simulation history error:', error);
      throw new Error(error.message || 'Failed to get simulation history');
    }
  }

  /**
   * Get simulation result by ID
   */
  async getSimulationResult(
    simulationId: string
  ): Promise<SimulationResult | null> {
    try {
      const response = await fetch(
        `${API_URL}/api/simulations/${simulationId}`
      );

      if (response.status === 404) {
        return null;
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to get simulation result');
      }

      return data.result;
    } catch (error: any) {
      console.error('Get simulation result error:', error);
      throw new Error(error.message || 'Failed to get simulation result');
    }
  }

  /**
   * Format execution time
   */
  formatExecutionTime(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    } else if (ms < 60000) {
      return `${(ms / 1000).toFixed(2)}s`;
    } else {
      const minutes = Math.floor(ms / 60000);
      const seconds = ((ms % 60000) / 1000).toFixed(0);
      return `${minutes}m ${seconds}s`;
    }
  }

  /**
   * Get workflow type badge color
   */
  getWorkflowTypeBadgeColor(type: string): string {
    switch (type) {
      case 'http':
        return 'purple';
      case 'evm-log':
        return 'orange';
      case 'cron':
        return 'green';
      default:
        return 'gray';
    }
  }

  /**
   * Get workflow status badge color
   */
  getWorkflowStatusBadgeColor(status?: string): string {
    if (status === 'needs-implementation') {
      return 'orange';
    }
    return 'green';
  }
}

export const workflowSimulatorService = new WorkflowSimulatorService();
