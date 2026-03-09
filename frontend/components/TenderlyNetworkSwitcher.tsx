/**
 * Tenderly Network Switcher Component
 * Allows users to switch between Tenderly Virtual TestNets
 */

import { useState, useEffect } from 'react';
import { walletService } from '../services/WalletService';
import { getTenderlyChains } from '../config/tenderly-chains';
import { useToast } from '../hooks/useToast';

export function TenderlyNetworkSwitcher() {
    const [currentChainId, setCurrentChainId] = useState<number | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isSwitching, setIsSwitching] = useState(false);
    const { showToast } = useToast();

    const tenderlyChains = getTenderlyChains();

    useEffect(() => {
        const wallet = walletService.getCurrentWallet();
        if (wallet) {
            setIsConnected(true);
            setCurrentChainId(wallet.chainId);
        }

        const handleChainChanged = (chainId: number) => {
            setCurrentChainId(chainId);
        };

        const handleConnected = () => {
            setIsConnected(true);
            const wallet = walletService.getCurrentWallet();
            if (wallet) {
                setCurrentChainId(wallet.chainId);
            }
        };

        const handleDisconnected = () => {
            setIsConnected(false);
            setCurrentChainId(null);
        };

        walletService.on('chainChanged', handleChainChanged);
        walletService.on('connected', handleConnected);
        walletService.on('disconnected', handleDisconnected);

        return () => {
            walletService.off('chainChanged', handleChainChanged);
            walletService.off('connected', handleConnected);
            walletService.off('disconnected', handleDisconnected);
        };
    }, []);

    const handleSwitchNetwork = async (chainId: number) => {
        if (!isConnected) {
            showToast('Please connect your wallet first', 'warning');
            return;
        }

        setIsSwitching(true);
        try {
            await walletService.switchNetwork(chainId);
            showToast('Network switched successfully', 'success');
        } catch (error: any) {
            console.error('Failed to switch network:', error);
            showToast(error.message || 'Failed to switch network', 'error');
        } finally {
            setIsSwitching(false);
        }
    };

    if (tenderlyChains.length === 0) {
        return null;
    }

    return (
        <div className="tenderly-network-switcher">
            <div className="switcher-header">
                <span className="tenderly-badge">🧪 Tenderly TestNets</span>
            </div>

            <div className="network-list">
                {tenderlyChains.map((chain) => {
                    const isActive = currentChainId === chain.id;
                    const isDisabled = !isConnected || isSwitching;

                    return (
                        <button
                            key={chain.id}
                            className={`network-item ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''
                                }`}
                            onClick={() => handleSwitchNetwork(chain.id)}
                            disabled={isDisabled}
                        >
                            <div className="network-info">
                                <div className="network-name">{chain.name}</div>
                                <div className="network-details">
                                    <span className="chain-id">Chain ID: {chain.id}</span>
                                    <span className="currency">{chain.nativeCurrency.symbol}</span>
                                </div>
                            </div>
                            {isActive && <span className="active-indicator">✓</span>}
                        </button>
                    );
                })}
            </div>

            {!isConnected && (
                <div className="switcher-notice">
                    Connect your wallet to switch networks
                </div>
            )}
        </div>
    );
}
