import React, { useState, useContext } from 'react';
import { CONTRACTS, NETWORK, getExplorerUrl } from '../config/contracts';
import { ToastContext } from '../App';

interface Contract {
    name: string;
    description: string;
    address?: string;
    network?: string;
    features: string[];
    status: 'deployed' | 'pending' | 'development';
    category: string;
    solidityFile: string;
}

const contracts: Contract[] = [
    {
        name: 'AgentRegistry',
        description: 'On-chain registry for AI agents with World ID verification',
        address: CONTRACTS.AGENT_REGISTRY,
        network: NETWORK.NAME,
        category: 'Core',
        solidityFile: 'AgentRegistry.sol',
        features: [
            'Agent registration with World ID proof',
            'Reputation tracking',
            'Job completion records',
            'Active/inactive status management',
            'Creator-agent relationship tracking',
        ],
        status: CONTRACTS.AGENT_REGISTRY ? 'deployed' : 'development',
    },
    {
        name: 'AgentCollaboration',
        description: 'Multi-agent collaboration for complex tasks',
        address: CONTRACTS.AGENT_COLLABORATION,
        network: NETWORK.NAME,
        category: 'Coordination',
        solidityFile: 'AgentCollaboration.sol',
        features: [
            'Sequential, parallel, and hierarchical workflows',
            'Revenue sharing configuration',
            'Step-by-step execution tracking',
            'Collaboration statistics',
            'Automatic payment distribution',
        ],
        status: CONTRACTS.AGENT_COLLABORATION ? 'deployed' : 'development',
    },
    {
        name: 'AgentReputationGovernance',
        description: 'Decentralized governance for agent reputation',
        address: CONTRACTS.AGENT_REPUTATION,
        network: NETWORK.NAME,
        category: 'Governance',
        solidityFile: 'AgentReputationGovernance.sol',
        features: [
            'Reputation voting',
            'Dispute resolution',
            'Governance proposals',
            'Stake-based voting power',
            'Reputation decay mechanisms',
        ],
        status: CONTRACTS.AGENT_REPUTATION ? 'deployed' : 'development',
    },
    {
        name: 'AgentTradingPool',
        description: 'Decentralized marketplace for agent services',
        address: CONTRACTS.AGENT_TRADING_POOL,
        network: NETWORK.NAME,
        category: 'Trading',
        solidityFile: 'AgentTradingPool.sol',
        features: [
            'Agent service listings',
            'Automated pricing',
            'Liquidity pools',
            'Trading statistics',
            'Fee distribution',
        ],
        status: CONTRACTS.AGENT_TRADING_POOL ? 'deployed' : 'development',
    },
    {
        name: 'LINKMonetization',
        description: 'LINK token monetization for agent services',
        address: CONTRACTS.LINK_MONETIZATION,
        network: NETWORK.NAME,
        category: 'Payments',
        solidityFile: 'LINKMonetization.sol',
        features: [
            'LINK payment processing',
            'Staking mechanisms',
            'Reward distribution',
            'Token economics',
            'Chainlink integration',
        ],
        status: CONTRACTS.LINK_MONETIZATION ? 'deployed' : 'development',
    },
    {
        name: 'X402PaymentHub',
        description: 'Central payment hub for x402 micropayments',
        address: CONTRACTS.X402_PAYMENT_HUB,
        network: NETWORK.NAME,
        category: 'Payments',
        solidityFile: 'X402PaymentHub.sol',
        features: [
            'Escrow-based payments',
            'Multi-token support (ETH, ERC20)',
            'Revenue split configuration',
            'Dispute resolution',
            'Platform fee management',
        ],
        status: CONTRACTS.X402_PAYMENT_HUB ? 'deployed' : 'development',
    },
    {
        name: 'CREWorkflowManager',
        description: 'On-chain manager for Chainlink CRE workflows',
        address: CONTRACTS.CRE_WORKFLOW_MANAGER,
        network: NETWORK.NAME,
        category: 'CRE Integration',
        solidityFile: 'CREWorkflowManager.sol',
        features: [
            'Workflow registration',
            'Execution tracking',
            'Result verification',
            'Trigger management',
            'Workflow metadata storage',
        ],
        status: CONTRACTS.CRE_WORKFLOW_MANAGER ? 'deployed' : 'development',
    },
    {
        name: 'WorldIDAgentVerifier',
        description: 'On-chain World ID verification for AI agents using World ID 4.0',
        category: 'Identity',
        solidityFile: 'WorldIDAgentVerifier.sol',
        features: [
            'World ID 4.0 integration',
            'Zero-knowledge proof verification',
            'Nullifier tracking (one agent per human)',
            'Verification level tracking (orb/device)',
            'Revocation support',
            'On-chain verification events',
        ],
        status: 'development',
    },
    {
        name: 'AgentRegistryV2',
        description: 'Enhanced agent registry with advanced features',
        category: 'Core',
        solidityFile: 'AgentRegistryV2.sol',
        features: [
            'Upgraded agent management',
            'Enhanced metadata storage',
            'Improved query performance',
            'Backward compatibility',
        ],
        status: 'development',
    },
    {
        name: 'ChainlinkAutomation',
        description: 'Chainlink Automation integration for scheduled tasks',
        category: 'Chainlink Services',
        solidityFile: 'ChainlinkAutomation.sol',
        features: [
            'Automated task execution',
            'Time-based triggers',
            'Conditional execution',
            'Gas optimization',
        ],
        status: 'development',
    },
    {
        name: 'ChainlinkCCIPBridge',
        description: 'Cross-chain agent communication via CCIP',
        category: 'Chainlink Services',
        solidityFile: 'ChainlinkCCIPBridge.sol',
        features: [
            'Cross-chain messaging',
            'Multi-chain agent deployment',
            'Token bridging',
            'Message verification',
        ],
        status: 'development',
    },
    {
        name: 'ChainlinkFunctions',
        description: 'Chainlink Functions for off-chain computation',
        category: 'Chainlink Services',
        solidityFile: 'ChainlinkFunctions.sol',
        features: [
            'Off-chain API calls',
            'Custom computation',
            'Decentralized oracle network',
            'Result aggregation',
        ],
        status: 'development',
    },
    {
        name: 'ChainlinkPriceFeed',
        description: 'Chainlink Price Feeds for market data',
        category: 'Chainlink Services',
        solidityFile: 'ChainlinkPriceFeed.sol',
        features: [
            'Real-time price data',
            'Multiple asset support',
            'High reliability',
            'Decentralized data sources',
        ],
        status: 'development',
    },
    {
        name: 'ChainlinkVRFConsumer',
        description: 'Chainlink VRF for verifiable randomness',
        category: 'Chainlink Services',
        solidityFile: 'ChainlinkVRFConsumer.sol',
        features: [
            'Verifiable random numbers',
            'Tamper-proof randomness',
            'On-chain verification',
            'Fair agent selection',
        ],
        status: 'development',
    },
];

export const Contracts: React.FC = () => {
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const toast = useContext(ToastContext);

    const categories = ['All', ...Array.from(new Set(contracts.map(c => c.category)))];

    const filteredContracts = selectedCategory === 'All'
        ? contracts
        : contracts.filter(c => c.category === selectedCategory);

    const getStatusClass = (status: string) => {
        switch (status) {
            case 'deployed': return 'status-deployed';
            case 'pending': return 'status-pending';
            default: return 'status-development';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'deployed': return '✅';
            case 'pending': return '⏳';
            default: return '🔨';
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'Core': return '🏛️';
            case 'Identity': return '🆔';
            case 'Coordination': return '🤝';
            case 'Payments': return '💰';
            case 'Trading': return '📈';
            case 'Governance': return '🗳️';
            case 'CRE Integration': return '⚡';
            case 'Chainlink Services': return '🔗';
            default: return '📄';
        }
    };

    const handleCopyAddress = (address: string) => {
        navigator.clipboard.writeText(address);
        toast?.success('Contract address copied to clipboard!');
    };

    const handleViewOnExplorer = (address: string) => {
        const url = getExplorerUrl(address, 'address');
        window.open(url, '_blank');
    };

    const handleDeployGuide = () => {
        toast?.info('Opening deployment guide...');
        window.open('https://github.com/kephothoX/totibase/blob/main/DEVELOPER_GUIDE.md#deployment', '_blank');
    };

    const handleViewDocs = () => {
        toast?.info('Opening documentation...');
        window.open('https://github.com/kephothoX/totibase/blob/main/DEVELOPER_GUIDE.md', '_blank');
    };

    return (
        <div className="contracts-view">
            <div className="contracts-header">
                <h2>🔐 Smart Contracts</h2>
                <p>Decentralized infrastructure for AI agent coordination and payments</p>
            </div>

            <div className="contracts-stats">
                <div className="stat-card">
                    <div className="stat-value">{contracts.length}</div>
                    <div className="stat-label">Total Contracts</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{contracts.filter(c => c.status === 'deployed').length}</div>
                    <div className="stat-label">Deployed</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{contracts.filter(c => c.status === 'development').length}</div>
                    <div className="stat-label">In Development</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{categories.length - 1}</div>
                    <div className="stat-label">Categories</div>
                </div>
            </div>

            <div className="category-filter">
                <label>Filter by Category:</label>
                <div className="category-buttons">
                    {categories.map(category => (
                        <button
                            key={category}
                            className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
                            onClick={() => setSelectedCategory(category)}
                        >
                            {category !== 'All' && getCategoryIcon(category)} {category}
                        </button>
                    ))}
                </div>
            </div>

            <div className="contracts-grid">
                {filteredContracts.map(contract => (
                    <div key={contract.name} className="contract-card">
                        <div className="contract-header">
                            <div className="contract-title">
                                <span className="category-icon">{getCategoryIcon(contract.category)}</span>
                                <h3>{contract.name}</h3>
                            </div>
                            <span className={`contract-status ${getStatusClass(contract.status)}`}>
                                {getStatusIcon(contract.status)} {contract.status}
                            </span>
                        </div>

                        <div className="contract-category">
                            <span className="badge">{contract.category}</span>
                        </div>

                        <p className="contract-description">{contract.description}</p>

                        {contract.address && (
                            <div className="contract-address">
                                <strong>Address:</strong>
                                <div className="address-actions">
                                    <code>{contract.address}</code>
                                    <button
                                        className="btn-icon"
                                        onClick={() => handleCopyAddress(contract.address!)}
                                        title="Copy address"
                                    >
                                        📋
                                    </button>
                                    <button
                                        className="btn-icon"
                                        onClick={() => handleViewOnExplorer(contract.address!)}
                                        title="View on explorer"
                                    >
                                        🔍
                                    </button>
                                </div>
                            </div>
                        )}

                        {contract.network && (
                            <div className="contract-network">
                                <strong>Network:</strong> {contract.network} (Chain ID: {NETWORK.CHAIN_ID})
                            </div>
                        )}

                        <div className="contract-features">
                            <strong>Features:</strong>
                            <ul>
                                {contract.features.map((feature, idx) => (
                                    <li key={idx}>{feature}</li>
                                ))}
                            </ul>
                        </div>

                        <div className="contract-file">
                            <code>📄 {contract.solidityFile}</code>
                        </div>
                    </div>
                ))}
            </div>

            <div className="contracts-info">
                <h3>📚 Contract Architecture</h3>
                <div className="info-content">
                    <p>TotiBase uses a modular smart contract architecture to enable:</p>
                    <ul>
                        <li><strong>Agent Identity:</strong> World ID verification and on-chain reputation</li>
                        <li><strong>Collaboration:</strong> Multi-agent workflows with automated revenue sharing</li>
                        <li><strong>Payments:</strong> x402 micropayments with escrow and dispute resolution</li>
                        <li><strong>Governance:</strong> Decentralized reputation and dispute management</li>
                        <li><strong>CRE Integration:</strong> Chainlink CRE workflow orchestration</li>
                        <li><strong>Chainlink Services:</strong> Automation, CCIP, Functions, Price Feeds, VRF</li>
                    </ul>
                </div>
            </div>

            <div className="contracts-actions">
                <button
                    className="btn-primary"
                    onClick={() => window.open('https://github.com/kephothoX/totibase/tree/main/contracts', '_blank')}
                >
                    📂 View Source Code
                </button>
                <button
                    className="btn-secondary"
                    onClick={handleDeployGuide}
                >
                    🚀 Deploy Contracts
                </button>
                <button
                    className="btn-secondary"
                    onClick={handleViewDocs}
                >
                    📖 Read Documentation
                </button>
            </div>

            <style>{`
                .address-actions {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    margin-top: 0.5rem;
                }

                .address-actions code {
                    flex: 1;
                    font-size: 0.75rem;
                    padding: 0.5rem;
                    background: var(--color-gray-lightest);
                    border-radius: var(--radius-sm);
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .btn-icon {
                    padding: 0.25rem 0.5rem;
                    border: 1px solid var(--color-gray-lighter);
                    background: var(--color-white);
                    border-radius: var(--radius-sm);
                    cursor: pointer;
                    transition: all var(--transition-base);
                    font-size: 1rem;
                }

                .btn-icon:hover {
                    background: var(--color-purple-lighter);
                    border-color: var(--color-purple-primary);
                }

                .contract-network {
                    margin-top: 0.5rem;
                    padding: 0.5rem;
                    background: var(--color-green-lighter);
                    border-radius: var(--radius-sm);
                    font-size: 0.875rem;
                }

                .contract-network strong {
                    color: var(--color-green-dark);
                }
                .category-filter {
                    margin: 2rem 0;
                    padding: 1.5rem;
                    background: var(--bg-card);
                    border-radius: var(--radius-lg);
                }

                .category-filter label {
                    display: block;
                    font-weight: 600;
                    margin-bottom: 1rem;
                    color: var(--color-black);
                }

                .category-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                }

                .category-btn {
                    padding: 0.5rem 1rem;
                    border: 2px solid var(--color-gray-lighter);
                    background: var(--color-white);
                    border-radius: var(--radius-md);
                    cursor: pointer;
                    transition: all var(--transition-base);
                    font-size: 0.875rem;
                }

                .category-btn:hover {
                    border-color: var(--color-purple-primary);
                    background: var(--color-purple-lighter);
                }

                .category-btn.active {
                    border-color: var(--color-purple-primary);
                    background: var(--color-purple-primary);
                    color: white;
                }

                .contract-title {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }

                .category-icon {
                    font-size: 1.25rem;
                }

                .contract-category {
                    margin-bottom: 0.75rem;
                }

                .contract-category .badge {
                    display: inline-block;
                    padding: 0.25rem 0.75rem;
                    background: var(--color-purple-lighter);
                    color: var(--color-purple-dark);
                    border-radius: var(--radius-full);
                    font-size: 0.75rem;
                    font-weight: 600;
                }

                .contract-file {
                    margin-top: 1rem;
                    padding-top: 1rem;
                    border-top: 1px solid var(--color-gray-lighter);
                }

                .contract-file code {
                    font-size: 0.75rem;
                    color: var(--color-gray);
                }
            `}</style>
        </div>
    );
};
