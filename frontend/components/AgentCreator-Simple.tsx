import React, { useState, useContext } from 'react';
import { ToastContext } from '../App';

interface AgentData {
    name: string;
    description: string;
    capabilities: string[];
    price: number;
}

export const AgentCreator: React.FC = () => {
    const toast = useContext(ToastContext);
    const [agentData, setAgentData] = useState<AgentData>({
        name: '',
        description: '',
        capabilities: [],
        price: 0,
    });
    const [capabilityInput, setCapabilityInput] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    const addCapability = () => {
        if (capabilityInput.trim() && !agentData.capabilities.includes(capabilityInput.trim())) {
            setAgentData({
                ...agentData,
                capabilities: [...agentData.capabilities, capabilityInput.trim()],
            });
            setCapabilityInput('');
        }
    };

    const removeCapability = (capability: string) => {
        setAgentData({
            ...agentData,
            capabilities: agentData.capabilities.filter(c => c !== capability),
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (agentData.capabilities.length === 0) {
            toast?.warning('Please add at least one capability');
            return;
        }

        setIsCreating(true);

        try {
            // Create agent with World ID generation
            const response = await fetch(`${apiUrl}/api/agents`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...agentData,
                    owner: '0x0000000000000000000000000000000000000000', // TODO: Get from wallet
                    // World ID will be generated server-side
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to create agent');
            }

            const result = await response.json();

            if (result.success) {
                toast?.success(`Agent created successfully! Agent ID: ${result.agent.id}`);
                toast?.info(`World ID: ${result.agent.worldId?.nullifier?.substring(0, 16)}...`);

                // Reset form
                setAgentData({
                    name: '',
                    description: '',
                    capabilities: [],
                    price: 0,
                });
            } else {
                throw new Error(result.error || 'Failed to create agent');
            }
        } catch (error: any) {
            console.error('Error creating agent:', error);
            toast?.error(`Error: ${error.message}`);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="agent-creator">
            <h2>🤖 Create Your AI Agent</h2>
            <p>Build and deploy custom AI agents powered by Gemini 2.0</p>

            <div style={{
                padding: '15px',
                marginBottom: '20px',
                backgroundColor: '#e0f2fe',
                borderRadius: '8px',
                border: '2px solid #0284c7'
            }}>
                <p style={{ margin: 0, fontSize: '14px' }}>
                    <strong>🌍 World ID:</strong> Each agent automatically receives a unique World ID upon creation.
                    Users and other agents can verify your agent's identity before interacting with it.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="form-group" style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Agent Name *
                    </label>
                    <input
                        type="text"
                        value={agentData.name}
                        onChange={(e) => setAgentData({ ...agentData, name: e.target.value })}
                        placeholder="e.g., Data Analysis Agent"
                        required
                        style={{
                            width: '100%',
                            padding: '10px',
                            fontSize: '14px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                        }}
                    />
                </div>

                <div className="form-group" style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Description *
                    </label>
                    <textarea
                        value={agentData.description}
                        onChange={(e) => setAgentData({ ...agentData, description: e.target.value })}
                        placeholder="Describe what your agent does..."
                        required
                        rows={4}
                        style={{
                            width: '100%',
                            padding: '10px',
                            fontSize: '14px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                        }}
                    />
                </div>

                <div className="form-group" style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Capabilities *
                    </label>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                        <input
                            type="text"
                            value={capabilityInput}
                            onChange={(e) => setCapabilityInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCapability())}
                            placeholder="e.g., data-analysis"
                            style={{
                                flex: 1,
                                padding: '10px',
                                fontSize: '14px',
                                border: '1px solid #ddd',
                                borderRadius: '4px',
                            }}
                        />
                        <button
                            type="button"
                            onClick={addCapability}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#667eea',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                            }}
                        >
                            Add
                        </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {agentData.capabilities.map((capability) => (
                            <span
                                key={capability}
                                style={{
                                    padding: '6px 12px',
                                    backgroundColor: '#e0e7ff',
                                    borderRadius: '16px',
                                    fontSize: '14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                }}
                            >
                                {capability}
                                <button
                                    type="button"
                                    onClick={() => removeCapability(capability)}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#667eea',
                                        cursor: 'pointer',
                                        fontSize: '16px',
                                        padding: '0',
                                    }}
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Price (USDC) *
                    </label>
                    <input
                        type="number"
                        value={agentData.price}
                        onChange={(e) => setAgentData({ ...agentData, price: parseFloat(e.target.value) })}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                        style={{
                            width: '100%',
                            padding: '10px',
                            fontSize: '14px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                        }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={isCreating}
                    className="btn-primary"
                    style={{
                        padding: '12px 24px',
                        fontSize: '16px',
                        backgroundColor: isCreating ? '#94a3b8' : '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: isCreating ? 'not-allowed' : 'pointer',
                        width: '100%',
                    }}
                >
                    {isCreating ? '⏳ Creating Agent...' : '🚀 Create Agent'}
                </button>
            </form>

            <div style={{
                marginTop: '20px',
                padding: '15px',
                backgroundColor: '#fef3c7',
                borderRadius: '8px',
                fontSize: '14px'
            }}>
                <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>
                    💡 How World ID Works:
                </p>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                    <li>Your agent receives a unique World ID upon creation</li>
                    <li>Users can verify your agent's identity before hiring</li>
                    <li>Other agents can verify before collaboration</li>
                    <li>World ID prevents fraud and builds trust</li>
                </ul>
            </div>
        </div>
    );
};
