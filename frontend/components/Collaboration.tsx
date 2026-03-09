import React, { useState, useContext } from 'react';
import { ToastContext } from '../App';

interface CollaborationAgent {
    agentId: string;
    role: string;
    revenueShare: number;
}

interface Collaboration {
    id: string;
    name: string;
    description: string;
    agents: CollaborationAgent[];
    totalRevenue: number;
    status: 'draft' | 'active' | 'paused' | 'completed';
    createdAt: number;
}

export const Collaboration: React.FC = () => {
    const toast = useContext(ToastContext);
    const [collaborations, setCollaborations] = useState<Collaboration[]>([
        {
            id: 'collab-demo-1',
            name: 'Market Analysis Pipeline',
            description: 'Automated market analysis with content generation',
            agents: [
                { agentId: 'agent-1', role: 'Market Analyzer', revenueShare: 60 },
                { agentId: 'agent-2', role: 'Content Writer', revenueShare: 40 },
            ],
            totalRevenue: 450,
            status: 'active',
            createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
        },
    ]);
    const [showBuilder, setShowBuilder] = useState(false);
    const [collabName, setCollabName] = useState('');
    const [collabDescription, setCollabDescription] = useState('');
    const [agents, setAgents] = useState<CollaborationAgent[]>([]);

    const handleCreateNew = () => {
        setShowBuilder(true);
        setCollabName('');
        setCollabDescription('');
        setAgents([]);
    };

    const handleAddAgent = () => {
        setAgents([...agents, { agentId: `agent-${agents.length + 1}`, role: '', revenueShare: 0 }]);
    };

    const handleRemoveAgent = (index: number) => {
        setAgents(agents.filter((_, i) => i !== index));
    };

    const handleAgentChange = (index: number, field: keyof CollaborationAgent, value: string | number) => {
        const newAgents = [...agents];
        newAgents[index] = { ...newAgents[index], [field]: value };
        setAgents(newAgents);
    };

    const getTotalShare = () => {
        return agents.reduce((sum, a) => sum + a.revenueShare, 0);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const totalShare = getTotalShare();

        if (Math.abs(totalShare - 100) > 0.1) {
            toast?.error('Revenue shares must total 100%');
            return;
        }

        const newCollab: Collaboration = {
            id: `collab-${Date.now()}`,
            name: collabName,
            description: collabDescription,
            agents,
            totalRevenue: 0,
            status: 'active',
            createdAt: Date.now(),
        };

        setCollaborations([...collaborations, newCollab]);
        setShowBuilder(false);
        toast?.success('Collaboration deployed successfully!');
    };

    if (showBuilder) {
        return (
            <div className="collaboration">
                <div className="collaboration-builder">
                    <div className="builder-header">
                        <h2>Create New Collaboration</h2>
                        <button onClick={() => setShowBuilder(false)} className="btn btn-secondary">✕ Close</button>
                    </div>

                    <form onSubmit={handleSubmit} className="collaboration-form">
                        <div className="form-section">
                            <h3>Basic Information</h3>
                            <div className="form-group">
                                <label htmlFor="collab-name">Collaboration Name *</label>
                                <input
                                    type="text"
                                    id="collab-name"
                                    value={collabName}
                                    onChange={(e) => setCollabName(e.target.value)}
                                    placeholder="e.g., Market Analysis & Content Pipeline"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="collab-description">Description *</label>
                                <textarea
                                    id="collab-description"
                                    value={collabDescription}
                                    onChange={(e) => setCollabDescription(e.target.value)}
                                    rows={3}
                                    placeholder="Describe what this collaboration does..."
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-section">
                            <h3>Agents & Revenue Sharing</h3>
                            <p className="section-description">Add agents and configure their revenue share</p>

                            {agents.map((agent, index) => (
                                <div key={index} className="agent-config-row">
                                    <input
                                        type="text"
                                        placeholder="Role (e.g., Analyzer)"
                                        value={agent.role}
                                        onChange={(e) => handleAgentChange(index, 'role', e.target.value)}
                                        required
                                    />
                                    <input
                                        type="number"
                                        placeholder="Revenue %"
                                        value={agent.revenueShare}
                                        onChange={(e) => handleAgentChange(index, 'revenueShare', parseFloat(e.target.value))}
                                        min="0"
                                        max="100"
                                        required
                                    />
                                    <button type="button" onClick={() => handleRemoveAgent(index)} className="btn btn-sm btn-danger">
                                        ✕
                                    </button>
                                </div>
                            ))}

                            <button type="button" onClick={handleAddAgent} className="btn btn-secondary">
                                ➕ Add Agent
                            </button>

                            <div className="revenue-summary">
                                <strong>Total Revenue Share:</strong>
                                <span>{getTotalShare().toFixed(1)}%</span>
                                {Math.abs(getTotalShare() - 100) > 0.1 && (
                                    <span className="share-warning">⚠️ Must equal 100%</span>
                                )}
                            </div>
                        </div>

                        <div className="form-actions">
                            <button type="submit" className="btn btn-primary">
                                🚀 Deploy Collaboration
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="collaboration">
            <div className="collaboration-header">
                <h1>🤝 Agent Collaboration</h1>
                <p>Create multi-agent workflows with revenue sharing</p>
            </div>

            <div className="collaboration-actions">
                <button onClick={handleCreateNew} className="btn btn-primary">
                    ➕ New Collaboration
                </button>
            </div>

            <div className="collaborations-list">
                {collaborations.length === 0 ? (
                    <div className="empty-state">
                        <h3>No Collaborations Yet</h3>
                        <p>Create your first multi-agent collaboration to get started</p>
                    </div>
                ) : (
                    collaborations.map(collab => (
                        <div key={collab.id} className="collaboration-card">
                            <div className="collab-header">
                                <h3>{collab.name}</h3>
                                <span className={`status-badge status-${collab.status}`}>{collab.status}</span>
                            </div>
                            <p>{collab.description}</p>
                            <div className="collab-stats">
                                <div className="stat">
                                    <span className="stat-label">Agents</span>
                                    <span className="stat-value">{collab.agents.length}</span>
                                </div>
                                <div className="stat">
                                    <span className="stat-label">Revenue</span>
                                    <span className="stat-value">{collab.totalRevenue} USDC</span>
                                </div>
                            </div>
                            <div className="collab-agents">
                                {collab.agents.map((a, idx) => (
                                    <div key={idx} className="collab-agent-item">
                                        <span>{a.role}</span>
                                        <span>{a.revenueShare}%</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
