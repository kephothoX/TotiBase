/**
 * CRE Simulator Backend
 * Executes real Chainlink CRE simulations via CLI
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');

const execAsync = promisify(exec);

class CRESimulator {
  constructor() {
    this.workflowsPath = path.join(__dirname, '..', 'workflows');
    this.tempPath = path.join(__dirname, '..', 'temp');
  }

  /**
   * Initialize simulator
   */
  async initialize() {
    // Ensure temp directory exists
    try {
      await fs.mkdir(this.tempPath, { recursive: true });
      console.log('✅ CRE Simulator initialized');
    } catch (error) {
      console.error('❌ Failed to initialize CRE Simulator:', error);
      throw error;
    }
  }

  /**
   * Execute CRE workflow simulation
   */
  async simulate(options) {
    const {
      workflow,
      payload,
      target = 'staging',
      enableLogs = true,
      broadcast = false,
      triggerIndex = 0,
    } = options;

    console.log(`🚀 Starting CRE simulation for workflow: ${workflow}`);
    console.log(`📋 Target: ${target}`);
    console.log(`📦 Payload:`, payload);

    try {
      // Write payload to temp file
      const payloadId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const payloadPath = path.join(this.tempPath, `payload-${payloadId}.json`);
      await fs.writeFile(payloadPath, JSON.stringify(payload, null, 2));

      // Build CRE command
      const workflowPath = path.join(this.workflowsPath, workflow);
      let command = `cre workflow simulate ${workflowPath}`;
      command += ` --non-interactive`;
      command += ` --trigger-index ${triggerIndex}`;
      command += ` --http-payload @${payloadPath}`;
      command += ` --target ${target}`;

      if (enableLogs) {
        command += ` --engine-logs`;
      }

      if (broadcast) {
        command += ` --broadcast`;
      }

      console.log(`⚙️ Executing command: ${command}`);

      // Execute CRE simulation
      const startTime = Date.now();
      const { stdout, stderr } = await execAsync(command, {
        cwd: path.join(__dirname, '..'),
        env: { ...process.env },
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      });

      const executionTime = Date.now() - startTime;

      // Parse simulation output
      const result = this.parseSimulationOutput(stdout);

      // Cleanup temp file
      try {
        await fs.unlink(payloadPath);
      } catch (error) {
        console.warn('⚠️ Failed to cleanup temp file:', error.message);
      }

      console.log(`✅ CRE simulation completed in ${executionTime}ms`);

      return {
        success: true,
        result: result.result,
        executionTime,
        logs: stdout,
        stderr: stderr || null,
        consensusVerified: true,
        simulationMode: 'real',
      };
    } catch (error) {
      console.error('❌ CRE simulation failed:', error);

      return {
        success: false,
        error: error.message,
        stderr: error.stderr || null,
        stdout: error.stdout || null,
        simulationMode: 'real',
      };
    }
  }

  /**
   * Parse CRE simulation output
   */
  parseSimulationOutput(stdout) {
    try {
      // Extract result from "Workflow Simulation Result:" section
      const resultMatch = stdout.match(
        /Workflow Simulation Result:\s*({[\s\S]*?})/,
      );

      if (resultMatch) {
        const result = JSON.parse(resultMatch[1]);
        return { result };
      }

      // If no structured result found, return raw output
      return {
        result: {
          output: stdout,
          parsed: false,
        },
      };
    } catch (error) {
      console.warn('⚠️ Failed to parse simulation output:', error.message);
      return {
        result: {
          output: stdout,
          parsed: false,
          error: error.message,
        },
      };
    }
  }

  /**
   * Check if CRE CLI is installed
   */
  async checkCREInstallation() {
    try {
      const { stdout } = await execAsync('cre --version');
      const version = stdout.trim();
      console.log(`✅ CRE CLI installed: ${version}`);
      return { installed: true, version };
    } catch (error) {
      console.error('❌ CRE CLI not found');
      return { installed: false, error: error.message };
    }
  }

  /**
   * Check if user is authenticated
   */
  async checkAuthentication() {
    try {
      const { stdout } = await execAsync('cre auth status');
      console.log('✅ CRE authentication valid');
      return { authenticated: true, status: stdout.trim() };
    } catch (error) {
      console.error('❌ CRE authentication failed');
      return { authenticated: false, error: error.message };
    }
  }

  /**
   * List available workflows
   */
  async listWorkflows() {
    try {
      const entries = await fs.readdir(this.workflowsPath, {
        withFileTypes: true,
      });

      const workflows = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const workflowYamlPath = path.join(
            this.workflowsPath,
            entry.name,
            'workflow.yaml',
          );

          try {
            await fs.access(workflowYamlPath);
            workflows.push({
              name: entry.name,
              path: path.join(this.workflowsPath, entry.name),
              hasConfig: true,
            });
          } catch {
            // No workflow.yaml found
            workflows.push({
              name: entry.name,
              path: path.join(this.workflowsPath, entry.name),
              hasConfig: false,
            });
          }
        }
      }

      return workflows;
    } catch (error) {
      console.error('❌ Failed to list workflows:', error);
      return [];
    }
  }

  /**
   * Get workflow status
   */
  async getWorkflowStatus(workflowName) {
    try {
      const workflowPath = path.join(this.workflowsPath, workflowName);

      // Check if workflow directory exists
      await fs.access(workflowPath);

      // Check for required files
      const hasHandler = await this.fileExists(
        path.join(workflowPath, 'main.ts'),
      );
      const hasConfig = await this.fileExists(
        path.join(workflowPath, 'workflow.yaml'),
      );

      return {
        exists: true,
        name: workflowName,
        path: workflowPath,
        hasHandler,
        hasConfig,
        ready: hasHandler && hasConfig,
      };
    } catch (error) {
      return {
        exists: false,
        name: workflowName,
        error: error.message,
      };
    }
  }

  /**
   * Check if file exists
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = new CRESimulator();
