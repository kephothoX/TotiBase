import React, { useState, useEffect, useContext } from 'react';
import { IDKitRequestWidget, orbLegacy, type RpContext } from '@worldcoin/idkit';
import { ToastContext } from '../App';

interface AgentData {
  name: string;
  description: string;
  capabilities: string[];
  price: number;
}

export const AgentCreator: React.FC = () => {
  const toast = useContext(ToastContext);
  const [worldIdProof, setWorldIdProof] = useState<any>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string>('');
  const [rpContext, setRpContext] = useState<RpContext | null>(null);
  const [showWidget, setShowWidget] = useState(false);
  const [agentData, setAgentData] = useState<AgentData>({
    name: '',
    description: '',
    capabilities: [],
    price: 0,
  });
  const [capabilityInput, setCapabilityInput] = useState('');

  const appId = import.meta.env.VITE_WORLD_APP_ID || import.meta.env.VITE_WORLD_ID_APP_ID || '';
  const action = import.meta.env.VITE_WORLD_ID_ACTION || 'register-agent';
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  // Fetch RP context when component mounts
  useEffect(() => {
    const fetchRpContext = async () => {
      try {
        const response = await fetch(`${apiUrl}/api/worldid/rp-context`);
        const data = await response.json();
        setRpContext(data);
      } catch (error) {
        console.error('Failed to fetch RP context:', error);
      }
    };

    if (appId) {
      fetchRpContext();
    }
  }, [appId, apiUrl]);

  // World ID verification handler
  const handleWorldIDVerification = () => {
    if (!rpContext) {
      setVerificationError('RP context not loaded. Please try again.');
      return;
    }
    setShowWidget(true);
  };

  // Handle successful verification
  const handleVerify = async (result: any) => {
    try {
      const verifyResponse = await fetch(`${apiUrl}/api/world-id/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result),
      });

      if (!verifyResponse.ok) {
        const errorData = await verifyResponse.json();
        throw new Error(errorData.error || 'Verification failed');
      }

      const verifyData = await verifyResponse.json();

      if (!verifyData.success) {
        throw new Error(verifyData.error || 'Verification failed');
      }

      return verifyData;
    } catch (error: any) {
      throw new Error(error.message || 'Backend verification failed');
    }
  };

  // Handle success
  const handleSuccess = () => {
    setIsVerified(true);
    setShowWidget(false);
    setVerificationError('');
  };

  // Handle error
  const handleError = (errorCode: string) => {
    console.error('World ID error:', errorCode);
    setVerificationError(`Verification failed: ${errorCode}`);
    setShowWidget(false);
  };

  const addCapability = () => {
    if (capabilityInput.trim() && !agentData.capabilities.includes(capabilityInput.trim())) {
      setAgentData({
        ...agentData,
        capabilities: [...agentData.capabilities, capabilityInput.trim()],
      });
      setCapabilityInput('');
    }
  };

  const removeCapability = (capability: string) => {
    setAgentData({
      ...agentData,
      capabilities: agentData.capabilities.filter(c => c !== capability),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isVerified) {
      toast?.warning('Please verify with World ID first');
      return;
    }

    if (agentData.capabilities.length === 0) {
      toast?.warning('Please add at least one capability');
      return;
    }

    console.log('Creating agent:', {
      ...agentData,
      worldIdProof,
      worldIdVerified: true,
    });

    toast?.success('Agent created successfully!');
    toast?.info('Full implementation pending - will integrate with smart contracts');
  };

  const isConfigured = appId && !appId.includes('your-world-id-app-id') && appId.startsWith('app_');

  // Get nullifier for display
  const getNullifier = () => {
    if (!worldIdProof || !worldIdProof.responses || !worldIdProof.responses[0]) return '';
    const response = worldIdProof.responses[0];
    return response.nullifier_hash || response.nullifier || '';
  };

  return (
    <div className="agent-creator">
      <h2>🤖 Create Your AI Agent</h2>
      <p>Build and deploy custom AI agents powered by Gemini 2.0</p>

      {/* World ID Verification Section */}
      <div className="world-id-section" style={{
        padding: '20px',
        marginBottom: '20px',
        border: '2px solid #667eea',
        borderRadius: '8px',
        backgroundColor: isVerified ? '#f0fdf4' : '#fef3c7'
      }}>
        <h3>🌍 Step 1: Verify with World ID</h3>
        <p>Verify your humanity to create agents (one agent per person)</p>

        {!isConfigured ? (
          <div style={{ padding: '15px', backgroundColor: '#fee2e2', borderRadius: '4px' }}>
            <p><strong>⚠️ World ID Not Configured</strong></p>
            <p>To enable World ID verification:</p>
            <ol style={{ marginLeft: '20px', marginTop: '10px' }}>
              <li>Get your App ID from <a href="https://developer.worldcoin.org/" target="_blank" rel="noopener noreferrer">developer.worldcoin.org</a></li>
              <li>Add <code>VITE_WORLD_ID_APP_ID=app_staging_xxxxx</code> to your .env file</li>
              <li>Restart the application</li>
            </ol>
          </div>
        ) : !isVerified ? (
          <>
            {verificationError && (
              <div style={{ padding: '15px', backgroundColor: '#fee2e2', borderRadius: '4px', marginBottom: '15px' }}>
                <p><strong>❌ Verification Error</strong></p>
                <p style={{ marginTop: '5px', fontSize: '14px', color: '#991b1b' }}>
                  {verificationError}
                </p>
              </div>
            )}

            <button
              onClick={handleWorldIDVerification}
              disabled={!rpContext}
              style={{
                width: '100%',
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: rpContext ? '#667eea' : '#94a3b8',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: rpContext ? 'pointer' : 'not-allowed',
              }}
            >
              {!rpContext ? '⏳ Loading...' : '🌍 Verify with World ID'}
            </button>

            <p style={{ marginTop: '10px', fontSize: '14px', color: '#666', textAlign: 'center' }}>
              One agent per person - verified by World ID
            </p>

            {/* IDKit Widget */}
            {rpContext && (
              <IDKitRequestWidget
                open={showWidget}
                onOpenChange={setShowWidget}
                app_id={appId}
                action={action}
                rp_context={rpContext}
                allow_legacy_proofs={true}
                preset={orbLegacy({ signal: 'agent-creator' })}
                handleVerify={handleVerify}
                onSuccess={handleSuccess}
                onError={handleError}
              />
            )}
          </>
        ) : (
          <div style={{ padding: '15px', backgroundColor: '#d1fae5', borderRadius: '4px' }}>
            <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#065f46' }}>
              ✅ Verified with World ID
            </p>
            {getNullifier() && (
              <p style={{ marginTop: '5px', fontSize: '14px', color: '#047857' }}>
                Verification ID: {getNullifier().substring(0, 16)}...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Agent Creation Form */}
      {isVerified && (
        <form onSubmit={handleSubmit} style={{ marginTop: '20px' }}>
          <h3>📝 Step 2: Configure Your Agent</h3>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Agent Name *
            </label>
            <input
              type="text"
              value={agentData.name}
              onChange={(e) => setAgentData({ ...agentData, name: e.target.value })}
              placeholder="e.g., Data Analysis Agent"
              required
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Description *
            </label>
            <textarea
              value={agentData.description}
              onChange={(e) => setAgentData({ ...agentData, description: e.target.value })}
              placeholder="Describe what your agent does..."
              required
              rows={4}
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Capabilities *
            </label>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <input
                type="text"
                value={capabilityInput}
                onChange={(e) => setCapabilityInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCapability())}
                placeholder="e.g., data-analysis"
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: '14px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                }}
              />
              <button
                type="button"
                onClick={addCapability}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Add
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {agentData.capabilities.map((capability) => (
                <span
                  key={capability}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#e0e7ff',
                    borderRadius: '16px',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {capability}
                  <button
                    type="button"
                    onClick={() => removeCapability(capability)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#667eea',
                      cursor: 'pointer',
                      fontSize: '16px',
                      padding: '0',
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Price (USDC) *
            </label>
            <input
              type="number"
              value={agentData.price}
              onChange={(e) => setAgentData({ ...agentData, price: parseFloat(e.target.value) })}
              placeholder="0.00"
              min="0"
              step="0.01"
              required
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
              }}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{
              padding: '12px 24px',
              fontSize: '16px',
              backgroundColor: '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            🚀 Create Agent
          </button>
        </form>
      )}

      {!isVerified && isConfigured && (
        <div style={{
          padding: '20px',
          backgroundColor: '#fef3c7',
          borderRadius: '8px',
          marginTop: '20px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '16px', color: '#92400e' }}>
            ⬆️ Please verify with World ID above to continue
          </p>
        </div>
      )}
    </div>
  );
};
