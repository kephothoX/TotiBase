import React, { useState, useEffect, useContext } from 'react';
import { CREWorkflowService, WorkflowInfo } from '../services/CREWorkflowService';
import { ToastContext } from '../App';

const creService = new CREWorkflowService();

interface SimulationHistoryItem {
  id: string;
  workflowName: string;
  timestamp: number;
  success: boolean;
  executionTime: number;
  payload: any;
  result: any;
}

export const Simulation: React.FC = () => {
  const toast = useContext(ToastContext);
  const [workflows, setWorkflows] = useState<WorkflowInfo[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowInfo | null>(null);
  const [selectedTriggerIndex, setSelectedTriggerIndex] = useState(0);
  const [httpPayload, setHttpPayload] = useState('{"agentId": "agent-123", "task": "analyze market"}');
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [history, setHistory] = useState<SimulationHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setWorkflows(creService.getWorkflows());
    loadHistory();

    const unsubscribe = creService.onLogsChange((newLogs) => {
      setLogs(newLogs);
    });

    return () => unsubscribe();
  }, []);

  const loadHistory = () => {
    const stored = localStorage.getItem('cre-simulation-history');
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }
  };

  const saveToHistory = (item: SimulationHistoryItem) => {
    const newHistory = [item, ...history].slice(0, 20); // Keep last 20
    setHistory(newHistory);
    localStorage.setItem('cre-simulation-history', JSON.stringify(newHistory));
  };

  const handleWorkflowChange = (workflowName: string) => {
    const workflow = workflows.find(w => w.name === workflowName);
    setSelectedWorkflow(workflow || null);
    setSelectedTriggerIndex(0);
    setResult(null);
    setLogs([]);
  };

  const handleLoadSample = () => {
    if (selectedWorkflow) {
      setHttpPayload('{"agentId": "agent-123", "task": "analyze market"}');
      toast?.success('Sample payload loaded! Edit as needed and click Run Simulation.');
    }
  };

  const handleViewHistoryItem = (item: SimulationHistoryItem) => {
    const workflow = workflows.find(w => w.name === item.workflowName);
    if (workflow) {
      setSelectedWorkflow(workflow);
      setHttpPayload(JSON.stringify(item.payload, null, 2));
      setResult(item.result);
      setShowHistory(false);
    }
  };

  const formatExecutionTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const handleRunSimulation = async () => {
    if (!selectedWorkflow) return;

    setIsSimulating(true);
    setResult(null);

    const options: any = { target: 'staging' };

    if (selectedWorkflow.triggers[selectedTriggerIndex] === 'http') {
      try {
        options.httpPayload = JSON.parse(httpPayload);
      } catch (e) {
        toast?.error('Invalid JSON payload. Please check your syntax.');
        setIsSimulating(false);
        return;
      }
    }

    const startTime = Date.now();

    try {
      toast?.info(`Simulating ${selectedWorkflow.name}...`);
      const simResult = await creService.simulateWorkflow(
        selectedWorkflow.path,
        selectedTriggerIndex,
        options
      );
      setResult(simResult);

      const executionTime = Date.now() - startTime;

      // Save to history
      const historyItem: SimulationHistoryItem = {
        id: `sim-${Date.now()}`,
        workflowName: selectedWorkflow.name,
        timestamp: Date.now(),
        success: simResult.success !== false,
        executionTime,
        payload: options.httpPayload || {},
        result: simResult
      };
      saveToHistory(historyItem);

      if (simResult.success !== false) {
        toast?.success('Simulation completed successfully!');
      } else {
        toast?.error('Simulation failed');
      }
    } catch (error) {
      console.error('Simulation failed:', error);
      const errorResult = { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
      setResult(errorResult);
      toast?.error(`Simulation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleDeploy = async () => {
    if (!selectedWorkflow) return;

    if (!confirm('Deploy this workflow to Chainlink CRE network?')) return;

    try {
      const deployResult = await creService.deployWorkflow(selectedWorkflow.path);
      toast?.success(`Workflow deployed! ID: ${deployResult.workflowId || 'N/A'}`);
    } catch (error) {
      toast?.error(`Failed to deploy: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="workflow-simulator">
      <div className="simulator-header">
        <h1>⚡ Chainlink CRE Workflow Simulator</h1>
        <p>Test Chainlink CRE workflows locally using official CRE CLI and @chainlink/cre-sdk</p>
        <div className="header-actions">
          <button
            onClick={() => {
              setShowHistory(false);
              setShowSamples(!showSamples);
            }}
            className="btn btn-outline"
          >
            {showSamples ? '← Back to Simulator' : '📋 View All Samples'}
          </button>
          <button
            onClick={() => {
              setShowSamples(false);
              setShowHistory(!showHistory);
            }}
            className="btn btn-outline"
          >
            {showHistory ? '← Back to Simulator' : '📜 View History'}
          </button>
        </div>
      </div>

      {showSamples ? (
        <div className="samples-view">
          <h2>📋 Sample Payloads for All Workflows</h2>
          <p className="subtitle">Copy and customize these payloads for your simulations</p>
          <div className="samples-grid">
            {workflows.map((workflow) => (
              <div key={workflow.name} className="sample-card">
                <div className="sample-header">
                  <h3>{workflow.name}</h3>
                </div>
                <p className="sample-description">{workflow.description}</p>
                <div className="sample-payload">
                  <div className="payload-header">
                    <span className="payload-label">Sample Payload:</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText('{"agentId": "agent-123", "task": "analyze market"}');
                        toast?.success('Payload copied to clipboard!');
                      }}
                      className="btn btn-xs btn-outline"
                    >
                      📋 Copy
                    </button>
                  </div>
                  <pre className="payload-code">
                    {JSON.stringify({ "agentId": "agent-123", "task": "analyze market" }, null, 2)}
                  </pre>
                </div>
                <button
                  onClick={() => {
                    handleWorkflowChange(workflow.name);
                    setShowSamples(false);
                    toast?.success(`Loaded ${workflow.name} with sample payload!`);
                  }}
                  className="btn btn-sm btn-primary"
                >
                  ▶️ Use This Workflow
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : showHistory ? (
        <div className="simulation-history">
          <h2>Simulation History</h2>
          {history.length === 0 ? (
            <div className="empty-state">
              <p>No simulations yet. Run your first simulation!</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="history-item"
                  onClick={() => handleViewHistoryItem(item)}
                >
                  <div className="history-item-header">
                    <span className="workflow-name">{item.workflowName}</span>
                    <span className={`status-badge ${item.success ? 'success' : 'error'}`}>
                      {item.success ? '✓ Success' : '✗ Failed'}
                    </span>
                  </div>
                  <div className="history-item-meta">
                    <span className="timestamp">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                    <span className="execution-time">
                      {formatExecutionTime(item.executionTime)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="simulator-content">
          <div className="workflows-panel">
            <h2>Available Workflows</h2>
            <div className="workflows-list">
              {workflows.map((workflow) => (
                <div
                  key={workflow.name}
                  className={`workflow-card ${selectedWorkflow?.name === workflow.name ? 'selected' : ''}`}
                  onClick={() => handleWorkflowChange(workflow.name)}
                >
                  <div className="workflow-card-header">
                    <h3>{workflow.name}</h3>
                  </div>
                  <p className="workflow-description">{workflow.description}</p>
                  <p className="workflow-meta">
                    <strong>Triggers:</strong> {workflow.triggers.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="simulation-panel">
            {selectedWorkflow ? (
              <>
                <div className="panel-header">
                  <h2>Simulate: {selectedWorkflow.name}</h2>
                  <div className="header-actions">
                    <button
                      onClick={handleLoadSample}
                      className="btn btn-sm btn-outline"
                      title="Load sample payload into editor"
                    >
                      📋 Load Sample Payload
                    </button>
                  </div>
                </div>

                <div className="trigger-selection">
                  <label>Select Trigger</label>
                  <select
                    value={selectedTriggerIndex}
                    onChange={(e) => setSelectedTriggerIndex(parseInt(e.target.value))}
                  >
                    {selectedWorkflow.triggers.map((trigger, idx) => (
                      <option key={idx} value={idx}>{trigger}</option>
                    ))}
                  </select>
                </div>

                {selectedWorkflow.triggers[selectedTriggerIndex] === 'http' && (
                  <div className="payload-editor">
                    <div className="editor-header">
                      <label>Payload (JSON)</label>
                      <span className="editor-hint">
                        ✏️ Edit the payload below or load a sample to get started
                      </span>
                    </div>
                    <textarea
                      value={httpPayload}
                      onChange={(e) => setHttpPayload(e.target.value)}
                      placeholder='{"key": "value", "param": "data"}'
                      rows={15}
                      className="payload-textarea"
                    />
                    <div className="editor-footer">
                      <span className="char-count">
                        {httpPayload.length} characters
                      </span>
                      <button
                        onClick={() => {
                          try {
                            const formatted = JSON.stringify(JSON.parse(httpPayload), null, 2);
                            setHttpPayload(formatted);
                            toast?.success('JSON formatted!');
                          } catch (e) {
                            toast?.error('Invalid JSON - cannot format');
                          }
                        }}
                        className="btn btn-xs btn-outline"
                      >
                        ✨ Format JSON
                      </button>
                    </div>
                  </div>
                )}

                <div className="simulation-controls">
                  <button
                    onClick={handleRunSimulation}
                    disabled={isSimulating}
                    className="btn btn-primary btn-large"
                  >
                    {isSimulating ? '⏳ Simulating...' : '▶️ Run Simulation'}
                  </button>
                  <button
                    onClick={handleDeploy}
                    disabled={isSimulating}
                    className="btn btn-secondary"
                  >
                    🚀 Deploy to CRE
                  </button>
                  <button
                    onClick={() => { setLogs([]); setResult(null); }}
                    className="btn btn-outline"
                  >
                    🗑️ Clear Results
                  </button>
                </div>

                {logs.length > 0 && (
                  <div className="result-logs">
                    <h4>Simulation Logs</h4>
                    <div className="logs-container">
                      {logs.map((log, idx) => (
                        <div key={idx} className="log-line">{log}</div>
                      ))}
                    </div>
                  </div>
                )}

                {result && (
                  <div className="simulation-result">
                    <div className="result-header">
                      <h3>Simulation Result</h3>
                      <span className={`status-badge ${result.success !== false ? 'success' : 'error'}`}>
                        {result.success !== false ? '✓ Success' : '✗ Failed'}
                      </span>
                    </div>

                    {result.error && (
                      <div className="result-error">
                        <h4>Error</h4>
                        <pre>{result.error}</pre>
                      </div>
                    )}

                    {result && !result.error && (
                      <div className="result-data">
                        <h4>Result Data</h4>
                        <pre>{JSON.stringify(result, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <p>← Select a workflow to start simulation</p>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
                .workflow-simulator {
                    padding: 2rem;
                    max-width: 1400px;
                    margin: 0 auto;
                }

                .simulator-header {
                    margin-bottom: 2rem;
                }

                .simulator-header h1 {
                    margin: 0 0 0.5rem 0;
                    color: var(--color-black);
                }

                .simulator-header p {
                    margin: 0 0 1rem 0;
                    color: var(--color-gray);
                }

                .header-actions {
                    display: flex;
                    gap: 1rem;
                }

                .simulator-content {
                    display: grid;
                    grid-template-columns: 350px 1fr;
                    gap: 2rem;
                }

                .workflows-panel h2,
                .simulation-panel h2 {
                    margin: 0 0 1rem 0;
                    color: var(--color-black);
                }

                .workflows-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .workflow-card {
                    padding: 1rem;
                    background: var(--bg-card);
                    border: 2px solid var(--color-gray-lighter);
                    border-radius: var(--radius-lg);
                    cursor: pointer;
                    transition: all var(--transition-base);
                }

                .workflow-card:hover {
                    border-color: var(--color-purple-primary);
                    transform: translateY(-2px);
                    box-shadow: var(--shadow-md);
                }

                .workflow-card.selected {
                    border-color: var(--color-purple-primary);
                    background: var(--color-purple-lighter);
                }

                .workflow-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.5rem;
                }

                .workflow-card-header h3 {
                    margin: 0;
                    font-size: 1rem;
                    color: var(--color-black);
                }

                .workflow-description {
                    margin: 0 0 0.5rem 0;
                    font-size: 0.875rem;
                    color: var(--color-gray);
                }

                .workflow-meta {
                    margin: 0;
                    font-size: 0.75rem;
                    color: var(--color-gray);
                }

                .simulation-panel {
                    background: var(--bg-card);
                    padding: 2rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-sm);
                }

                .panel-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1.5rem;
                }

                .trigger-selection {
                    margin-bottom: 1.5rem;
                }

                .trigger-selection label {
                    display: block;
                    font-weight: 600;
                    margin-bottom: 0.5rem;
                    color: var(--color-black);
                }

                .trigger-selection select {
                    width: 100%;
                    padding: 0.75rem;
                    border: 2px solid var(--color-gray-lighter);
                    border-radius: var(--radius-md);
                    font-size: 0.875rem;
                }

                .payload-editor {
                    margin-bottom: 1.5rem;
                }

                .editor-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.5rem;
                }

                .editor-header label {
                    font-weight: 600;
                    color: var(--color-black);
                }

                .editor-hint {
                    font-size: 0.875rem;
                    color: var(--color-gray);
                    font-style: italic;
                }

                .payload-textarea {
                    width: 100%;
                    padding: 1rem;
                    border: 2px solid var(--color-gray-lighter);
                    border-radius: var(--radius-md);
                    font-family: 'Courier New', monospace;
                    font-size: 0.875rem;
                    resize: vertical;
                    background: var(--color-white);
                    transition: border-color var(--transition-base);
                }

                .payload-textarea:focus {
                    outline: none;
                    border-color: var(--color-purple-primary);
                    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
                }

                .editor-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-top: 0.5rem;
                    padding-top: 0.5rem;
                    border-top: 1px solid var(--color-gray-lighter);
                }

                .char-count {
                    font-size: 0.75rem;
                    color: var(--color-gray);
                }

                .simulation-controls {
                    display: flex;
                    gap: 1rem;
                    margin-bottom: 1.5rem;
                }

                .btn-large {
                    flex: 1;
                }

                .simulation-result {
                    margin-top: 2rem;
                    padding: 1.5rem;
                    background: var(--color-gray-lighter);
                    border-radius: var(--radius-lg);
                }

                .result-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1rem;
                }

                .result-header h3 {
                    margin: 0;
                    color: var(--color-black);
                }

                .status-badge {
                    padding: 0.25rem 0.75rem;
                    border-radius: var(--radius-full);
                    font-size: 0.875rem;
                    font-weight: 600;
                }

                .status-badge.success {
                    background: var(--color-green-lighter);
                    color: var(--color-green-dark);
                }

                .status-badge.error {
                    background: var(--color-orange-lighter);
                    color: var(--color-orange-dark);
                }

                .result-error {
                    padding: 1rem;
                    background: #fee;
                    border-left: 4px solid #f44;
                    border-radius: var(--radius-md);
                    margin-bottom: 1rem;
                }

                .result-error h4 {
                    margin: 0 0 0.5rem 0;
                }

                .result-error pre {
                    margin: 0;
                    font-family: 'Courier New', monospace;
                    font-size: 0.875rem;
                    white-space: pre-wrap;
                }

                .result-data {
                    margin-bottom: 1rem;
                }

                .result-data h4 {
                    margin: 0 0 0.5rem 0;
                    color: var(--color-black);
                }

                .result-data pre {
                    padding: 1rem;
                    background: var(--color-white);
                    border-radius: var(--radius-md);
                    overflow-x: auto;
                    font-family: 'Courier New', monospace;
                    font-size: 0.875rem;
                }

                .result-logs {
                    margin-bottom: 1rem;
                }

                .result-logs h4 {
                    margin: 0 0 0.5rem 0;
                    color: var(--color-black);
                }

                .logs-container {
                    padding: 1rem;
                    background: var(--color-white);
                    border-radius: var(--radius-md);
                    max-height: 300px;
                    overflow-y: auto;
                    font-family: 'Courier New', monospace;
                    font-size: 0.75rem;
                }

                .log-line {
                    padding: 0.25rem 0;
                    border-bottom: 1px solid var(--color-gray-lighter);
                }

                .log-line:last-child {
                    border-bottom: none;
                }

                .empty-state {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 300px;
                    color: var(--color-gray);
                    font-size: 1.125rem;
                }

                .simulation-history {
                    background: var(--bg-card);
                    padding: 2rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-sm);
                }

                .simulation-history h2 {
                    margin: 0 0 1.5rem 0;
                    color: var(--color-black);
                }

                .history-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .history-item {
                    padding: 1rem;
                    background: var(--color-gray-lighter);
                    border-radius: var(--radius-md);
                    cursor: pointer;
                    transition: all var(--transition-base);
                }

                .history-item:hover {
                    background: var(--color-purple-lighter);
                    transform: translateX(4px);
                }

                .history-item-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.5rem;
                }

                .workflow-name {
                    font-weight: 600;
                    color: var(--color-black);
                }

                .history-item-meta {
                    display: flex;
                    gap: 1rem;
                    font-size: 0.875rem;
                    color: var(--color-gray);
                }

                .samples-view {
                    background: var(--bg-card);
                    padding: 2rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-sm);
                }

                .samples-view h2 {
                    margin: 0 0 0.5rem 0;
                    color: var(--color-black);
                }

                .samples-view .subtitle {
                    margin: 0 0 1.5rem 0;
                    color: var(--color-gray);
                }

                .samples-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
                    gap: 1.5rem;
                }

                .sample-card {
                    padding: 1.5rem;
                    background: var(--color-gray-lighter);
                    border: 2px solid var(--color-gray-lighter);
                    border-radius: var(--radius-lg);
                    transition: all var(--transition-base);
                }

                .sample-card:hover {
                    border-color: var(--color-purple-primary);
                    box-shadow: var(--shadow-md);
                }

                .sample-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.5rem;
                }

                .sample-header h3 {
                    margin: 0;
                    font-size: 1.125rem;
                    color: var(--color-black);
                }

                .sample-description {
                    margin: 0 0 1rem 0;
                    font-size: 0.875rem;
                    color: var(--color-gray);
                }

                .sample-payload {
                    margin-bottom: 1rem;
                    background: var(--color-white);
                    border-radius: var(--radius-md);
                    padding: 1rem;
                }

                .payload-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.5rem;
                }

                .payload-label {
                    font-size: 0.75rem;
                    font-weight: 600;
                    color: var(--color-gray);
                    text-transform: uppercase;
                }

                .payload-code {
                    margin: 0;
                    padding: 0.75rem;
                    background: #f8f9fa;
                    border-radius: var(--radius-sm);
                    font-family: 'Courier New', monospace;
                    font-size: 0.75rem;
                    overflow-x: auto;
                    max-height: 200px;
                    overflow-y: auto;
                }

                .btn-xs {
                    padding: 0.25rem 0.75rem;
                    font-size: 0.75rem;
                }

                .btn-sm {
                    padding: 0.5rem 1rem;
                    font-size: 0.875rem;
                }

                @media (max-width: 1024px) {
                    .simulator-content {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
    </div>
  );
};
