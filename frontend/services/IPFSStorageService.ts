/**
 * IPFS Storage Service
 * Decentralized storage via Pinata
 */

import type { IPFSUploadResult } from '../types';

export class IPFSStorageService {
  private apiKey: string;
  private apiSecret: string;
  private jwt: string;
  private gatewayUrl = 'https://gateway.pinata.cloud/ipfs/';
  private apiUrl = 'https://api.pinata.cloud';

  constructor() {
    this.apiKey = import.meta.env.VITE_PINATA_API_KEY || '';
    this.apiSecret = import.meta.env.VITE_PINATA_API_SECRET || '';
    this.jwt = import.meta.env.VITE_PINATA_JWT || '';

    if (!this.jwt && (!this.apiKey || !this.apiSecret)) {
      console.warn(
        '⚠️ Pinata credentials not configured. Set VITE_PINATA_JWT or VITE_PINATA_API_KEY/SECRET in .env',
      );
    }
  }

  /**
   * Upload JSON data to IPFS
   */
  async uploadJSON(data: any, name?: string): Promise<IPFSUploadResult> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const metadata = {
        name: name || `data-${Date.now()}.json`,
        keyvalues: {
          type: 'json',
          timestamp: Date.now().toString(),
        },
      };

      const payload = {
        pinataContent: data,
        pinataMetadata: metadata,
      };

      const response = await fetch(`${this.apiUrl}/pinning/pinJSONToIPFS`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = response.statusText;
        try {
          const error = await response.json();
          errorMessage = error.error?.message || error.message || errorMessage;
        } catch (e) {
          // Response wasn't JSON
        }

        if (response.status === 401) {
          throw new Error(
            'IPFS authentication failed. Please check your Pinata API key/JWT in .env',
          );
        }

        throw new Error(
          `Pinata upload error (${response.status}): ${errorMessage}`,
        );
      }

      const result = await response.json();

      const uploadResult: IPFSUploadResult = {
        cid: result.IpfsHash,
        url: `${this.gatewayUrl}${result.IpfsHash}`,
        size: result.PinSize,
        timestamp: Date.now(),
      };

      console.log('📦 JSON uploaded to IPFS:', uploadResult.cid);
      return uploadResult;
    } catch (error) {
      console.error('❌ IPFS JSON upload error:', error);
      throw error;
    }
  }

  /**
   * Upload file to IPFS
   */
  async uploadFile(file: File, name?: string): Promise<IPFSUploadResult> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const formData = new FormData();
      formData.append('file', file);

      const metadata = JSON.stringify({
        name: name || file.name,
        keyvalues: {
          type: file.type,
          size: file.size.toString(),
          timestamp: Date.now().toString(),
        },
      });
      formData.append('pinataMetadata', metadata);

      const response = await fetch(`${this.apiUrl}/pinning/pinFileToIPFS`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          `Pinata upload error: ${error.error || response.statusText}`,
        );
      }

      const result = await response.json();

      const uploadResult: IPFSUploadResult = {
        cid: result.IpfsHash,
        url: `${this.gatewayUrl}${result.IpfsHash}`,
        size: result.PinSize,
        timestamp: Date.now(),
      };

      console.log('📦 File uploaded to IPFS:', uploadResult.cid);
      return uploadResult;
    } catch (error) {
      console.error('❌ IPFS file upload error:', error);
      throw error;
    }
  }

  /**
   * Fetch JSON from IPFS
   */
  async fetchJSON<T = any>(cid: string): Promise<T> {
    try {
      const url = `${this.gatewayUrl}${cid}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('📥 JSON fetched from IPFS:', cid);
      return data;
    } catch (error) {
      console.error('❌ IPFS fetch error:', error);
      throw error;
    }
  }

  /**
   * Fetch file from IPFS
   */
  async fetchFile(cid: string): Promise<Blob> {
    try {
      const url = `${this.gatewayUrl}${cid}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
      }

      const blob = await response.blob();
      console.log('📥 File fetched from IPFS:', cid);
      return blob;
    } catch (error) {
      console.error('❌ IPFS fetch error:', error);
      throw error;
    }
  }

  /**
   * Pin existing content by CID
   */
  async pinContent(cid: string, name?: string): Promise<boolean> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const payload = {
        hashToPin: cid,
        pinataMetadata: {
          name: name || `pinned-${cid}`,
          keyvalues: {
            timestamp: Date.now().toString(),
          },
        },
      };

      const response = await fetch(`${this.apiUrl}/pinning/pinByHash`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          `Pinata pin error: ${error.error || response.statusText}`,
        );
      }

      console.log('📌 Content pinned:', cid);
      return true;
    } catch (error) {
      console.error('❌ IPFS pin error:', error);
      return false;
    }
  }

  /**
   * Unpin content
   */
  async unpinContent(cid: string): Promise<boolean> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const response = await fetch(`${this.apiUrl}/pinning/unpin/${cid}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          `Pinata unpin error: ${error.error || response.statusText}`,
        );
      }

      console.log('📌 Content unpinned:', cid);
      return true;
    } catch (error) {
      console.error('❌ IPFS unpin error:', error);
      return false;
    }
  }

  /**
   * List pinned content
   */
  async listPinned(limit: number = 10): Promise<any[]> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const response = await fetch(
        `${this.apiUrl}/data/pinList?status=pinned&pageLimit=${limit}`,
        {
          method: 'GET',
          headers: this.getAuthHeaders(),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          `Pinata list error: ${error.error || response.statusText}`,
        );
      }

      const data = await response.json();
      return data.rows || [];
    } catch (error) {
      console.error('❌ IPFS list error:', error);
      return [];
    }
  }

  /**
   * Get pinning status
   */
  async getPinStatus(cid: string): Promise<'pinned' | 'unpinned' | 'unknown'> {
    if (!this.isConfigured()) {
      return 'unknown';
    }

    try {
      const response = await fetch(
        `${this.apiUrl}/data/pinList?hashContains=${cid}`,
        {
          method: 'GET',
          headers: this.getAuthHeaders(),
        },
      );

      if (!response.ok) {
        return 'unknown';
      }

      const data = await response.json();
      return data.rows && data.rows.length > 0 ? 'pinned' : 'unpinned';
    } catch (error) {
      console.error('❌ IPFS status error:', error);
      return 'unknown';
    }
  }

  /**
   * Get IPFS URL for CID
   */
  getUrl(cid: string): string {
    return `${this.gatewayUrl}${cid}`;
  }

  /**
   * Helper methods
   */
  private getAuthHeaders(): Record<string, string> {
    if (this.jwt) {
      return {
        Authorization: `Bearer ${this.jwt}`,
      };
    }

    return {
      pinata_api_key: this.apiKey,
      pinata_secret_api_key: this.apiSecret,
    };
  }

  /**
   * Check if service is configured
   */
  isConfigured(): boolean {
    return !!(this.jwt || (this.apiKey && this.apiSecret));
  }

  /**
   * Get service status
   */
  getStatus(): {
    configured: boolean;
    authMethod: 'jwt' | 'api-key' | 'none';
    gatewayUrl: string;
  } {
    let authMethod: 'jwt' | 'api-key' | 'none' = 'none';

    if (this.jwt) {
      authMethod = 'jwt';
    } else if (this.apiKey && this.apiSecret) {
      authMethod = 'api-key';
    }

    return {
      configured: this.isConfigured(),
      authMethod,
      gatewayUrl: this.gatewayUrl,
    };
  }

  /**
   * Test connection to Pinata
   */
  async testConnection(): Promise<boolean> {
    if (!this.isConfigured()) {
      return false;
    }

    try {
      const response = await fetch(`${this.apiUrl}/data/testAuthentication`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      return response.ok;
    } catch (error) {
      console.error('❌ Pinata connection test failed:', error);
      return false;
    }
  }

  /**
   * Upload complete agent configuration to IPFS
   * Stores all agent data including AI settings, workflows, and deployment info
   */
  async uploadAgentConfig(agent: any): Promise<IPFSUploadResult> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const config = {
        version: '1.0.0',
        timestamp: Date.now(),
        agent: {
          id: agent.id,
          name: agent.name,
          description: agent.description,
          capabilities: agent.capabilities,
          price: agent.price,
          owner: agent.owner,
          metadata: agent.metadata,
        },
        aiConfiguration: {
          model: agent.geminiModel || 'gemini-2.0-flash-exp',
          temperature: agent.temperature || 0.7,
          maxTokens: agent.maxTokens || 2048,
          systemPrompt: agent.systemPrompt || '',
        },
        workflows: agent.workflows || [],
        deployment: {
          status: agent.status,
          deployedAt: agent.deployedAt,
          workflowId: agent.workflowId,
        },
      };

      const result = await this.uploadJSON(config, `agent-config-${agent.id}`);

      console.log('📦 Agent configuration uploaded to IPFS:', result.cid);
      return result;
    } catch (error) {
      console.error('❌ Agent config upload error:', error);
      throw error;
    }
  }

  /**
   * Load agent configuration from IPFS
   * Retrieves complete agent config by CID
   */
  async loadAgentConfig(cid: string): Promise<any> {
    try {
      const config = await this.fetchJSON(cid);

      if (!config.agent) {
        throw new Error('Invalid agent configuration format');
      }

      console.log('📥 Agent configuration loaded from IPFS:', cid);
      return config;
    } catch (error) {
      console.error('❌ Agent config load error:', error);
      throw error;
    }
  }

  /**
   * Update agent configuration in IPFS
   * Creates a new version (IPFS is immutable) and returns new CID
   */
  async updateAgentConfig(agent: any): Promise<IPFSUploadResult> {
    if (!this.isConfigured()) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      // Unpin old version if it exists
      if (agent.metadata?.ipfsHash) {
        try {
          await this.unpinContent(agent.metadata.ipfsHash);
          console.log('📌 Old config unpinned:', agent.metadata.ipfsHash);
        } catch (error) {
          console.warn('⚠️ Failed to unpin old config:', error);
        }
      }

      // Upload new version
      const result = await this.uploadAgentConfig(agent);

      console.log('🔄 Agent configuration updated in IPFS:', result.cid);
      return result;
    } catch (error) {
      console.error('❌ Agent config update error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const ipfsStorageService = new IPFSStorageService();
