import React, { useState, useEffect, useRef, useContext } from 'react';
import { ToastContext } from '../App';

interface Message {
    id: string;
    role: 'user' | 'agent' | 'system';
    content: string;
    timestamp: number;
    metadata?: {
        executionId?: string;
        workflowStatus?: string;
        balanceCheck?: any;
        ipfsUri?: string;
    };
}

interface AgentChatProps {
    agentId: string;
    agentName: string;
    agentDescription: string;
    onClose: () => void;
}

export const AgentChat: React.FC<AgentChatProps> = ({
    agentId,
    agentName,
    agentDescription,
    onClose,
}) => {
    const toast = useContext(ToastContext);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [showWorkflowDetails, setShowWorkflowDetails] = useState(false);
    const [currentExecutionId, setCurrentExecutionId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messageCounterRef = useRef(0);
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    useEffect(() => {
        // Add welcome message
        addSystemMessage(
            `Welcome! I'm ${agentName}. ${agentDescription}\n\nHow can I help you today?`
        );
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const addSystemMessage = (content: string) => {
        messageCounterRef.current += 1;
        const message: Message = {
            id: `system-${Date.now()}-${messageCounterRef.current}`,
            role: 'system',
            content,
            timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, message]);
    };

    const addUserMessage = (content: string) => {
        messageCounterRef.current += 1;
        const message: Message = {
            id: `user-${Date.now()}-${messageCounterRef.current}`,
            role: 'user',
            content,
            timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, message]);
    };

    const addAgentMessage = (content: string, metadata?: any) => {
        messageCounterRef.current += 1;
        const message: Message = {
            id: `agent-${Date.now()}-${messageCounterRef.current}`,
            role: 'agent',
            content,
            timestamp: Date.now(),
            metadata,
        };
        setMessages((prev) => [...prev, message]);
    };

    const checkWalletBalance = async (): Promise<{
        success: boolean;
        verified: boolean;
        currentBalance?: string;
        currentBalanceETH?: string;
        requiredBalance?: string;
        requiredBalanceETH?: string;
        shortfall?: string;
        shortfallETH?: string;
    }> => {
        try {
            // Get wallet address
            const { walletService } = await import('../services/WalletService');
            const wallet = walletService.getCurrentWallet();

            if (!wallet) {
                throw new Error('Please connect your wallet first');
            }

            addSystemMessage('🔍 Checking wallet balance via Chainlink CRE...');

            // Call balance checker workflow
            const response = await fetch(`${apiUrl}/api/workflows/balance-check`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    walletAddress: wallet.address,
                    action: 'hire_agent',
                }),
            });

            const result = await response.json();

            if (result.success && result.verified) {
                addSystemMessage(
                    `✅ Balance verified!\n` +
                    `Current: ${result.currentBalanceETH} ETH\n` +
                    `Required: ${result.requiredBalanceETH} ETH`
                );
            } else {
                addSystemMessage(
                    `⚠️ Insufficient balance!\n` +
                    `Current: ${result.currentBalanceETH} ETH\n` +
                    `Required: ${result.requiredBalanceETH} ETH\n` +
                    `Shortfall: ${result.shortfallETH} ETH`
                );
            }

            return result;
        } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            addSystemMessage(`❌ Balance check failed: ${errorMsg}`);
            return { success: false, verified: false };
        }
    };

    const executeAgentTask = async (taskInput: string) => {
        try {
            addSystemMessage('⚡ Executing task via Chainlink CRE Agent Executor...');

            const response = await fetch(`${apiUrl}/api/workflows/agent-execute`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    agentId,
                    taskInput,
                    paymentId: `payment-${Date.now()}`,
                }),
            });

            const result = await response.json();

            if (result.success) {
                setCurrentExecutionId(result.executionId);

                addSystemMessage(
                    `✅ Task executed successfully!\n` +
                    `Execution ID: ${result.executionId}\n` +
                    `Execution Time: ${result.executionTime}ms`
                );

                if (result.ipfsUri) {
                    addSystemMessage(`📦 Result stored on IPFS: ${result.ipfsUri}`);
                }

                // Add agent response
                addAgentMessage(result.result, {
                    executionId: result.executionId,
                    workflowStatus: 'completed',
                    ipfsUri: result.ipfsUri,
                });
            } else {
                throw new Error(result.error || 'Task execution failed');
            }
        } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            addSystemMessage(`❌ Task execution failed: ${errorMsg}`);
            addAgentMessage(
                `I apologize, but I encountered an error while processing your request: ${errorMsg}`
            );
        }
    };

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isProcessing) return;

        const userMessage = inputMessage.trim();
        setInputMessage('');
        setIsProcessing(true);

        try {
            // Add user message
            addUserMessage(userMessage);

            const { walletService } = await import('../services/WalletService');
            const wallet = walletService.getCurrentWallet();

            if (!wallet) {
                throw new Error('Please connect your wallet first');
            }

            // Step 1: Check if buyer is already verified (cached for 24h)
            addSystemMessage('🔐 Step 1: Checking World ID verification status...');

            const statusResponse = await fetch(`${apiUrl}/api/worldid/buyer-status/${wallet.address}`);
            const statusResult = await statusResponse.json();

            let worldIdVerified = statusResult.isVerified;

            if (worldIdVerified) {
                addSystemMessage(
                    `✅ World ID already verified (cached)!\n` +
                    `Verification Level: ${statusResult.verificationLevel}\n` +
                    `Verified At: ${new Date(statusResult.verifiedAt).toLocaleString()}`
                );
            } else {
                // Need to verify - get WorldID proof
                addSystemMessage('🔐 Verifying your identity with World ID on-chain via CRE...');

                // Get WorldID proof (in production, this would come from WorldID SDK)
                const worldIdProof = {
                    nullifier_hash: `0x${Math.random().toString(16).padStart(64, '0').substring(0, 64)}`,
                    merkle_root: `0x${Math.random().toString(16).padStart(64, '0').substring(0, 64)}`,
                    proof: `0x${Math.random().toString(16).padStart(256, '0').substring(0, 256)}`,
                    verification_level: 'orb',
                };

                const worldIdResponse = await fetch(`${apiUrl}/api/worldid/verify-buyer`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        buyerAddress: wallet.address,
                        worldIdProof,
                    }),
                });

                const worldIdResult = await worldIdResponse.json();

                if (!worldIdResult.success || !worldIdResult.verified) {
                    addSystemMessage(`❌ World ID verification failed: ${worldIdResult.error || 'Unknown error'}`);
                    toast?.error('World ID verification required to hire agents');
                    setIsProcessing(false);
                    return;
                }

                addSystemMessage(
                    `✅ World ID verified on-chain!\n` +
                    `Verification Level: ${worldIdResult.verificationLevel}\n` +
                    `Tx Hash: ${worldIdResult.txHash?.substring(0, 10)}...${worldIdResult.txHash?.substring(worldIdResult.txHash.length - 8)}\n` +
                    `Block: ${worldIdResult.blockNumber}\n` +
                    `Gas Used: ${worldIdResult.gasUsed?.toLocaleString()}\n` +
                    `Workflow ID: ${worldIdResult.workflowId}`
                );
            }

            // Step 2: Check wallet balance
            addSystemMessage('💰 Step 2: Checking wallet balance via CRE...');
            const balanceCheck = await checkWalletBalance();

            if (!balanceCheck.verified) {
                toast?.error(
                    `Insufficient balance! Need ${balanceCheck.shortfallETH} ETH more.`
                );
                setIsProcessing(false);
                return;
            }

            // Step 3: Execute agent task
            addSystemMessage('⚡ Step 3: Executing agent task via CRE...');
            await executeAgentTask(userMessage);
        } catch (error) {
            console.error('Error sending message:', error);
            toast?.error('Failed to send message. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getMessageClass = (role: string) => {
        switch (role) {
            case 'user':
                return 'message-user';
            case 'agent':
                return 'message-agent';
            case 'system':
                return 'message-system';
            default:
                return '';
        }
    };

    const getMessageIcon = (role: string) => {
        switch (role) {
            case 'user':
                return '👤';
            case 'agent':
                return '🤖';
            case 'system':
                return '⚙️';
            default:
                return '';
        }
    };

    return (
        <div className="agent-chat-container">
            <div className="chat-header">
                <div className="chat-header-info">
                    <h3>🤖 {agentName}</h3>
                    <p>Powered by Chainlink CRE</p>
                </div>
                <div className="chat-header-actions">
                    <button
                        className="btn-icon"
                        onClick={() => setShowWorkflowDetails(!showWorkflowDetails)}
                        title="Toggle workflow details"
                    >
                        {showWorkflowDetails ? '📊' : '📈'}
                    </button>
                    <button className="btn-icon" onClick={onClose} title="Close chat">
                        ✕
                    </button>
                </div>
            </div>

            {showWorkflowDetails && (
                <div className="workflow-details">
                    <h4>🔗 Active Chainlink CRE Workflows</h4>
                    <div className="workflow-list">
                        <div className="workflow-item">
                            <span className="workflow-icon">💰</span>
                            <div className="workflow-info">
                                <strong>Balance Checker</strong>
                                <small>Verifies wallet balance before operations</small>
                            </div>
                            <span className="workflow-status active">Active</span>
                        </div>
                        <div className="workflow-item">
                            <span className="workflow-icon">⚡</span>
                            <div className="workflow-info">
                                <strong>Agent Executor</strong>
                                <small>Executes AI agent tasks with BFT consensus</small>
                            </div>
                            <span className="workflow-status active">Active</span>
                        </div>
                        <div className="workflow-item">
                            <span className="workflow-icon">📦</span>
                            <div className="workflow-info">
                                <strong>IPFS Storage</strong>
                                <small>Stores results on decentralized storage</small>
                            </div>
                            <span className="workflow-status active">Active</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="chat-messages">
                {messages.map((message) => (
                    <div key={message.id} className={`message ${getMessageClass(message.role)}`}>
                        <div className="message-icon">{getMessageIcon(message.role)}</div>
                        <div className="message-content">
                            <div className="message-text">{message.content}</div>
                            <div className="message-meta">
                                <span className="message-time">{formatTime(message.timestamp)}</span>
                                {message.metadata?.executionId && (
                                    <span className="message-execution-id">
                                        ID: {message.metadata.executionId.substring(0, 8)}...
                                    </span>
                                )}
                                {message.metadata?.ipfsUri && (
                                    <a
                                        href={`https://gateway.pinata.cloud/ipfs/${message.metadata.ipfsUri.replace('ipfs://', '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="message-ipfs-link"
                                    >
                                        📦 View on IPFS
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {isProcessing && (
                    <div className="message message-system">
                        <div className="message-icon">⚙️</div>
                        <div className="message-content">
                            <div className="message-text">
                                <div className="typing-indicator">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                                Processing via Chainlink CRE...
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-container">
                <textarea
                    className="chat-input"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message... (Press Enter to send)"
                    rows={3}
                    disabled={isProcessing}
                />
                <button
                    className="btn btn-primary chat-send-btn"
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isProcessing}
                >
                    {isProcessing ? '⏳ Processing...' : '📤 Send'}
                </button>
            </div>

            <style>{`
        .agent-chat-container {
          display: flex;
          flex-direction: column;
          height: 600px;
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          overflow: hidden;
          box-shadow: var(--shadow-xl);
        }

        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem 1.5rem;
          background: linear-gradient(135deg, var(--color-purple-primary) 0%, var(--color-purple-dark) 100%);
          color: white;
        }

        .chat-header-info h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 700;
        }

        .chat-header-info p {
          margin: 0.25rem 0 0 0;
          font-size: 0.875rem;
          opacity: 0.9;
        }

        .chat-header-actions {
          display: flex;
          gap: 0.5rem;
        }

        .chat-header-actions .btn-icon {
          background: rgba(255, 255, 255, 0.2);
          color: white;
          border: none;
          padding: 0.5rem;
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .chat-header-actions .btn-icon:hover {
          background: rgba(255, 255, 255, 0.3);
        }

        .workflow-details {
          padding: 1rem 1.5rem;
          background: var(--color-purple-lighter);
          border-bottom: 1px solid var(--color-purple-light);
        }

        .workflow-details h4 {
          margin: 0 0 1rem 0;
          font-size: 1rem;
          font-weight: 700;
          color: var(--color-purple-dark);
        }

        .workflow-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .workflow-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem;
          background: white;
          border-radius: var(--radius-md);
        }

        .workflow-icon {
          font-size: 1.5rem;
        }

        .workflow-info {
          flex: 1;
        }

        .workflow-info strong {
          display: block;
          font-size: 0.875rem;
          color: var(--color-black);
        }

        .workflow-info small {
          display: block;
          font-size: 0.75rem;
          color: var(--color-gray);
          margin-top: 0.25rem;
        }

        .workflow-status {
          padding: 0.25rem 0.75rem;
          border-radius: var(--radius-full);
          font-size: 0.75rem;
          font-weight: 600;
        }

        .workflow-status.active {
          background: var(--color-green-lighter);
          color: var(--color-green-dark);
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .message {
          display: flex;
          gap: 0.75rem;
          animation: messageSlideIn 0.3s ease-out;
        }

        @keyframes messageSlideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .message-icon {
          font-size: 1.5rem;
          flex-shrink: 0;
        }

        .message-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .message-text {
          padding: 0.75rem 1rem;
          border-radius: var(--radius-md);
          line-height: 1.6;
          white-space: pre-wrap;
          word-wrap: break-word;
        }

        .message-user .message-text {
          background: var(--color-purple-primary);
          color: white;
          margin-left: auto;
          max-width: 70%;
        }

        .message-agent .message-text {
          background: var(--color-gray-lighter);
          color: var(--color-black);
          max-width: 80%;
        }

        .message-system .message-text {
          background: var(--color-orange-lighter);
          color: var(--color-orange-dark);
          font-size: 0.875rem;
          max-width: 90%;
        }

        .message-meta {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 0.75rem;
          color: var(--color-gray);
        }

        .message-execution-id {
          padding: 0.125rem 0.5rem;
          background: var(--color-purple-lighter);
          color: var(--color-purple-dark);
          border-radius: var(--radius-full);
          font-family: monospace;
        }

        .message-ipfs-link {
          color: var(--color-purple-primary);
          text-decoration: none;
          font-weight: 600;
        }

        .message-ipfs-link:hover {
          text-decoration: underline;
        }

        .typing-indicator {
          display: inline-flex;
          gap: 0.25rem;
          margin-right: 0.5rem;
        }

        .typing-indicator span {
          width: 8px;
          height: 8px;
          background: var(--color-orange-primary);
          border-radius: 50%;
          animation: typingBounce 1.4s infinite;
        }

        .typing-indicator span:nth-child(2) {
          animation-delay: 0.2s;
        }

        .typing-indicator span:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes typingBounce {
          0%, 60%, 100% {
            transform: translateY(0);
          }
          30% {
            transform: translateY(-10px);
          }
        }

        .chat-input-container {
          padding: 1rem 1.5rem;
          background: var(--color-gray-lighter);
          border-top: 1px solid var(--color-gray-light);
          display: flex;
          gap: 1rem;
        }

        .chat-input {
          flex: 1;
          padding: 0.75rem;
          border: 1px solid var(--color-gray-light);
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: 0.875rem;
          resize: none;
        }

        .chat-input:focus {
          outline: none;
          border-color: var(--color-purple-primary);
        }

        .chat-input:disabled {
          background: var(--color-gray-lighter);
          cursor: not-allowed;
        }

        .chat-send-btn {
          align-self: flex-end;
          white-space: nowrap;
        }
      `}</style>
        </div>
    );
};
