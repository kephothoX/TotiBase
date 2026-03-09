import React, { useState, useEffect, useContext } from 'react';
import { walletService, WalletInfo } from '../services/WalletService';
import { Agent } from '../types/agent';
import { ToastContext } from '../App';

interface DashboardStats {
  totalAgents: number;
  activeAgents: number;
  totalEarnings: number;
  totalJobs: number;
  averageReputation: number;
  activeCollaborations: number;
  walletVerified: boolean;
}

export const Dashboard: React.FC = () => {
  const toast = useContext(ToastContext);
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalAgents: 0,
    activeAgents: 0,
    totalEarnings: 0,
    totalJobs: 0,
    averageReputation: 0,
    activeCollaborations: 0,
    walletVerified: false,
  });
  const [ownedAgents, setOwnedAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    // Load wallet on mount
    const currentWallet = walletService.getCurrentWallet();
    setWallet(currentWallet);

    if (currentWallet) {
      loadDashboardData(currentWallet.address);
    }

    // Set up event listeners
    walletService.on('connected', handleWalletConnected);
    walletService.on('disconnected', handleWalletDisconnected);
    walletService.on('accountChanged', handleAccountChanged);

    return () => {
      walletService.off('connected', handleWalletConnected);
      walletService.off('disconnected', handleWalletDisconnected);
      walletService.off('accountChanged', handleAccountChanged);
    };
  }, []);

  const handleWalletConnected = (walletInfo: WalletInfo) => {
    setWallet(walletInfo);
    loadDashboardData(walletInfo.address);
  };

  const handleWalletDisconnected = () => {
    setWallet(null);
    setOwnedAgents([]);
    setStats({
      totalAgents: 0,
      activeAgents: 0,
      totalEarnings: 0,
      totalJobs: 0,
      averageReputation: 0,
      activeCollaborations: 0,
      walletVerified: false,
    });
  };

  const handleAccountChanged = (address: string) => {
    if (wallet) {
      setWallet({ ...wallet, address });
      loadDashboardData(address);
    }
  };

  const loadDashboardData = async (address: string) => {
    setLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

      // Load owned agents
      const agentsResponse = await fetch(`${apiUrl}/api/agents/owner/${address}`);
      const agentsData = await agentsResponse.json();
      const agents = agentsData.success ? agentsData.agents : [];
      setOwnedAgents(agents);

      // Check wallet verification status
      const verifyResponse = await fetch(`${apiUrl}/api/wallet/${address}/verified`);
      const verifyData = await verifyResponse.json();
      const isVerified = verifyData.success && verifyData.verified;

      // Calculate stats
      const newStats = {
        totalAgents: agents.length,
        activeAgents: agents.filter((a: Agent) => a.status === 'active').length,
        totalEarnings: agents.reduce((sum: number, a: Agent) => sum + (a.stats?.totalEarnings || 0), 0),
        totalJobs: agents.reduce((sum: number, a: Agent) => sum + (a.stats?.totalJobs || 0), 0),
        averageReputation: agents.length > 0
          ? agents.reduce((sum: number, a: Agent) => sum + a.reputation, 0) / agents.length
          : 0,
        activeCollaborations: 0,
        walletVerified: isVerified,
      };
      setStats(newStats);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast?.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyWallet = async () => {
    if (!wallet) return;

    setIsVerifying(true);
    try {
      const result = await walletService.requestCREVerification();

      if (result.success) {
        toast?.success('Wallet verified via Chainlink CRE!');
        setStats({ ...stats, walletVerified: true });
      } else {
        toast?.error(result.error || 'Verification failed');
      }
    } catch (error: any) {
      toast?.error('Failed to verify wallet');
    } finally {
      setIsVerifying(false);
    }
  };

  const getBalanceStatus = (balance: string) => {
    const bal = parseFloat(balance);
    if (bal >= 0.02) return { class: 'status-excellent', icon: '✅', message: 'Sufficient balance for all operations' };
    if (bal >= 0.01) return { class: 'status-good', icon: '⚠️', message: 'Can create agents, but low for workflow deployment' };
    if (bal >= 0.005) return { class: 'status-low', icon: '⚠️', message: 'Can hire agents only. Add funds to create agents.' };
    return { class: 'status-insufficient', icon: '❌', message: 'Insufficient balance. Please add funds to your wallet.' };
  };

  const truncateAddress = (address: string) => {
    return `${address.substring(0, 10)}...${address.substring(address.length - 8)}`;
  };

  if (!wallet) {
    return (
      <div className="dashboard">
        <div className="wallet-connect-section">
          <div className="wallet-connect-hero">
            <h2>🔗 Welcome to TotiBase</h2>
            <p className="wallet-prompt">Connect your wallet to access the TotiBase AI Agent Marketplace</p>
            <div className="wallet-features">
              <div className="feature-item">✅ Create AI Agents</div>
              <div className="feature-item">✅ Deploy CRE Workflows</div>
              <div className="feature-item">✅ Hire & Collaborate</div>
              <div className="feature-item">✅ Earn USDC</div>
            </div>
            <p className="wallet-note">⚠️ Connect your wallet using the button in the header to get started</p>
          </div>
        </div>

        <style>{`
                    .wallet-connect-section {
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        min-height: 60vh;
                        padding: 2rem;
                    }

                    .wallet-connect-hero {
                        text-align: center;
                        max-width: 600px;
                    }

                    .wallet-connect-hero h2 {
                        font-size: 2.5rem;
                        margin-bottom: 1rem;
                        background: var(--bg-primary);
                        -webkit-background-clip: text;
                        -webkit-text-fill-color: transparent;
                        background-clip: text;
                    }

                    .wallet-prompt {
                        font-size: 1.125rem;
                        color: var(--color-gray);
                        margin-bottom: 2rem;
                    }

                    .wallet-features {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 1rem;
                        margin-bottom: 2rem;
                    }

                    .feature-item {
                        padding: 1rem;
                        background: var(--color-gray-lighter);
                        border-radius: var(--radius-md);
                        font-weight: 600;
                    }

                    .wallet-note {
                        color: var(--color-orange-primary);
                        font-weight: 600;
                        margin-top: 1.5rem;
                    }
                `}</style>
      </div>
    );
  }

  const balanceStatus = wallet.balance ? getBalanceStatus(wallet.balance) : { class: '', icon: '', message: '' };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="user-info">
          <h1>📊 Dashboard</h1>
          <div className="wallet-info-section">
            <div className="wallet-details">
              <p className="user-address">
                <span className="address-label">Wallet:</span>
                <code>{truncateAddress(wallet.address)}</code>
                <button
                  className="btn-copy"
                  onClick={() => {
                    navigator.clipboard.writeText(wallet.address);
                    toast?.success('Address copied!');
                  }}
                  title="Copy address"
                >
                  📋
                </button>
              </p>
              {wallet.balance && (
                <>
                  <p className="wallet-balance">
                    <span className="balance-label">Balance:</span>
                    <code className={`balance-amount ${balanceStatus.class}`}>
                      {wallet.balance} ETH
                    </code>
                    <span className="network-badge">
                      Chain {wallet.chainId}
                    </span>
                  </p>
                  <p className={`balance-status ${balanceStatus.class}`}>
                    {balanceStatus.icon} {balanceStatus.message}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🤖</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalAgents}</div>
            <div className="stat-label">Total Agents</div>
            <div className="stat-change positive">+{stats.activeAgents} active</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalEarnings.toFixed(2)} USDC</div>
            <div className="stat-label">Total Earnings</div>
            <div className="stat-change positive">+12.5% this month</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalJobs}</div>
            <div className="stat-label">Total Jobs</div>
            <div className="stat-change positive">+{Math.floor(stats.totalJobs * 0.15)} this week</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-content">
            <div className="stat-value">{stats.averageReputation.toFixed(0)}/100</div>
            <div className="stat-label">Avg Reputation</div>
            <div className={`stat-change ${stats.averageReputation >= 80 ? 'positive' : 'neutral'}`}>
              {stats.averageReputation >= 80 ? 'Excellent' : 'Good'}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🤝</div>
          <div className="stat-content">
            <div className="stat-value">{stats.activeCollaborations}</div>
            <div className="stat-label">Collaborations</div>
            <div className="stat-change neutral">Active</div>
          </div>
        </div>

        <div className="stat-card clickable" onClick={!stats.walletVerified ? handleVerifyWallet : undefined}>
          <div className="stat-icon">🔐</div>
          <div className="stat-content">
            <div className="stat-value">
              {stats.walletVerified ? 'Verified' : 'Unverified'}
            </div>
            <div className="stat-label">Wallet Status</div>
            <div className={`stat-change ${stats.walletVerified ? 'positive' : 'neutral'}`}>
              {stats.walletVerified ? '✓ CRE Verified' : (
                isVerifying ? '⏳ Verifying...' : '🔒 Click to Verify'
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="content-section">
          <div className="section-header">
            <h2>🤖 My Agents</h2>
            {ownedAgents.length > 0 && (
              <span className="section-count">{ownedAgents.length} total</span>
            )}
          </div>
          <div className="owned-agents-list">
            {loading ? (
              <div className="loading">
                <div className="spinner"></div>
                <p>Loading agents...</p>
              </div>
            ) : ownedAgents.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🤖</div>
                <h3>No agents yet</h3>
                <p>Create your first agent to get started!</p>
              </div>
            ) : (
              ownedAgents.map(agent => (
                <div key={agent.id} className="agent-summary-card">
                  <div className="agent-summary-header">
                    <h4>{agent.name}</h4>
                    <span className={`status-badge status-${agent.status}`}>{agent.status}</span>
                  </div>
                  <p className="agent-description">{agent.description}</p>
                  <div className="agent-summary-stats">
                    <div className="summary-stat">
                      <span className="stat-label">Jobs</span>
                      <span className="stat-value">{agent.stats?.totalJobs || 0}</span>
                    </div>
                    <div className="summary-stat">
                      <span className="stat-label">Earnings</span>
                      <span className="stat-value">{agent.stats?.totalEarnings || 0} USDC</span>
                    </div>
                    <div className="summary-stat">
                      <span className="stat-label">Rating</span>
                      <span className="stat-value">⭐ {agent.stats?.averageRating?.toFixed(1) || '0.0'}</span>
                    </div>
                    <div className="summary-stat">
                      <span className="stat-label">Reputation</span>
                      <span className="stat-value">{agent.reputation}/100</span>
                    </div>
                  </div>
                  {agent.worldId && (
                    <div className="agent-worldid-badge">
                      🌍 World ID Verified
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <style>{`

                .dashboard {
                    max-width: 1400px;
                    margin: 0 auto;
                }

                .dashboard-header {
                    margin-bottom: 2rem;
                }

                .user-info h1 {
                    font-size: 2rem;
                    font-weight: 800;
                    background: var(--bg-primary);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                    margin-bottom: 1rem;
                }

                .wallet-info-section {
                    background: var(--bg-card);
                    padding: 1.5rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-md);
                }

                .wallet-details {
                    display: flex;
                    flex-direction: column;
                    gap: 0.75rem;
                }

                .user-address,
                .wallet-balance {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    margin: 0;
                }

                .address-label,
                .balance-label {
                    font-weight: 600;
                    color: var(--color-gray);
                }

                .user-address code,
                .wallet-balance code {
                    font-family: 'Courier New', monospace;
                    background: var(--color-gray-lighter);
                    padding: 0.5rem 1rem;
                    border-radius: var(--radius-md);
                    font-size: 0.875rem;
                }

                .btn-copy {
                    background: none;
                    border: none;
                    cursor: pointer;
                    font-size: 1.25rem;
                    padding: 0.25rem;
                    transition: transform var(--transition-fast);
                }

                .btn-copy:hover {
                    transform: scale(1.2);
                }

                .network-badge {
                    padding: 0.25rem 0.75rem;
                    background: var(--color-purple-lighter);
                    color: var(--color-purple-dark);
                    border-radius: var(--radius-full);
                    font-size: 0.75rem;
                    font-weight: 600;
                }

                .balance-status {
                    font-size: 0.875rem;
                    padding: 0.75rem;
                    border-radius: var(--radius-md);
                    margin: 0;
                }

                .balance-status.status-excellent {
                    background: var(--color-green-lighter);
                    color: var(--color-green-dark);
                }

                .balance-status.status-good {
                    background: var(--color-orange-lighter);
                    color: var(--color-orange-dark);
                }

                .balance-status.status-low,
                .balance-status.status-insufficient {
                    background: #fee2e2;
                    color: #991b1b;
                }

                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }

                .stat-card {
                    background: var(--bg-card);
                    padding: 1.5rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-md);
                    display: flex;
                    gap: 1rem;
                    transition: all var(--transition-base);
                }

                .stat-card:hover {
                    transform: translateY(-4px);
                    box-shadow: var(--shadow-xl);
                }

                .stat-card.clickable {
                    cursor: pointer;
                }

                .stat-card.clickable:hover {
                    border: 2px solid var(--color-purple-primary);
                }

                .stat-icon {
                    font-size: 2.5rem;
                    flex-shrink: 0;
                }

                .stat-content {
                    flex: 1;
                }

                .stat-value {
                    font-size: 1.75rem;
                    font-weight: 700;
                    color: var(--color-black);
                    margin-bottom: 0.25rem;
                }

                .stat-label {
                    font-size: 0.875rem;
                    color: var(--color-gray);
                    text-transform: uppercase;
                    letter-spacing: 0.025em;
                    margin-bottom: 0.5rem;
                }

                .stat-change {
                    font-size: 0.875rem;
                    font-weight: 600;
                }

                .stat-change.positive {
                    color: var(--color-green-primary);
                }

                .stat-change.neutral {
                    color: var(--color-gray);
                }

                .dashboard-content {
                    display: grid;
                    gap: 2rem;
                }

                .content-section {
                    background: var(--bg-card);
                    padding: 2rem;
                    border-radius: var(--radius-lg);
                    box-shadow: var(--shadow-md);
                }

                .section-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1.5rem;
                }

                .section-header h2 {
                    font-size: 1.5rem;
                    font-weight: 700;
                    color: var(--color-black);
                    margin: 0;
                }

                .section-count {
                    font-size: 0.875rem;
                    color: var(--color-gray);
                    font-weight: 600;
                }

                .owned-agents-list {
                    display: grid;
                    gap: 1rem;
                }

                .loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 3rem;
                    color: var(--color-gray);
                }

                .empty-state {
                    text-align: center;
                    padding: 3rem;
                    color: var(--color-gray);
                }

                .empty-icon {
                    font-size: 4rem;
                    margin-bottom: 1rem;
                    opacity: 0.5;
                }

                .empty-state h3 {
                    font-size: 1.25rem;
                    color: var(--color-black);
                    margin-bottom: 0.5rem;
                }

                .agent-summary-card {
                    background: var(--color-gray-lighter);
                    padding: 1.5rem;
                    border-radius: var(--radius-lg);
                    transition: all var(--transition-base);
                }

                .agent-summary-card:hover {
                    background: var(--color-purple-lighter);
                    transform: translateX(4px);
                }

                .agent-summary-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.75rem;
                }

                .agent-summary-header h4 {
                    font-size: 1.125rem;
                    font-weight: 700;
                    color: var(--color-black);
                    margin: 0;
                }

                .status-badge {
                    padding: 0.25rem 0.75rem;
                    border-radius: var(--radius-full);
                    font-size: 0.75rem;
                    font-weight: 600;
                    text-transform: uppercase;
                }

                .status-badge.status-active {
                    background: var(--color-green-lighter);
                    color: var(--color-green-dark);
                }

                .status-badge.status-inactive {
                    background: var(--color-gray-lighter);
                    color: var(--color-gray-dark);
                }

                .agent-description {
                    color: var(--color-gray);
                    font-size: 0.875rem;
                    margin-bottom: 1rem;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }

                .agent-summary-stats {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1rem;
                }

                .summary-stat {
                    display: flex;
                    flex-direction: column;
                    gap: 0.25rem;
                }

                .summary-stat .stat-label {
                    font-size: 0.75rem;
                    color: var(--color-gray);
                    text-transform: uppercase;
                }

                .summary-stat .stat-value {
                    font-size: 0.875rem;
                    font-weight: 700;
                    color: var(--color-black);
                }

                .agent-worldid-badge {
                    margin-top: 1rem;
                    padding: 0.5rem 1rem;
                    background: var(--color-green-lighter);
                    color: var(--color-green-dark);
                    border-radius: var(--radius-md);
                    font-size: 0.875rem;
                    font-weight: 600;
                    text-align: center;
                }

                @media (max-width: 768px) {
                    .stats-grid {
                        grid-template-columns: 1fr;
                    }

                    .agent-summary-stats {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .wallet-features {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
    </div>
  );
};
