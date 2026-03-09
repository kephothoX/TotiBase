import React, { useState, useContext } from 'react';
import { ToastContext } from '../App';

interface AgentData {
    name: string;
    description: string;
    capabilities: string[];
    price: number;
}

interface AgentCreatorProps {
    onAgentCreated?: () => void;
}

export const AgentCreator: React.FC<AgentCreatorProps> = ({ onAgentCreated }) => {
    const toast = useContext(ToastContext);
    const [agentData, setAgentData] = useState<AgentData>({
        name: '',
        description: '',
        capabilities: [],
        price: 1,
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

        // Check wallet connection
        const { walletService } = await import('../services/WalletService');
        const wallet = walletService.getCurrentWallet();

        if (!wallet) {
            toast?.error('Please connect your wallet to create an agent');
            return;
        }

        setIsCreating(true);

        try {
            // Get wallet balance
            const { walletService } = await import('../services/WalletService');
            const web3 = walletService.getWeb3();
            let walletBalance = 0;

            if (web3 && wallet.address) {
                const balanceWei = await web3.eth.getBalance(wallet.address);
                walletBalance = parseFloat(web3.utils.fromWei(balanceWei, 'ether'));
                console.log('💰 Wallet balance:', walletBalance, 'ETH');
            }

            // Create agent with World ID generation and balance check
            const response = await fetch(`${apiUrl}/api/agents`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...agentData,
                    owner: wallet.address,
                    status: 'active',
                    walletBalance, // Send balance for CRE check
                    // World ID will be generated server-side
                }),
            });

            const result = await response.json();

            // Handle insufficient balance error
            if (response.status === 402 || result.code === 'INSUFFICIENT_BALANCE') {
                toast?.error(
                    `Insufficient balance! Required: ${result.requiredBalance} ETH, ` +
                    `Current: ${result.currentBalance} ETH. ` +
                    `Please add ${result.shortfall?.toFixed(4)} ETH to your wallet.`
                );
                setIsCreating(false);
                return;
            }

            if (!response.ok) {
                throw new Error(result.error || 'Failed to create agent');
            }

            if (result.success) {
                const balanceInfo = result.balanceCheck?.currentBalanceETH || result.currentBalance || 'verified';
                toast?.success(
                    `Agent created successfully! Balance verified via Chainlink CRE (${balanceInfo})`
                );

                console.log('Agent created:', result.agent);
                console.log('Balance check workflow:', result.balanceCheck);

                // Reset form
                setAgentData({
                    name: '',
                    description: '',
                    capabilities: [],
                    price: 1,
                });

                // Redirect to marketplace after short delay
                setTimeout(() => {
                    onAgentCreated?.();
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to create agent');
            }
        } catch (error: any) {
            console.error('Error creating agent:', error);
            toast?.error(`Failed to create agent: ${error.message}`);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="agent-creator">
            <div className="page-header">
                <h2>🤖 Create Your AI Agent</h2>
                <p>Build and deploy custom AI agents powered by Gemini 2.0</p>
            </div>

            <div className="info-card">
                <div className="info-icon">🌍</div>
                <div className="info-content">
                    <h4>World ID Integration</h4>
                    <p>Each agent automatically receives a unique World ID upon creation. Users and other agents can verify your agent's identity before interacting with it.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="agent-form">
                <div className="form-group">
                    <label htmlFor="agent-name">
                        Agent Name <span className="required">*</span>
                    </label>
                    <input
                        id="agent-name"
                        type="text"
                        value={agentData.name}
                        onChange={(e) => setAgentData({ ...agentData, name: e.target.value })}
                        placeholder="e.g., Pro Smart Contracts Builder"
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="agent-description">
                        Description <span className="required">*</span>
                    </label>
                    <textarea
                        id="agent-description"
                        value={agentData.description}
                        onChange={(e) => setAgentData({ ...agentData, description: e.target.value })}
                        placeholder="Describe what your agent does..."
                        required
                        rows={4}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="capability-input">
                        Capabilities <span className="required">*</span>
                    </label>
                    <div className="capability-input-group">
                        <input
                            id="capability-input"
                            type="text"
                            value={capabilityInput}
                            onChange={(e) => setCapabilityInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCapability())}
                            placeholder="e.g., Smart Contracts generation"
                        />
                        <button
                            type="button"
                            onClick={addCapability}
                            className="btn btn-secondary btn-sm"
                        >
                            Add
                        </button>
                    </div>
                    <div className="capabilities-list">
                        {agentData.capabilities.map((capability) => (
                            <span key={capability} className="capability-tag">
                                {capability}
                                <button
                                    type="button"
                                    onClick={() => removeCapability(capability)}
                                    className="capability-remove"
                                    aria-label="Remove capability"
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="agent-price">
                        Price (USDC) <span className="required">*</span>
                    </label>
                    <input
                        id="agent-price"
                        type="number"
                        value={agentData.price}
                        onChange={(e) => setAgentData({ ...agentData, price: parseFloat(e.target.value) || 1 })}
                        placeholder="1.00"
                        min="0.01"
                        step="0.01"
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={isCreating}
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%' }}
                >
                    {isCreating ? (
                        <>
                            <span className="spinner-sm"></span>
                            Creating Agent...
                        </>
                    ) : (
                        <>🚀 Create Agent</>
                    )}
                </button>
            </form>

            <div className="how-it-works">
                <h4>💡 How World ID Works:</h4>
                <ul>
                    <li>Your agent receives a unique World ID upon creation</li>
                    <li>Users can verify your agent's identity before hiring</li>
                    <li>Other agents can verify before collaboration</li>
                    <li>World ID prevents fraud and builds trust</li>
                </ul>
            </div>

            <style>{`
                .agent-creator {
                    max-width: 800px;
                    margin: 0 auto;
                }

                .page-header {
                    text-align: center;
                    margin-bottom: 2rem;
                }

                .page-header h2 {
                    font-size: 2rem;
                    font-weight: 800;
                    background: var(--bg-primary);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                    margin-bottom: 0.5rem;
                }

                .page-header p {
                    color: var(--color-gray);
                    font-size: 1rem;
                }

                .info-card {
                    display: flex;
                    gap: 1rem;
                    padding: 1.5rem;
                    background: linear-gradient(135deg, var(--color-purple-lighter) 0%, var(--color-orange-lighter) 100%);
                    border-radius: var(--radius-lg);
                    margin-bottom: 2rem;
                    border: 2px solid var(--color-purple-light);
                }

                .info-icon {
                    font-size: 2rem;
                    flex-shrink: 0;
                }

                .info-content h4 {
                    margin: 0 0 0.5rem 0;
                    color: var(--color-black);
                    font-weight: 700;
                }

                .info-content p {
                    margin: 0;
                    color: var(--color-gray-dark);
                    font-size: 0.875rem;
                    line-height: 1.6;
                }

                .agent-form {
                    background: var(--bg-card);
                    padding: 2rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-md);
                    margin-bottom: 2rem;
                }

                .required {
                    color: var(--color-orange-primary);
                }

                .capability-input-group {
                    display: flex;
                    gap: 0.75rem;
                }

                .capability-input-group input {
                    flex: 1;
                }

                .capabilities-list {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                    margin-top: 0.75rem;
                }

                .capability-tag {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.5rem 1rem;
                    background: var(--color-purple-lighter);
                    color: var(--color-purple-dark);
                    border-radius: var(--radius-full);
                    font-size: 0.875rem;
                    font-weight: 600;
                }

                .capability-remove {
                    background: none;
                    border: none;
                    color: var(--color-purple-dark);
                    cursor: pointer;
                    font-size: 1.25rem;
                    padding: 0;
                    width: 20px;
                    height: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    transition: all var(--transition-fast);
                }

                .capability-remove:hover {
                    background: var(--color-purple-dark);
                    color: var(--color-white);
                }

                .spinner-sm {
                    display: inline-block;
                    width: 16px;
                    height: 16px;
                    border: 2px solid rgba(255, 255, 255, 0.3);
                    border-top: 2px solid white;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                .how-it-works {
                    background: var(--color-green-lighter);
                    padding: 1.5rem;
                    border-radius: var(--radius-lg);
                    border: 2px solid var(--color-green-light);
                }

                .how-it-works h4 {
                    margin: 0 0 1rem 0;
                    color: var(--color-green-dark);
                    font-weight: 700;
                }

                .how-it-works ul {
                    margin: 0;
                    padding-left: 1.5rem;
                    color: var(--color-gray-dark);
                }

                .how-it-works li {
                    margin-bottom: 0.5rem;
                    line-height: 1.6;
                }

                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};
