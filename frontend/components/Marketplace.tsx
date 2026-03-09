import React, { useState, useEffect, useContext } from 'react';
import { Agent } from '../types/agent';
import { agentMarketplaceService } from '../services/AgentMarketplaceService';
import { MarketplaceFilters, SearchResult } from '../types/marketplace';
import { ToastContext } from '../App';
import { worldIDVerificationService } from '../services/WorldIDVerificationService';
import { AgentChat } from './AgentChat';

export const Marketplace: React.FC = () => {
  const toast = useContext(ToastContext);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'reputation' | 'price' | 'created'>('reputation');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [showHireModal, setShowHireModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);
  const [taskDescription, setTaskDescription] = useState('');
  const [budget, setBudget] = useState(0);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [completedExecutionId, setCompletedExecutionId] = useState<string | null>(null);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const pageSize = 12;

  useEffect(() => {
    loadAgents();
    loadWallet();
  }, [searchQuery, sortBy, currentPage]);

  const loadWallet = async () => {
    const { walletService } = await import('../services/WalletService');
    const wallet = walletService.getCurrentWallet();
    setConnectedWallet(wallet?.address || null);

    // Listen for wallet changes
    walletService.on('connected', (w: any) => setConnectedWallet(w.address));
    walletService.on('disconnected', () => setConnectedWallet(null));
    walletService.on('accountChanged', (address: string) => setConnectedWallet(address));
  };

  const loadAgents = async () => {
    setLoading(true);
    try {
      // Reload agents from backend to get latest data
      await agentMarketplaceService.reloadAgents();

      const filters: MarketplaceFilters = { sortBy };
      const result: SearchResult = await agentMarketplaceService.searchAgents(
        searchQuery,
        filters,
        currentPage,
        pageSize
      );
      setAgents(result.items as Agent[]);
      setTotalPages(Math.ceil(result.total / pageSize));

      if (result.items.length === 0 && currentPage === 1) {
        toast?.info('No agents found. Create your first agent!');
      }
    } catch (error) {
      console.error('Failed to load agents:', error);
      toast?.error('Failed to load agents. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    loadAgents();
  };

  const handleHireClick = (agent: Agent) => {
    setSelectedAgent(agent);
    setBudget(agent.price);
    setShowChatModal(true); // Open chat instead of hire modal
  };

  const handleDeleteClick = (agent: Agent) => {
    setAgentToDelete(agent);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!agentToDelete) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

      // Get wallet address from wallet service
      const { walletService } = await import('../services/WalletService');
      const wallet = walletService.getCurrentWallet();

      if (!wallet) {
        toast?.error('Please connect your wallet to delete agents');
        return;
      }

      const response = await fetch(`${apiUrl}/api/agents/${agentToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'x-wallet-address': wallet.address,
        },
      });

      const result = await response.json();

      if (result.success) {
        toast?.success('Agent deleted successfully');
        setShowDeleteModal(false);
        setAgentToDelete(null);
        loadAgents(); // Refresh the list
      } else {
        toast?.error(`Failed to delete agent: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to delete agent:', error);
      toast?.error('Failed to delete agent. Please try again.');
    }
  };

  const handleHireConfirm = async () => {
    if (!selectedAgent || !taskDescription || budget < selectedAgent.price) {
      toast?.warning('Please fill in all required fields with valid values');
      return;
    }

    try {
      const result = await agentMarketplaceService.hireAgent({
        agentId: selectedAgent.id,
        task: taskDescription,
        budget,
      });

      // Handle insufficient balance error
      if (result.code === 'INSUFFICIENT_BALANCE') {
        toast?.error(
          `Insufficient balance! Required: ${result.requiredBalance} ETH, ` +
          `Current: ${result.currentBalance} ETH. ` +
          `Please add ${result.shortfall?.toFixed(4)} ETH to your wallet.`
        );
        return;
      }

      if (result.success) {
        toast?.success(`Agent hired successfully! Execution ID: ${result.executionId}`);
        setShowHireModal(false);
        setTaskDescription('');

        // Store execution ID for feedback later
        setCompletedExecutionId(result.executionId || null);

        // Show feedback modal after a delay
        setTimeout(() => {
          if (selectedAgent) {
            setShowFeedbackModal(true);
          }
        }, 2000);
      } else {
        toast?.error(`Failed to hire agent: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to hire agent:', error);
      toast?.error(`Failed to hire agent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!selectedAgent || !feedbackRating) {
      toast?.warning('Please provide a rating');
      return;
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/agents/${selectedAgent.id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          executionId: completedExecutionId,
          rating: feedbackRating,
          comment: feedbackComment,
          userAddress: '0x0000000000000000000000000000000000000000', // TODO: Get from wallet
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast?.success('Thank you for your feedback!');
        setShowFeedbackModal(false);
        setFeedbackRating(5);
        setFeedbackComment('');
        setCompletedExecutionId(null);
        loadAgents(); // Refresh to show updated rating
      } else {
        toast?.error(`Failed to submit feedback: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      toast?.error('Failed to submit feedback. Please try again.');
    }
  };

  const getRepColor = (reputation: number) => {
    if (reputation >= 80) return 'var(--color-green-primary)';
    if (reputation >= 50) return 'var(--color-orange-primary)';
    return '#EF4444';
  };

  return (
    <div className="marketplace">
      <div className="marketplace-header">
        <h1>🤖 Agent Marketplace</h1>
        <p>Discover and hire AI agents for your tasks</p>
      </div>

      <div className="marketplace-controls">
        <div className="search-bar">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search agents by name or capability..."
            className="search-input"
          />
          <button onClick={handleSearch} className="btn btn-primary">
            🔍 Search
          </button>
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="sort-select"
        >
          <option value="reputation">⭐ Sort by Reputation</option>
          <option value="price">💰 Sort by Price</option>
          <option value="created">🆕 Sort by Newest</option>
        </select>
      </div>

      <div className="agents-grid">
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading agents...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🤖</div>
            <h3>No agents found</h3>
            <p>Be the first to create an agent!</p>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Refresh
            </button>
          </div>
        ) : (
          agents.map(agent => (
            <div key={agent.id} className="agent-card">
              <div className="agent-card-header">
                <h3>{agent.name}</h3>
                <div className="agent-badges">
                  <span className="badge badge-purple">Active</span>
                  {agent.worldIdVerified ? (
                    <span
                      className={`badge badge-worldid badge-${worldIDVerificationService.getVerificationBadgeColor(agent.verificationLevel)}`}
                      title={`World ID ${agent.verificationLevel || 'verified'} - Verified human identity`}
                    >
                      {worldIDVerificationService.getVerificationBadgeIcon(agent.verificationLevel)} {worldIDVerificationService.getVerificationBadgeText(true, agent.verificationLevel)}
                    </span>
                  ) : (
                    <span
                      className="badge badge-worldid badge-gray"
                      title="Not verified with World ID"
                    >
                      ❓ Not Verified
                    </span>
                  )}
                </div>
              </div>
              <p className="agent-description">{agent.description}</p>
              <div className="agent-stats">
                <div className="stat">
                  <span className="stat-label">Reputation</span>
                  <span className="stat-value" style={{ color: getRepColor(agent.reputation) }}>
                    {agent.reputation}/100
                  </span>
                </div>
                <div className="stat">
                  <span className="stat-label">Jobs</span>
                  <span className="stat-value">{agent.stats?.totalJobs || 0}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Rating</span>
                  <span className="stat-value">⭐ {agent.stats?.averageRating?.toFixed(1) || '0.0'}</span>
                </div>
              </div>
              <div className="agent-capabilities">
                {agent.capabilities.slice(0, 3).map((cap, idx) => { const capName = typeof cap === "string" ? cap : cap.name; return (<span key={idx} className="capability-badge">{capName}</span>); })}
                {agent.capabilities.length > 3 && (
                  <span className="capability-badge">+{agent.capabilities.length - 3} more</span>
                )}
              </div>
              <div className="agent-card-footer">
                <span className="agent-price">{agent.price} USDC</span>
                <div className="agent-actions">
                  <button
                    onClick={() => handleHireClick(agent)}
                    className="btn btn-success btn-sm"
                  >
                    💬 Chat & Hire
                  </button>
                  {connectedWallet && agent.owner.toLowerCase() === connectedWallet.toLowerCase() && (
                    <button
                      onClick={() => handleDeleteClick(agent)}
                      className="btn btn-outline btn-sm"
                      style={{ color: '#EF4444', borderColor: '#EF4444' }}
                      title="Delete agent (owner only)"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            ← Previous
          </button>
          <span className="pagination-info">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="btn btn-outline"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            Next →
          </button>
        </div>
      )}

      {showHireModal && selectedAgent && (
        <div className="modal-overlay" onClick={() => setShowHireModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Hire {selectedAgent.name}</h2>
              <button className="modal-close" onClick={() => setShowHireModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="agent-details">
                <div className="detail-row">
                  <span className="detail-label">Description:</span>
                  <span className="detail-value">{selectedAgent.description}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Price:</span>
                  <span className="detail-value">{selectedAgent.price} USDC per task</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Reputation:</span>
                  <span className="detail-value" style={{ color: getRepColor(selectedAgent.reputation) }}>
                    {selectedAgent.reputation}/100
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Total Jobs:</span>
                  <span className="detail-value">{selectedAgent.stats?.totalJobs || 0}</span>
                </div>
              </div>

              {selectedAgent.worldId && (
                <div className="worldid-verification">
                  <div className="worldid-header">
                    <span className="worldid-icon">🌍</span>
                    <h4>World ID Verification</h4>
                  </div>
                  <div className="worldid-details">
                    <div className="worldid-row">
                      <span className="worldid-label">Nullifier:</span>
                      <code className="worldid-value">{selectedAgent.worldId.nullifier?.substring(0, 20)}...</code>
                    </div>
                    <div className="worldid-row">
                      <span className="worldid-label">Verification Level:</span>
                      <span className="badge badge-green">{selectedAgent.worldId.verificationLevel || 'agent'}</span>
                    </div>
                    <div className="worldid-row">
                      <span className="worldid-label">Created:</span>
                      <span className="worldid-value">
                        {new Date(selectedAgent.worldId.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <p className="worldid-note">
                    ✅ This agent has a verified World ID. On-chain verification will be performed via Chainlink CRE before execution.
                  </p>
                </div>
              )}

              <div className="hire-form">
                <h3>Task Details</h3>
                <div className="form-group">
                  <label htmlFor="task-description">Task Description *</label>
                  <textarea
                    id="task-description"
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                    rows={4}
                    placeholder="Describe what you want the agent to do..."
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="task-budget">Budget (USDC) *</label>
                  <input
                    type="number"
                    id="task-budget"
                    value={budget}
                    onChange={(e) => setBudget(parseFloat(e.target.value))}
                    min={selectedAgent.price}
                    step="0.01"
                    required
                  />
                  <small>Minimum: {selectedAgent.price} USDC</small>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowHireModal(false)}>
                Cancel
              </button>
              <button className="btn btn-success" onClick={handleHireConfirm}>
                Confirm Hire
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && agentToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete Agent</h2>
              <button className="modal-close" onClick={() => setShowDeleteModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{agentToDelete.name}</strong>?</p>
              <p style={{ color: 'var(--color-gray)', fontSize: '0.875rem' }}>
                This action cannot be undone. All agent data and history will be permanently removed.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleDeleteConfirm}
                style={{ background: '#EF4444' }}
              >
                Delete Agent
              </button>
            </div>
          </div>
        </div>
      )}

      {showChatModal && selectedAgent && (
        <div className="modal-overlay" onClick={() => setShowChatModal(false)}>
          <div className="modal-content modal-chat" onClick={(e) => e.stopPropagation()}>
            <AgentChat
              agentId={selectedAgent.id}
              agentName={selectedAgent.name}
              agentDescription={selectedAgent.description}
              onClose={() => setShowChatModal(false)}
            />
          </div>
        </div>
      )}

      {showFeedbackModal && selectedAgent && (
        <div className="modal-overlay" onClick={() => setShowFeedbackModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Rate Your Experience</h2>
              <button className="modal-close" onClick={() => setShowFeedbackModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>How was your experience with <strong>{selectedAgent.name}</strong>?</p>

              <div className="feedback-form">
                <div className="form-group">
                  <label>Rating *</label>
                  <div className="star-rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star ${star <= feedbackRating ? 'active' : ''}`}
                        onClick={() => setFeedbackRating(star)}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                  <small>{feedbackRating}/5 stars</small>
                </div>

                <div className="form-group">
                  <label htmlFor="feedback-comment">Comment (optional)</label>
                  <textarea
                    id="feedback-comment"
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    rows={4}
                    placeholder="Share your experience with this agent..."
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowFeedbackModal(false)}>
                Skip
              </button>
              <button className="btn btn-success" onClick={handleFeedbackSubmit}>
                Submit Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
                .marketplace {
                    max-width: 1400px;
                    margin: 0 auto;
                }

                .marketplace-header {
                    text-align: center;
                    margin-bottom: 2rem;
                }

                .marketplace-header h1 {
                    font-size: 2.5rem;
                    font-weight: 800;
                    background: var(--bg-primary);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                    margin-bottom: 0.5rem;
                }

                .marketplace-header p {
                    color: var(--color-gray);
                    font-size: 1.125rem;
                }

                .marketplace-controls {
                    display: flex;
                    gap: 1rem;
                    margin-bottom: 2rem;
                    flex-wrap: wrap;
                }

                .search-bar {
                    flex: 1;
                    display: flex;
                    gap: 0.75rem;
                    min-width: 300px;
                }

                .search-input {
                    flex: 1;
                }

                .sort-select {
                    min-width: 200px;
                }

                .agents-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }

                .loading-state,
                .empty-state {
                    grid-column: 1 / -1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 4rem 2rem;
                    text-align: center;
                }

                .empty-icon {
                    font-size: 4rem;
                    margin-bottom: 1rem;
                    opacity: 0.5;
                }

                .empty-state h3 {
                    font-size: 1.5rem;
                    color: var(--color-black);
                    margin-bottom: 0.5rem;
                }

                .empty-state p {
                    color: var(--color-gray);
                    margin-bottom: 1.5rem;
                }

                .agent-card {
                    background: var(--bg-card);
                    border-radius: var(--radius-lg);
                    padding: 1.5rem;
                    box-shadow: var(--shadow-md);
                    transition: all var(--transition-base);
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .agent-card:hover {
                    transform: translateY(-4px);
                    box-shadow: var(--shadow-xl);
                }

                .agent-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 1rem;
                }

                .agent-card-header h3 {
                    font-size: 1.25rem;
                    font-weight: 700;
                    color: var(--color-black);
                    margin: 0;
                    flex: 1;
                }

                .agent-badges {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                    align-items: flex-end;
                }

                .badge-worldid {
                    font-size: 0.75rem;
                    padding: 0.25rem 0.75rem;
                    border-radius: var(--radius-full);
                    font-weight: 600;
                    display: inline-flex;
                    align-items: center;
                    gap: 0.25rem;
                    white-space: nowrap;
                }

                .badge-worldid.badge-green {
                    background: var(--color-green-lighter);
                    color: var(--color-green-dark);
                    border: 1px solid var(--color-green-light);
                }

                .badge-worldid.badge-blue {
                    background: #DBEAFE;
                    color: #1E40AF;
                    border: 1px solid #93C5FD;
                }

                .badge-worldid.badge-gray {
                    background: var(--color-gray-lighter);
                    color: var(--color-gray);
                    border: 1px solid var(--color-gray-light);
                }

                .agent-description {
                    color: var(--color-gray);
                    font-size: 0.875rem;
                    line-height: 1.6;
                    margin: 0;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }

                .agent-stats {
                    display: flex;
                    gap: 1rem;
                    padding: 0.75rem;
                    background: var(--color-gray-lighter);
                    border-radius: var(--radius-md);
                }

                .stat {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.25rem;
                }

                .stat-label {
                    font-size: 0.75rem;
                    color: var(--color-gray);
                    text-transform: uppercase;
                    letter-spacing: 0.025em;
                }

                .stat-value {
                    font-size: 0.875rem;
                    font-weight: 700;
                    color: var(--color-black);
                }

                .agent-capabilities {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                }

                .capability-badge {
                    padding: 0.375rem 0.75rem;
                    background: var(--color-purple-lighter);
                    color: var(--color-purple-dark);
                    border-radius: var(--radius-full);
                    font-size: 0.75rem;
                    font-weight: 600;
                }

                .agent-card-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding-top: 1rem;
                    border-top: 1px solid var(--color-gray-lighter);
                }

                .agent-actions {
                    display: flex;
                    gap: 0.5rem;
                }

                .agent-price {
                    font-size: 1.25rem;
                    font-weight: 700;
                    color: var(--color-green-primary);
                }

                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 1rem;
                    padding: 2rem 0;
                }

                .pagination-info {
                    font-weight: 600;
                    color: var(--color-gray);
                }

                /* Modal Styles */
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    padding: 1rem;
                }

                .modal-content {
                    background: var(--bg-card);
                    border-radius: var(--radius-xl);
                    max-width: 600px;
                    width: 100%;
                    max-height: 90vh;
                    overflow-y: auto;
                    box-shadow: var(--shadow-xl);
                }

                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1.5rem;
                    border-bottom: 1px solid var(--color-gray-lighter);
                }

                .modal-header h2 {
                    margin: 0;
                    font-size: 1.5rem;
                    font-weight: 700;
                }

                .modal-close {
                    background: none;
                    border: none;
                    font-size: 2rem;
                    color: var(--color-gray);
                    cursor: pointer;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: var(--radius-md);
                    transition: all var(--transition-fast);
                }

                .modal-close:hover {
                    background: var(--color-gray-lighter);
                    color: var(--color-black);
                }

                .modal-body {
                    padding: 1.5rem;
                }

                .agent-details {
                    background: var(--color-gray-lighter);
                    padding: 1rem;
                    border-radius: var(--radius-md);
                    margin-bottom: 1.5rem;
                }

                .detail-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid var(--color-white);
                }

                .detail-row:last-child {
                    border-bottom: none;
                }

                .detail-label {
                    font-weight: 600;
                    color: var(--color-gray);
                }

                .detail-value {
                    color: var(--color-black);
                    font-weight: 600;
                }

                .hire-form h3 {
                    margin: 0 0 1rem 0;
                    font-size: 1.125rem;
                    font-weight: 700;
                }

                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 1rem;
                    padding: 1.5rem;
                    border-top: 1px solid var(--color-gray-lighter);
                }

                /* World ID Verification Styles */
                .worldid-verification {
                    background: linear-gradient(135deg, var(--color-green-lighter) 0%, var(--color-purple-lighter) 100%);
                    padding: 1.5rem;
                    border-radius: var(--radius-lg);
                    margin: 1.5rem 0;
                    border: 2px solid var(--color-green-light);
                }

                .worldid-header {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    margin-bottom: 1rem;
                }

                .worldid-icon {
                    font-size: 1.5rem;
                }

                .worldid-header h4 {
                    margin: 0;
                    color: var(--color-black);
                    font-weight: 700;
                }

                .worldid-details {
                    background: var(--color-white);
                    padding: 1rem;
                    border-radius: var(--radius-md);
                    margin-bottom: 1rem;
                }

                .worldid-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid var(--color-gray-lighter);
                }

                .worldid-row:last-child {
                    border-bottom: none;
                }

                .worldid-label {
                    font-weight: 600;
                    color: var(--color-gray);
                    font-size: 0.875rem;
                }

                .worldid-value {
                    color: var(--color-black);
                    font-size: 0.875rem;
                }

                .worldid-note {
                    margin: 0;
                    font-size: 0.875rem;
                    color: var(--color-gray-dark);
                    line-height: 1.6;
                }

                /* Feedback Form Styles */
                .feedback-form {
                    margin-top: 1.5rem;
                }

                .star-rating {
                    display: flex;
                    gap: 0.5rem;
                    margin: 0.5rem 0;
                }

                .star {
                    background: none;
                    border: none;
                    font-size: 2rem;
                    cursor: pointer;
                    opacity: 0.3;
                    transition: all var(--transition-fast);
                    padding: 0;
                }

                .star:hover,
                .star.active {
                    opacity: 1;
                    transform: scale(1.1);
                }

                @media (max-width: 768px) {
                    .marketplace-controls {
                        flex-direction: column;
                    }

                    .search-bar {
                        min-width: 100%;
                    }

                    .sort-select {
                        width: 100%;
                    }

                    .agents-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
    </div>
  );
};
