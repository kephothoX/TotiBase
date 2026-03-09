import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/theme.css';
import './styles/main.css';
import './styles/tenderly.css';

// Reown AppKit imports
import { createAppKit } from '@reown/appkit/react';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { wagmiConfig, projectId, metadata } from './config/reown-config';

// Create QueryClient for React Query
const queryClient = new QueryClient();

// Initialize Reown AppKit
createAppKit({
    adapters: [wagmiConfig],
    projectId,
    networks: wagmiConfig.chains,
    metadata,
    features: {
        analytics: true,
        email: false,
        socials: false,
    },
    themeMode: 'dark',
    themeVariables: {
        '--w3m-accent': '#9333ea', // Purple
        '--w3m-color-mix': '#ff6b35', // Orange
        '--w3m-color-mix-strength': 20,
    },
});

// Remove loading overlay
const loadingOverlay = document.getElementById('loading-overlay');
if (loadingOverlay) {
    loadingOverlay.remove();
}

ReactDOM.createRoot(document.getElementById('app')!).render(
    <React.StrictMode>
        <WagmiProvider config={wagmiConfig}>
            <QueryClientProvider client={queryClient}>
                <App />
            </QueryClientProvider>
        </WagmiProvider>
    </React.StrictMode>
);
