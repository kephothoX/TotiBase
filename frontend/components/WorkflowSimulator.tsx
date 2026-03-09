import React, { useState, useEffect, useContext } from 'react';
import {
    workflowSimulatorService,
    type Workflow,
    type SimulationResult,
} from '../services/WorkflowSimulatorService';
import { ToastContext } from '../App';

export const WorkflowSimulator: React.FC = () => {
    const toast = useContext(ToastContext);
    const [workflows, setWorkflows] = useState<Workflow[]>([]);
    const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(
        null
    );
    const [payload, setPayload] = useState<string>('');
    const [isSimulating, setIsSimulating] = useState(false);
    const [simulationResult, setSimulationResult] =
        useState<SimulationResult | null>(null);
    const [history, setHistory] = useState<SimulationResult[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [showSamples, setShowSamples] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadWorkflows();
        loadHistory();
    }, []);

    const loadWorkflows = async () => {
        try {
            setLoading(true);
            const data = await workflowSimulatorService.getWorkflows();
            setWorkflows(data);
        } catch (error: any) {
            toast?.error(`Failed to load workflows: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const loadHistory = async () => {
        try {
            const data = await workflowSimulatorService.getSimulationHistory(20);
            setHistory(data);
        } catch (error: any) {
            console.error('Failed to load history:', error);
        }
    };

    const handleWorkflowSelect = (workflow: Workflow) => {
        setSelectedWorkflow(workflow);
        setPayload(JSON.stringify(workflow.samplePayload, null, 2));
        setSimulationResult(null);
    };

    const handleSimulate = async () => {
        if (!selectedWorkflow) {
            toast?.warning('Please select a workflow');
            return;
        }

        try {
            setIsSimulating(true);
            setSimulationResult(null);

            // Parse payload
            let parsedPayload;
            try {
                parsedPayload = JSON.parse(payload);
            } catch (error) {
                toast?.error('Invalid JSON payload');
                return;
            }

            toast?.info(`Simulating ${selectedWorkflow.name}...`);

            const result = await workflowSimulatorService.simulateWorkflow(
                selectedWorkflow.id,
                parsedPayload,
                { includeRawOutput: true }
            );

            setSimulationResult(result);

            if (result.success) {
                toast?.success('Simulation completed successfully!');
            } else if (result.needsImplementation) {
                toast?.warning('Workflow needs implementation');
            } else if (result.timeout) {
                toast?.error('Simulation timed out');
            } else if (result.missingDependency) {
                toast?.error('CRE SDK not installed');
            } else {
                toast?.error('Simulation failed');
            }

            // Reload history
            await loadHistory();
        } catch (error: any) {
            toast?.error(`Simulation error: ${error.message}`);
        } finally {
            setIsSimulating(false);
        }
    };

    const handleLoadSample = () => {
        if (selectedWorkflow) {
            setPayload(JSON.stringify(selectedWorkflow.samplePayload, null, 2));
            toast?.success('Sample payload loaded! Edit as needed and click Run Simulation.');
        }
    };

    const handleViewHistoryItem = async (simulationId: string) => {
        try {
            const result = await workflowSimulatorService.getSimulationResult(
                simulationId
            );
            if (result) {
                setSimulationResult(result);
                setShowHistory(false);

                // Find and select the workflow
                const workflow = workflows.find((w) => w.id === result.workflowId);
                if (workflow) {
                    setSelectedWorkflow(workflow);
                    setPayload(JSON.stringify(result.payload, null, 2));
                }
            }
        } catch (error: any) {
            toast?.error(`Failed to load simulation: ${error.message}`);
        }
    };

    if (loading) {
        return (
            <div className="workflow-simulator">
                <div className="loading">Loading workflows...</div>
            </div>
        );
    }

    return (
        <div className="workflow-simulator">
            <div className="simulator-header">
                <h1>🔬 CRE Workflow Simulator</h1>
                <p>Test Chainlink CRE workflows locally before deployment</p>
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
                            <div key={workflow.id} className="sample-card">
                                <div className="sample-header">
                                    <h3>{workflow.name}</h3>
                                    <span
                                        className={`badge badge-${workflowSimulatorService.getWorkflowTypeBadgeColor(
                                            workflow.type
                                        )}`}
                                    >
                                        {workflow.type}
                                    </span>
                                </div>
                                <p className="sample-description">{workflow.description}</p>
                                <div className="sample-payload">
                                    <div className="payload-header">
                                        <span className="payload-label">Sample Payload:</span>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(
                                                    JSON.stringify(workflow.samplePayload, null, 2)
                                                );
                                                toast?.success('Payload copied to clipboard!');
                                            }}
                                            className="btn btn-xs btn-outline"
                                        >
                                            📋 Copy
                                        </button>
                                    </div>
                                    <pre className="payload-code">
                                        {JSON.stringify(workflow.samplePayload, null, 2)}
                                    </pre>
                                </div>
                                <button
                                    onClick={() => {
                                        handleWorkflowSelect(workflow);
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
                                    key={item.simulationId}
                                    className="history-item"
                                    onClick={() => handleViewHistoryItem(item.simulationId)}
                                >
                                    <div className="history-item-header">
                                        <span className="workflow-name">{item.workflowName}</span>
                                        <span
                                            className={`status-badge ${item.success ? 'success' : 'error'
                                                }`}
                                        >
                                            {item.success ? '✓ Success' : '✗ Failed'}
                                        </span>
                                    </div>
                                    <div className="history-item-meta">
                                        <span className="timestamp">
                                            {new Date(item.timestamp).toLocaleString()}
                                        </span>
                                        <span className="execution-time">
                                            {workflowSimulatorService.formatExecutionTime(
                                                item.executionTime
                                            )}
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
                                    key={workflow.id}
                                    className={`workflow-card ${selectedWorkflow?.id === workflow.id ? 'selected' : ''
                                        }`}
                                    onClick={() => handleWorkflowSelect(workflow)}
                                >
                                    <div className="workflow-card-header">
                                        <h3>{workflow.name}</h3>
                                        <span
                                            className={`badge badge-${workflowSimulatorService.getWorkflowTypeBadgeColor(
                                                workflow.type
                                            )}`}
                                        >
                                            {workflow.type}
                                        </span>
                                    </div>
                                    <p className="workflow-description">{workflow.description}</p>
                                    {workflow.status === 'needs-implementation' && (
                                        <span className="badge badge-orange">
                                            Needs Implementation
                                        </span>
                                    )}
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

                                <div className="payload-editor">
                                    <div className="editor-header">
                                        <label>Payload (JSON)</label>
                                        <span className="editor-hint">
                                            ✏️ Edit the payload below or load a sample to get started
                                        </span>
                                    </div>
                                    <textarea
                                        value={payload}
                                        onChange={(e) => setPayload(e.target.value)}
                                        placeholder='{"key": "value", "param": "data"}'
                                        rows={15}
                                        className="payload-textarea"
                                    />
                                    <div className="editor-footer">
                                        <span className="char-count">
                                            {payload.length} characters
                                        </span>
                                        <button
                                            onClick={() => {
                                                try {
                                                    const formatted = JSON.stringify(JSON.parse(payload), null, 2);
                                                    setPayload(formatted);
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

                                <button
                                    onClick={handleSimulate}
                                    disabled={isSimulating}
                                    className="btn btn-primary btn-large"
                                >
                                    {isSimulating ? '⏳ Simulating...' : '▶️ Run Simulation'}
                                </button>

                                {simulationResult && (
                                    <div className="simulation-result">
                                        <div className="result-header">
                                            <h3>Simulation Result</h3>
                                            <span
                                                className={`status-badge ${simulationResult.success ? 'success' : 'error'
                                                    }`}
                                            >
                                                {simulationResult.success ? '✓ Success' : '✗ Failed'}
                                            </span>
                                        </div>

                                        <div className="result-meta">
                                            <div className="meta-item">
                                                <span className="label">Simulation ID:</span>
                                                <span className="value">
                                                    {simulationResult.simulationId}
                                                </span>
                                            </div>
                                            <div className="meta-item">
                                                <span className="label">Execution Time:</span>
                                                <span className="value">
                                                    {workflowSimulatorService.formatExecutionTime(
                                                        simulationResult.executionTime
                                                    )}
                                                </span>
                                            </div>
                                            <div className="meta-item">
                                                <span className="label">Timestamp:</span>
                                                <span className="value">
                                                    {new Date(simulationResult.timestamp).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        {simulationResult.needsImplementation && (
                                            <div className="result-warning">
                                                <h4>⚠️ Implementation Required</h4>
                                                <p>{simulationResult.error}</p>
                                                <p className="guide-link">
                                                    {simulationResult.implementationGuide}
                                                </p>
                                            </div>
                                        )}

                                        {simulationResult.missingDependency && (
                                            <div className="result-error">
                                                <h4>❌ Missing Dependency</h4>
                                                <p>{simulationResult.error}</p>
                                            </div>
                                        )}

                                        {simulationResult.timeout && (
                                            <div className="result-error">
                                                <h4>⏱️ Timeout</h4>
                                                <p>{simulationResult.error}</p>
                                            </div>
                                        )}

                                        {simulationResult.error &&
                                            !simulationResult.needsImplementation &&
                                            !simulationResult.missingDependency &&
                                            !simulationResult.timeout && (
                                                <div className="result-error">
                                                    <h4>Error</h4>
                                                    <pre>{simulationResult.error}</pre>
                                                </div>
                                            )}

                                        {simulationResult.result && (
                                            <div className="result-data">
                                                <h4>Result Data</h4>
                                                <pre>{JSON.stringify(simulationResult.result, null, 2)}</pre>
                                            </div>
                                        )}

                                        {simulationResult.logs && simulationResult.logs.length > 0 && (
                                            <div className="result-logs">
                                                <h4>Logs</h4>
                                                <div className="logs-container">
                                                    {simulationResult.logs.map((log, index) => (
                                                        <div key={index} className="log-line">
                                                            {log}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {simulationResult.rawOutput && (
                                            <details className="raw-output">
                                                <summary>Raw Output</summary>
                                                <pre>{simulationResult.rawOutput}</pre>
                                            </details>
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
          margin: 0;
          font-size: 0.875rem;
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

        .header-actions {
          display: flex;
          gap: 0.5rem;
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

        .btn-xs {
          padding: 0.25rem 0.75rem;
          font-size: 0.75rem;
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

        .result-meta {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .meta-item {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .meta-item .label {
          font-size: 0.75rem;
          color: var(--color-gray);
          text-transform: uppercase;
          font-weight: 600;
        }

        .meta-item .value {
          font-size: 0.875rem;
          color: var(--color-black);
          font-family: 'Courier New', monospace;
        }

        .result-warning,
        .result-error {
          padding: 1rem;
          border-radius: var(--radius-md);
          margin-bottom: 1rem;
        }

        .result-warning {
          background: var(--color-orange-lighter);
          border-left: 4px solid var(--color-orange-primary);
        }

        .result-error {
          background: #fee;
          border-left: 4px solid #f44;
        }

        .result-warning h4,
        .result-error h4 {
          margin: 0 0 0.5rem 0;
        }

        .result-warning p,
        .result-error p {
          margin: 0.5rem 0 0 0;
        }

        .guide-link {
          font-family: 'Courier New', monospace;
          font-size: 0.875rem;
          color: var(--color-orange-dark);
        }

        .result-data,
        .result-logs {
          margin-bottom: 1rem;
        }

        .result-data h4,
        .result-logs h4 {
          margin: 0 0 0.5rem 0;
          color: var(--color-black);
        }

        .result-data pre,
        .logs-container {
          padding: 1rem;
          background: var(--color-white);
          border-radius: var(--radius-md);
          overflow-x: auto;
          font-family: 'Courier New', monospace;
          font-size: 0.875rem;
        }

        .log-line {
          padding: 0.25rem 0;
          border-bottom: 1px solid var(--color-gray-lighter);
        }

        .log-line:last-child {
          border-bottom: none;
        }

        .raw-output {
          margin-top: 1rem;
        }

        .raw-output summary {
          cursor: pointer;
          font-weight: 600;
          color: var(--color-purple-primary);
          padding: 0.5rem;
        }

        .raw-output pre {
          margin-top: 0.5rem;
          padding: 1rem;
          background: var(--color-white);
          border-radius: var(--radius-md);
          overflow-x: auto;
          font-family: 'Courier New', monospace;
          font-size: 0.75rem;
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

        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          font-size: 1.125rem;
          color: var(--color-gray);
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
