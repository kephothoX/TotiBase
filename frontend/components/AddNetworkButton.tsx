/**
 * Add Network to Wallet Button
 * Following: https://docs.tenderly.co/virtual-testnets/interact/add-virtual-testnet-to-wallet
 */

import React, { useState } from 'react'
import { useAppKitProvider } from '@reown/appkit/react'
import './AddNetworkButton.css'

export interface NetworkConfig {
    chainId: string
    chainName: string
    nativeCurrency: {
        name: string
        symbol: string
        decimals: number
    }
    rpcUrls: string[]
    blockExplorerUrls?: string[]
    iconUrls?: string[]
}

interface AddNetworkButtonProps {
    network: NetworkConfig
    variant?: 'primary' | 'secondary' | 'outline'
    size?: 'small' | 'medium' | 'large'
}

export const AddNetworkButton: React.FC<AddNetworkButtonProps> = ({
    network,
    variant = 'primary',
    size = 'medium',
}) => {
    const { walletProvider } = useAppKitProvider()
    const [isAdding, setIsAdding] = useState(false)
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

    const addNetwork = async () => {
        if (!walletProvider) {
            console.error('Wallet provider not available')
            setStatus('error')
            return
        }

        setIsAdding(true)
        setStatus('idle')

        try {
            await walletProvider.request({
                method: 'wallet_addEthereumChain',
                params: [network],
            })

            console.log(`${network.chainName} added successfully`)
            setStatus('success')

            // Reset status after 3 seconds
            setTimeout(() => setStatus('idle'), 3000)
        } catch (error: any) {
            console.error('Failed to add network:', error)

            // User rejected the request
            if (error.code === 4001) {
                console.log('User rejected network addition')
            }

            setStatus('error')
            setTimeout(() => setStatus('idle'), 3000)
        } finally {
            setIsAdding(false)
        }
    }

    const getButtonText = () => {
        if (isAdding) return 'Adding...'
        if (status === 'success') return '✓ Added'
        if (status === 'error') return '✗ Failed'
        return `Add ${network.chainName}`
    }

    const getButtonClass = () => {
        const classes = ['add-network-button', variant, size]
        if (isAdding) classes.push('loading')
        if (status === 'success') classes.push('success')
        if (status === 'error') classes.push('error')
        return classes.join(' ')
    }

    return (
        <button
            onClick={addNetwork}
            disabled={isAdding}
            className={getButtonClass()}
            title={`Add ${network.chainName} to your wallet`}
        >
            {isAdding && <span className="spinner-small"></span>}
            {getButtonText()}
        </button>
    )
}

// Predefined Tenderly Network Configurations
export const tenderlyOptimismSepoliaConfig: NetworkConfig = {
    chainId: '0x5F5E0DB', // 99911155420 in hex
    chainName: 'Tenderly Optimism Sepolia',
    nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
    },
    rpcUrls: [import.meta.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC || ''],
    blockExplorerUrls: ['https://dashboard.tenderly.co/explorer'],
}

export const tenderlyPolygonAmoyConfig: NetworkConfig = {
    chainId: '0x13882', // 80002 in hex
    chainName: 'Tenderly Polygon Amoy',
    nativeCurrency: {
        name: 'MATIC',
        symbol: 'MATIC',
        decimals: 18,
    },
    rpcUrls: [import.meta.env.VITE_TENDERLY_POLYGON_AMOY_RPC || ''],
    blockExplorerUrls: ['https://dashboard.tenderly.co/explorer'],
}

export const tenderlyBaseSepoliaConfig: NetworkConfig = {
    chainId: '0x14A34', // 84532 in hex
    chainName: 'Tenderly Base Sepolia',
    nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
    },
    rpcUrls: [import.meta.env.VITE_TENDERLY_BASE_SEPOLIA_RPC || ''],
    blockExplorerUrls: ['https://dashboard.tenderly.co/explorer'],
}

export const tenderlyAvalancheConfig: NetworkConfig = {
    chainId: '0x5F5E0FA', // 99943114 in hex
    chainName: 'Tenderly Avalanche',
    nativeCurrency: {
        name: 'AVAX',
        symbol: 'AVAX',
        decimals: 18,
    },
    rpcUrls: [import.meta.env.VITE_TENDERLY_AVALANCHE_RPC || ''],
    blockExplorerUrls: ['https://dashboard.tenderly.co/explorer'],
}

// Export all configs
export const tenderlyNetworkConfigs = {
    optimismSepolia: tenderlyOptimismSepoliaConfig,
    polygonAmoy: tenderlyPolygonAmoyConfig,
    baseSepolia: tenderlyBaseSepoliaConfig,
    avalanche: tenderlyAvalancheConfig,
}
