import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { Marketplace } from './components/Marketplace';
import { AgentCreator } from './components/AgentCreator';
import { Collaboration } from './components/Collaboration';
import { Simulation } from './components/Simulation';
import { Contracts } from './components/Contracts';
import { UserGuide } from './pages/UserGuide';
import { ToastContainer } from './components/Toast';
import { WalletConnect } from './components/WalletConnect';
import { useToast } from './hooks/useToast';

type View = 'dashboard' | 'marketplace' | 'creator' | 'collaboration' | 'simulation' | 'contracts' | 'help';

// Create toast context
export const ToastContext = React.createContext<ReturnType<typeof useToast> | null>(null);

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [refreshMarketplace, setRefreshMarketplace] = useState(0);
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const toast = useToast();

  useEffect(() => {
    // Check wallet connection on mount
    checkWalletConnection();
  }, []);

  const checkWalletConnection = async () => {
    const { walletService } = await import('./services/WalletService');
    const wallet = await walletService.autoConnect();
    setIsWalletConnected(!!wallet);

    // Listen for wallet events
    walletService.on('connected', () => setIsWalletConnected(true));
    walletService.on('disconnected', () => {
      setIsWalletConnected(false);
      setCurrentView('dashboard'); // Return to dashboard on disconnect
      toast?.warning('Wallet disconnected. Please reconnect to continue.');
    });
  };

  const handleAgentCreated = () => {
    setCurrentView('marketplace');
    setRefreshMarketplace(prev => prev + 1);
  };

  const handleViewChange = (view: View) => {
    if (!isWalletConnected && view !== 'dashboard') {
      toast?.warning('Please connect your wallet to access this feature');
      return;
    }
    setCurrentView(view);
  };

  const renderView = () => {
    // Always allow dashboard and help views
    if (currentView === 'dashboard') {
      return <Dashboard />;
    }

    if (currentView === 'help') {
      return <UserGuide />;
    }

    // Require wallet for all other views
    if (!isWalletConnected) {
      return (
        <div className="wallet-required">
          <div className="wallet-required-content">
            <div className="wallet-required-icon">🔒</div>
            <h2>Wallet Connection Required</h2>
            <p>Please connect your wallet to access this feature</p>
            <button onClick={() => setCurrentView('dashboard')} className="btn btn-primary">
              Go to Dashboard
            </button>
          </div>
        </div>
      );
    }

    switch (currentView) {
      case 'marketplace':
        return <Marketplace key={refreshMarketplace} />;
      case 'creator':
        return <AgentCreator onAgentCreated={handleAgentCreated} />;
      case 'collaboration':
        return <Collaboration />;
      case 'simulation':
        return <Simulation />;
      case 'contracts':
        return <Contracts />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <ToastContext.Provider value={toast}>
      <div className="app">
        <header className="header">
          <div className="header-content">
            <div>
              <h1>🔗 TotiBase</h1>
              <p>Chainlink CRE Platform - AI Agents & Smart Contracts</p>
            </div>
            <WalletConnect />
          </div>
        </header>

        <nav className="nav">
          <div className="nav-content">
            <button
              className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleViewChange('dashboard')}
            >
              📊 Dashboard
            </button>
            <button
              className={`nav-btn ${currentView === 'marketplace' ? 'active' : ''} ${!isWalletConnected ? 'disabled' : ''}`}
              onClick={() => handleViewChange('marketplace')}
              disabled={!isWalletConnected}
            >
              🛒 Marketplace
            </button>
            <button
              className={`nav-btn ${currentView === 'creator' ? 'active' : ''} ${!isWalletConnected ? 'disabled' : ''}`}
              onClick={() => handleViewChange('creator')}
              disabled={!isWalletConnected}
            >
              🤖 Create Agent
            </button>
            <button
              className={`nav-btn ${currentView === 'collaboration' ? 'active' : ''} ${!isWalletConnected ? 'disabled' : ''}`}
              onClick={() => handleViewChange('collaboration')}
              disabled={!isWalletConnected}
            >
              🤝 Collaborate
            </button>
            <button
              className={`nav-btn ${currentView === 'simulation' ? 'active' : ''} ${!isWalletConnected ? 'disabled' : ''}`}
              onClick={() => handleViewChange('simulation')}
              disabled={!isWalletConnected}
            >
              ⚡ Simulation
            </button>
            <button
              className={`nav-btn ${currentView === 'contracts' ? 'active' : ''} ${!isWalletConnected ? 'disabled' : ''}`}
              onClick={() => handleViewChange('contracts')}
              disabled={!isWalletConnected}
            >
              📄 Contracts
            </button>
            <button
              className={`nav-btn nav-btn-help ${currentView === 'help' ? 'active' : ''}`}
              onClick={() => setCurrentView('help')}
              title="Open User Guide"
            >
              ❓ Help
            </button>
          </div>
        </nav>

        <main className="main">
          {renderView()}
        </main>

        <footer className="footer">
          <p>Powered by Chainlink CRE | Built with React & TypeScript</p>
        </footer>

        <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
      </div>
    </ToastContext.Provider>
  );
};
