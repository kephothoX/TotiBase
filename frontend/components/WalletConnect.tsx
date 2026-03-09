import React, { useState, useEffect, useContext } from 'react';
import { walletService, WalletInfo, WalletType } from '../services/WalletService';
import { ToastContext } from '../App';

export const WalletConnect: React.FC = () => {
  const toast = useContext(ToastContext);
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [availableWallets, setAvailableWallets] = useState<any[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    // Auto-connect on mount
    walletService.autoConnect().then(w => {
      if (w) setWallet(w);
    });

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
    setShowWalletModal(false);
    toast?.success(`Connected to ${walletInfo.walletType} wallet`);
  };

  const handleWalletDisconnected = () => {
    setWallet(null);
    toast?.info('Wallet disconnected');
  };

  const handleAccountChanged = (address: string) => {
    toast?.info('Account changed');
    if (wallet) {
      setWallet({ ...wallet, address });
    }
  };

  const handleConnectClick = () => {
    try {
      const wallets = walletService.detectWallets();
      console.log('Detected wallets:', wallets);
      setAvailableWallets(wallets);
      setShowWalletModal(true);
    } catch (error) {
      console.error('Error detecting wallets:', error);
      toast?.error('Failed to detect wallets. Please ensure you have a Web3 wallet installed.');
    }
  };

  const handleWalletSelect = async (walletType: WalletType) => {
    setShowWalletModal(false); // Close modal immediately

    try {
      console.log('Attempting to connect to:', walletType);
      toast?.info(`Opening ${walletType} wallet... Please approve the connection.`);

      await walletService.connect(walletType);
      // Success handled by event listener
    } catch (error: any) {
      console.error('Wallet connection error:', error);

      // Show user-friendly error messages
      if (error.message.includes('User rejected')) {
        toast?.warning('Connection cancelled. Please try again when ready.');
      } else if (error.message.includes('not found')) {
        toast?.error(`${walletType} wallet not found. Please install it first.`);
      } else {
        toast?.error(error.message || 'Failed to connect wallet. Please try again.');
      }
    }
  };

  const handleDisconnect = () => {
    walletService.disconnect();
  };

  const handleVerifyWallet = async () => {
    if (!wallet) return;

    setIsVerifying(true);
    try {
      const result = await walletService.requestCREVerification();

      if (result.success) {
        toast?.success('Wallet verification initiated via Chainlink CRE');
      } else {
        toast?.error(result.error || 'Verification failed');
      }
    } catch (error: any) {
      toast?.error('Failed to verify wallet');
    } finally {
      setIsVerifying(false);
    }
  };

  const truncateAddress = (address: string) => {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  return (
    <>
      {wallet ? (
        <div className="wallet-connected">
          <div className="wallet-info">
            <span className="wallet-badge">{wallet.walletType}</span>
            <span className="wallet-address">{truncateAddress(wallet.address)}</span>
            {wallet.balance && <span className="wallet-balance">{wallet.balance} ETH</span>}
          </div>
          <div className="wallet-actions">
            <button
              onClick={handleVerifyWallet}
              disabled={isVerifying}
              className="btn btn-sm btn-outline"
              title="Verify wallet via Chainlink CRE"
            >
              {isVerifying ? '⏳ Verifying...' : '✓ Verify'}
            </button>
            <button onClick={handleDisconnect} className="btn btn-sm btn-outline">
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <button onClick={handleConnectClick} className="btn btn-primary">
          Connect Wallet
        </button>
      )}

      {showWalletModal && (
        <div className="modal-overlay" onClick={() => setShowWalletModal(false)}>
          <div className="modal-content wallet-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Connect Wallet</h2>
              <button className="modal-close" onClick={() => setShowWalletModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="wallet-modal-description">
                Choose your preferred wallet to connect to TotiBase
              </p>
              <div className="wallet-options">
                {availableWallets.map((w) => (
                  <button
                    key={w.type}
                    onClick={() => handleWalletSelect(w.type)}
                    disabled={!w.available}
                    className={`wallet-option ${!w.available ? 'disabled' : ''}`}
                  >
                    <span className="wallet-icon">
                      {w.type === 'brave' && '🦁'}
                      {w.type === 'metamask' && '🦊'}
                      {w.type === 'coinbase' && '💼'}
                      {w.type === 'injected' && '🔌'}
                    </span>
                    <span className="wallet-name">{w.name}</span>
                    {!w.available && <span className="wallet-status">Not Installed</span>}
                  </button>
                ))}
              </div>
              <p className="wallet-modal-note">
                💡 Your wallet will be verified via Chainlink CRE workflows for enhanced security
              </p>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .wallet-connected {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.5rem 1rem;
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-sm);
        }

        .wallet-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .wallet-badge {
          padding: 0.25rem 0.75rem;
          background: var(--color-purple-lighter);
          color: var(--color-purple-dark);
          border-radius: var(--radius-full);
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .wallet-address {
          font-family: 'Courier New', monospace;
          font-size: 0.875rem;
          color: var(--color-black);
          font-weight: 600;
        }

        .wallet-balance {
          font-size: 0.875rem;
          color: var(--color-gray);
        }

        .wallet-actions {
          display: flex;
          gap: 0.5rem;
        }

        .wallet-modal {
          max-width: 500px;
        }

        .wallet-modal-description {
          color: var(--color-gray);
          margin-bottom: 1.5rem;
          text-align: center;
        }

        .wallet-options {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
        }

        .wallet-option {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 1.5rem;
          background: var(--color-gray-lighter);
          border: 2px solid transparent;
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all var(--transition-base);
          text-align: left;
          width: 100%;
        }

        .wallet-option:hover:not(.disabled) {
          background: var(--color-purple-lighter);
          border-color: var(--color-purple-primary);
          transform: translateX(4px);
        }

        .wallet-option.disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .wallet-icon {
          font-size: 2rem;
          flex-shrink: 0;
        }

        .wallet-name {
          flex: 1;
          font-weight: 600;
          color: var(--color-black);
        }

        .wallet-status {
          font-size: 0.75rem;
          color: var(--color-gray);
        }

        .wallet-modal-note {
          font-size: 0.875rem;
          color: var(--color-gray);
          text-align: center;
          margin: 0;
          padding: 1rem;
          background: var(--color-green-lighter);
          border-radius: var(--radius-md);
        }

        @media (max-width: 768px) {
          .wallet-connected {
            flex-direction: column;
            align-items: stretch;
          }

          .wallet-info {
            flex-wrap: wrap;
          }

          .wallet-actions {
            width: 100%;
          }

          .wallet-actions button {
            flex: 1;
          }
        }
      `}</style>
    </>
  );
};
