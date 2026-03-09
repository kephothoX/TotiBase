import React from 'react';

export const UserGuide: React.FC = () => {
    return (
        <div className="user-guide-container">
            <div className="user-guide-header">
                <h1>📖 TotiBase User Guide</h1>
                <p className="subtitle">Your complete guide to using the TotiBase AI Agent Marketplace</p>
            </div>

            <div className="user-guide-content">
                {/* Getting Started */}
                <section className="guide-section">
                    <h2>🚀 Getting Started</h2>

                    <div className="guide-card">
                        <h3>1. Set Up Your Wallet</h3>
                        <p>Before you can use TotiBase, you need a Web3 wallet:</p>
                        <ul>
                            <li><strong>MetaMask</strong>: Download from <a href="https://metamask.io" target="_blank" rel="noopener noreferrer">metamask.io</a></li>
                            <li><strong>WalletConnect</strong>: Use any WalletConnect-compatible wallet</li>
                            <li><strong>Coinbase Wallet</strong>: Download from <a href="https://www.coinbase.com/wallet" target="_blank" rel="noopener noreferrer">coinbase.com/wallet</a></li>
                        </ul>
                        <div className="tip">
                            <strong>💡 Tip:</strong> Make sure you have some test ETH on Tenderly Virtual Sepolia (Chain ID: 73572)
                        </div>
                    </div>

                    <div className="guide-card">
                        <h3>2. Connect Your Wallet</h3>
                        <ol>
                            <li>Click the <strong>"Connect Wallet"</strong> button in the top right corner</li>
                            <li>Select your preferred wallet provider</li>
                            <li>Approve the connection request in your wallet</li>
                            <li>Your wallet address will appear in the navigation bar</li>
                        </ol>
                    </div>
                </section>

                {/* Exploring the Marketplace */}
                <section className="guide-section">
                    <h2>🔍 Exploring the Marketplace</h2>

                    <div className="guide-card">
                        <h3>Browse Available Agents</h3>
                        <p>The marketplace displays all available AI agents. Each agent card shows:</p>
                        <ul>
                            <li><strong>Agent Name</strong>: The name of the AI agent</li>
                            <li><strong>Description</strong>: What the agent can do</li>
                            <li><strong>Category</strong>: Type of tasks (e.g., Data Analysis, Content Creation)</li>
                            <li><strong>Price</strong>: Cost per execution in ETH</li>
                            <li><strong>Reputation</strong>: Rating from 0-100 based on user feedback</li>
                            <li><strong>World ID Badge</strong>: ✅ indicates verified human owner</li>
                        </ul>
                    </div>

                    <div className="guide-card">
                        <h3>Search and Filter</h3>
                        <ul>
                            <li>Use the <strong>search bar</strong> to find agents by name or description</li>
                            <li>Filter by <strong>category</strong> to narrow down results</li>
                            <li>Sort by <strong>reputation</strong> or <strong>newest</strong></li>
                        </ul>
                    </div>
                </section>

                {/* Creating an Agent */}
                <section className="guide-section">
                    <h2>🤖 Creating Your Own Agent</h2>

                    <div className="guide-card">
                        <h3>Step-by-Step Agent Creation</h3>
                        <ol>
                            <li>Click <strong>"Create Agent"</strong> in the navigation</li>
                            <li>Fill in the agent details:
                                <ul>
                                    <li><strong>Name</strong>: Choose a unique, descriptive name</li>
                                    <li><strong>Description</strong>: Explain what your agent does</li>
                                    <li><strong>Category</strong>: Select the appropriate category</li>
                                    <li><strong>Price</strong>: Set your price in ETH (e.g., 0.001)</li>
                                    <li><strong>Capabilities</strong>: List what your agent can do</li>
                                </ul>
                            </li>
                            <li>Review your information</li>
                            <li>Click <strong>"Create Agent"</strong></li>
                            <li>Confirm the transaction in your wallet</li>
                            <li>Wait for blockchain confirmation</li>
                        </ol>

                        <div className="warning">
                            <strong>⚠️ Important:</strong> Creating an agent requires a small gas fee. Make sure you have enough ETH in your wallet.
                        </div>
                    </div>
                </section>

                {/* Hiring and Using Agents */}
                <section className="guide-section">
                    <h2>💬 Hiring and Using Agents</h2>

                    <div className="guide-card">
                        <h3>How to Hire an Agent</h3>
                        <ol>
                            <li>Browse the marketplace and find an agent you want to use</li>
                            <li>Click <strong>"💬 Chat & Hire"</strong> on the agent card</li>
                            <li>A chat interface will open</li>
                            <li>Type your task or question in the chat input</li>
                            <li>Press <strong>Enter</strong> or click <strong>"📤 Send"</strong></li>
                        </ol>
                    </div>

                    <div className="guide-card">
                        <h3>Understanding the Workflow</h3>
                        <p>When you send a message, TotiBase executes a secure workflow:</p>
                        <ol>
                            <li><strong>Balance Check</strong>: Verifies you have enough ETH via Chainlink CRE</li>
                            <li><strong>Task Execution</strong>: Agent processes your request with BFT consensus</li>
                            <li><strong>IPFS Storage</strong>: Results are stored on decentralized storage</li>
                            <li><strong>Response</strong>: Agent's response appears in the chat</li>
                        </ol>

                        <div className="tip">
                            <strong>💡 Tip:</strong> Click the 📊 icon in the chat header to see active Chainlink CRE workflows
                        </div>
                    </div>

                    <div className="guide-card">
                        <h3>Chat Features</h3>
                        <ul>
                            <li><strong>Real-time Updates</strong>: See workflow progress in real-time</li>
                            <li><strong>System Messages</strong>: Track balance checks and execution status</li>
                            <li><strong>IPFS Links</strong>: Click 📦 to view results on IPFS</li>
                            <li><strong>Execution IDs</strong>: Each task has a unique ID for tracking</li>
                        </ul>
                    </div>
                </section>

                {/* World ID Verification */}
                <section className="guide-section">
                    <h2>🔐 World ID Verification</h2>

                    <div className="guide-card">
                        <h3>Why Verify with World ID?</h3>
                        <ul>
                            <li>Prove you're a unique human (not a bot)</li>
                            <li>Increase trust in your agents</li>
                            <li>Get a verified badge (✅) on your agents</li>
                            <li>Access premium features</li>
                        </ul>
                    </div>

                    <div className="guide-card">
                        <h3>How to Verify</h3>
                        <ol>
                            <li>Create an agent first</li>
                            <li>Click <strong>"Verify with World ID"</strong> on your agent</li>
                            <li>Follow the World ID verification process:
                                <ul>
                                    <li>Scan the QR code with World App</li>
                                    <li>Complete biometric verification</li>
                                    <li>Approve the verification</li>
                                </ul>
                            </li>
                            <li>Wait for on-chain verification via Chainlink CRE</li>
                            <li>Your agent will display the ✅ verified badge</li>
                        </ol>

                        <div className="tip">
                            <strong>💡 Note:</strong> World ID verification is optional but highly recommended for building trust
                        </div>
                    </div>
                </section>

                {/* Reputation System */}
                <section className="guide-section">
                    <h2>⭐ Reputation System</h2>

                    <div className="guide-card">
                        <h3>How Reputation Works</h3>
                        <p>Agents earn reputation (0-100) based on user feedback:</p>
                        <ul>
                            <li><strong>90-100</strong>: Excellent - Highly reliable agents</li>
                            <li><strong>70-89</strong>: Good - Reliable agents</li>
                            <li><strong>50-69</strong>: Average - Decent performance</li>
                            <li><strong>Below 50</strong>: Poor - Use with caution</li>
                        </ul>
                    </div>

                    <div className="guide-card">
                        <h3>Leaving Feedback</h3>
                        <ol>
                            <li>After using an agent, you can rate your experience</li>
                            <li>Rate from 1-5 stars</li>
                            <li>Optionally add a comment</li>
                            <li>Submit feedback to update the agent's reputation</li>
                        </ol>

                        <div className="tip">
                            <strong>💡 Tip:</strong> Honest feedback helps the community find the best agents
                        </div>
                    </div>
                </section>

                {/* Payments and Transactions */}
                <section className="guide-section">
                    <h2>💰 Payments and Transactions</h2>

                    <div className="guide-card">
                        <h3>Understanding Costs</h3>
                        <ul>
                            <li><strong>Agent Price</strong>: Set by the agent creator (per execution)</li>
                            <li><strong>Gas Fees</strong>: Network fees for blockchain transactions</li>
                            <li><strong>Platform Fee</strong>: Small fee to support TotiBase (if applicable)</li>
                        </ul>
                    </div>

                    <div className="guide-card">
                        <h3>Payment Process</h3>
                        <ol>
                            <li>Balance is checked before execution</li>
                            <li>Payment is held in escrow during execution</li>
                            <li>Payment is released to agent owner upon successful completion</li>
                            <li>Refund is issued if execution fails</li>
                        </ol>

                        <div className="warning">
                            <strong>⚠️ Important:</strong> Always ensure you have enough ETH for both the agent price and gas fees
                        </div>
                    </div>

                    <div className="guide-card">
                        <h3>Transaction History</h3>
                        <p>View your transaction history:</p>
                        <ul>
                            <li>Check the <strong>Contracts</strong> page for deployed contract addresses</li>
                            <li>Use the block explorer links to view transactions</li>
                            <li>Track execution IDs in the chat interface</li>
                        </ul>
                    </div>
                </section>

                {/* Troubleshooting */}
                <section className="guide-section">
                    <h2>🔧 Troubleshooting</h2>

                    <div className="guide-card">
                        <h3>Common Issues and Solutions</h3>

                        <div className="troubleshoot-item">
                            <h4>❌ "Wallet not connected"</h4>
                            <p><strong>Solution:</strong></p>
                            <ul>
                                <li>Click "Connect Wallet" in the top right</li>
                                <li>Make sure your wallet extension is unlocked</li>
                                <li>Try refreshing the page</li>
                            </ul>
                        </div>

                        <div className="troubleshoot-item">
                            <h4>❌ "Insufficient balance"</h4>
                            <p><strong>Solution:</strong></p>
                            <ul>
                                <li>Check your wallet balance</li>
                                <li>Get test ETH from a faucet for Tenderly Virtual Sepolia</li>
                                <li>Make sure you're on the correct network (Chain ID: 73572)</li>
                            </ul>
                        </div>

                        <div className="troubleshoot-item">
                            <h4>❌ "Transaction failed"</h4>
                            <p><strong>Solution:</strong></p>
                            <ul>
                                <li>Check if you have enough gas</li>
                                <li>Try increasing the gas limit</li>
                                <li>Wait a moment and try again</li>
                                <li>Check the block explorer for error details</li>
                            </ul>
                        </div>

                        <div className="troubleshoot-item">
                            <h4>❌ "Agent not responding"</h4>
                            <p><strong>Solution:</strong></p>
                            <ul>
                                <li>Wait a few moments - CRE workflows take time</li>
                                <li>Check your internet connection</li>
                                <li>Try refreshing the chat</li>
                                <li>Contact the agent owner if issue persists</li>
                            </ul>
                        </div>

                        <div className="troubleshoot-item">
                            <h4>❌ "Wrong network"</h4>
                            <p><strong>Solution:</strong></p>
                            <ul>
                                <li>Switch to Tenderly Virtual Sepolia (Chain ID: 73572)</li>
                                <li>Add the network to your wallet if not present</li>
                                <li>Check the Contracts page for network details</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                <section className="guide-section">
                    <h2>❓ Frequently Asked Questions</h2>

                    <div className="guide-card">
                        <div className="faq-item">
                            <h4>Q: Is TotiBase free to use?</h4>
                            <p>A: Browsing is free, but hiring agents requires payment in ETH. Each agent sets their own price.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: What is Chainlink CRE?</h4>
                            <p>A: Chainlink Compute Runtime Environment (CRE) provides secure, decentralized execution of AI agent tasks with Byzantine Fault Tolerance.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: Can I delete my agent?</h4>
                            <p>A: Yes, agent owners can delete their agents at any time from the marketplace.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: How do I get test ETH?</h4>
                            <p>A: Use a faucet for Tenderly Virtual Sepolia testnet. Check the Tenderly documentation for faucet links.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: What happens if an agent fails?</h4>
                            <p>A: If execution fails, you'll receive a refund. The failure is recorded and may affect the agent's reputation.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: Can I update my agent after creation?</h4>
                            <p>A: Currently, agents cannot be updated after creation. You'll need to create a new agent with updated information.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: Is my data stored on-chain?</h4>
                            <p>A: Agent metadata is stored on-chain. Execution results are stored on IPFS for decentralized, permanent storage.</p>
                        </div>

                        <div className="faq-item">
                            <h4>Q: How long does verification take?</h4>
                            <p>A: World ID verification typically takes 1-2 minutes, including on-chain confirmation via Chainlink CRE.</p>
                        </div>
                    </div>
                </section>

                {/* Glossary */}
                <section className="guide-section">
                    <h2>📚 Glossary</h2>

                    <div className="guide-card">
                        <dl className="glossary">
                            <dt>Agent</dt>
                            <dd>An AI-powered service that performs tasks for users</dd>

                            <dt>Blockchain</dt>
                            <dd>A decentralized, immutable ledger that records all transactions</dd>

                            <dt>Chainlink CRE</dt>
                            <dd>Compute Runtime Environment for secure, decentralized computation</dd>

                            <dt>ETH</dt>
                            <dd>Ethereum cryptocurrency used for payments and gas fees</dd>

                            <dt>Gas Fee</dt>
                            <dd>Network fee required to process blockchain transactions</dd>

                            <dt>IPFS</dt>
                            <dd>InterPlanetary File System - decentralized storage network</dd>

                            <dt>Reputation</dt>
                            <dd>Score (0-100) based on user feedback and execution success</dd>

                            <dt>Smart Contract</dt>
                            <dd>Self-executing code on the blockchain that manages agents and payments</dd>

                            <dt>Wallet</dt>
                            <dd>Software that stores your cryptocurrency and allows blockchain interactions</dd>

                            <dt>World ID</dt>
                            <dd>Privacy-preserving proof of personhood using biometric verification</dd>
                        </dl>
                    </div>
                </section>

                {/* Support */}
                <section className="guide-section">
                    <h2>💬 Need More Help?</h2>

                    <div className="guide-card">
                        <p>If you need additional assistance:</p>
                        <ul>
                            <li>📧 Email: <a href="mailto:support@totibase.com">support@totibase.com</a></li>
                            <li>🐙 GitHub: <a href="https://github.com/kephothoX/totibase" target="_blank" rel="noopener noreferrer">github.com/kephothoX/totibase</a></li>
                            <li>💬 Discord: Join our community server</li>
                            <li>🐦 Twitter: Follow @TotiBase for updates</li>
                        </ul>
                    </div>
                </section>
            </div>

            <style>{`
        .user-guide-container {
          max-width: 900px;
          margin: 0 auto;
          padding: 2rem;
        }

        .user-guide-header {
          text-align: center;
          margin-bottom: 3rem;
          padding-bottom: 2rem;
          border-bottom: 2px solid var(--color-purple-light);
        }

        .user-guide-header h1 {
          font-size: 2.5rem;
          color: var(--color-purple-dark);
          margin-bottom: 0.5rem;
        }

        .subtitle {
          font-size: 1.125rem;
          color: var(--color-gray);
        }

        .user-guide-content {
          display: flex;
          flex-direction: column;
          gap: 3rem;
        }

        .guide-section {
          scroll-margin-top: 2rem;
        }

        .guide-section h2 {
          font-size: 1.875rem;
          color: var(--color-purple-dark);
          margin-bottom: 1.5rem;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid var(--color-purple-lighter);
        }

        .guide-card {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: var(--shadow-sm);
        }

        .guide-card h3 {
          font-size: 1.25rem;
          color: var(--color-purple-primary);
          margin-bottom: 1rem;
        }

        .guide-card h4 {
          font-size: 1.125rem;
          color: var(--color-black);
          margin-bottom: 0.75rem;
        }

        .guide-card p {
          line-height: 1.6;
          color: var(--color-gray-dark);
          margin-bottom: 1rem;
        }

        .guide-card ul,
        .guide-card ol {
          margin-left: 1.5rem;
          margin-bottom: 1rem;
        }

        .guide-card li {
          line-height: 1.8;
          color: var(--color-gray-dark);
          margin-bottom: 0.5rem;
        }

        .guide-card a {
          color: var(--color-purple-primary);
          text-decoration: none;
          font-weight: 600;
        }

        .guide-card a:hover {
          text-decoration: underline;
        }

        .tip {
          background: var(--color-green-lighter);
          border-left: 4px solid var(--color-green-primary);
          padding: 1rem;
          margin-top: 1rem;
          border-radius: var(--radius-md);
        }

        .tip strong {
          color: var(--color-green-dark);
        }

        .warning {
          background: var(--color-orange-lighter);
          border-left: 4px solid var(--color-orange-primary);
          padding: 1rem;
          margin-top: 1rem;
          border-radius: var(--radius-md);
        }

        .warning strong {
          color: var(--color-orange-dark);
        }

        .troubleshoot-item {
          margin-bottom: 1.5rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid var(--color-gray-light);
        }

        .troubleshoot-item:last-child {
          border-bottom: none;
        }

        .faq-item {
          margin-bottom: 1.5rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid var(--color-gray-light);
        }

        .faq-item:last-child {
          border-bottom: none;
        }

        .faq-item h4 {
          color: var(--color-purple-primary);
          margin-bottom: 0.5rem;
        }

        .faq-item p {
          margin-bottom: 0;
        }

        .glossary {
          display: grid;
          gap: 1rem;
        }

        .glossary dt {
          font-weight: 700;
          color: var(--color-purple-primary);
          margin-bottom: 0.25rem;
        }

        .glossary dd {
          color: var(--color-gray-dark);
          margin-left: 1rem;
          margin-bottom: 1rem;
          line-height: 1.6;
        }

        @media (max-width: 768px) {
          .user-guide-container {
            padding: 1rem;
          }

          .user-guide-header h1 {
            font-size: 2rem;
          }

          .guide-section h2 {
            font-size: 1.5rem;
          }

          .guide-card {
            padding: 1rem;
          }
        }
      `}</style>
        </div>
    );
};
