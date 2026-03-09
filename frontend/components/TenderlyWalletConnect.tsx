/**
 * Tenderly Wallet Connect Component
 * Uses Reown AppKit for wallet connection
 */

import React from 'react'
import { useAppKit, useAppKitAccount, useAppKitNetwork } from '@reown/appkit/react'
import './TenderlyWalletConnect.css'

export const TenderlyWalletConnect: React.FC = () => {
    const { open } = useAppKit()
    const { address, isConnected, status } = useAppKitAccount()
    const { chainId, chainName } = useAppKitNetwork()

    const formatAddress = (addr: string) => {
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`
    }

    const getNetworkColor = (id: number | undefined) => {
        switch (id) {
            case 99911155420: return '#FF0420' // Optimism red
            case 80002: return '#8247E5' // Polygon purple
            case 84532: return '#0052FF' // Base blue
            case 99943114: return '#E84142' // Avalanche red
            default: return '#8B5CF6' // Default purple
        }
    }

    if (status === 'connecting') {
        return (
            <div className="wallet-connect-container">
                <button className="wallet-button connecting" disabled>
                    <span className="spinner"></span>
                    Connecting...
                </button>
            </div>
        )
    }

    if (!isConnected) {
        return (
            <div className="wallet-connect-container">
                <button
                    onClick={() => open()}
                    className="wallet-button connect"
                >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M17.5 7.5H2.5V15C2.5 15.663 2.76339 16.2989 3.23223 16.7678C3.70107 17.2366 4.33696 17.5 5 17.5H15C15.663 17.5 16.2989 17.2366 16.7678 16.7678C17.2366 16.2989 17.5 15.663 17.5 15V7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M13.75 17.5V5C13.75 4.33696 13.4866 3.70107 13.0178 3.23223C12.5489 2.76339 11.913 2.5 11.25 2.5H8.75C8.08696 2.5 7.45107 2.76339 6.98223 3.23223C6.51339 3.70107 6.25 4.33696 6.25 5V17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Connect Wallet
                </button>
            </div>
        )
    }

    return (
        <div className="wallet-connect-container">
            <div className="wallet-info">
                <div
                    className="network-indicator"
                    style={{ backgroundColor: getNetworkColor(chainId) }}
                >
                    <span className="network-dot"></span>
                    {chainName || 'Unknown Network'}
                </div>

                <button
                    onClick={() => open()}
                    className="wallet-button connected"
                >
                    <div className="wallet-avatar">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.2" />
                            <circle cx="8" cy="6" r="2.5" fill="currentColor" />
                            <path d="M3 13.5C3 11.5 5 10 8 10C11 10 13 11.5 13 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                    </div>
                    <span className="wallet-address">{formatAddress(address!)}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="chevron">
                        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
            </div>
        </div>
    )
}
