/**
 * Storage Service
 * Handle localStorage persistence for agents and data
 */

import type { Agent } from '../types';

const STORAGE_KEYS = {
  AGENTS: 'totibase_agents',
  USER_AGENTS: 'totibase_user_agents',
  SETTINGS: 'totibase_settings',
  CACHE: 'totibase_cache',
} as const;

export class StorageService {
  /**
   * Save agents to localStorage
   */
  saveAgents(agents: Agent[]): void {
    try {
      const data = JSON.stringify(agents);
      localStorage.setItem(STORAGE_KEYS.AGENTS, data);
      console.log(`💾 Saved ${agents.length} agents to localStorage`);
    } catch (error) {
      console.error('❌ Failed to save agents:', error);
    }
  }

  /**
   * Load agents from localStorage
   */
  loadAgents(): Agent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.AGENTS);
      if (!data) return [];

      const agents = JSON.parse(data) as Agent[];
      console.log(`📂 Loaded ${agents.length} agents from localStorage`);
      return agents;
    } catch (error) {
      console.error('❌ Failed to load agents:', error);
      return [];
    }
  }

  /**
   * Save user's created agents
   */
  saveUserAgents(agentIds: string[]): void {
    try {
      const data = JSON.stringify(agentIds);
      localStorage.setItem(STORAGE_KEYS.USER_AGENTS, data);
      console.log(`💾 Saved ${agentIds.length} user agent IDs`);
    } catch (error) {
      console.error('❌ Failed to save user agents:', error);
    }
  }

  /**
   * Load user's created agents
   */
  loadUserAgents(): string[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_AGENTS);
      if (!data) return [];

      const agentIds = JSON.parse(data) as string[];
      console.log(`📂 Loaded ${agentIds.length} user agent IDs`);
      return agentIds;
    } catch (error) {
      console.error('❌ Failed to load user agents:', error);
      return [];
    }
  }

  /**
   * Add agent to user's collection
   */
  addUserAgent(agentId: string): void {
    const userAgents = this.loadUserAgents();
    if (!userAgents.includes(agentId)) {
      userAgents.push(agentId);
      this.saveUserAgents(userAgents);
    }
  }

  /**
   * Save settings
   */
  saveSettings(settings: Record<string, any>): void {
    try {
      const data = JSON.stringify(settings);
      localStorage.setItem(STORAGE_KEYS.SETTINGS, data);
      console.log('💾 Settings saved');
    } catch (error) {
      console.error('❌ Failed to save settings:', error);
    }
  }

  /**
   * Load settings
   */
  loadSettings(): Record<string, any> {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!data) return {};

      return JSON.parse(data);
    } catch (error) {
      console.error('❌ Failed to load settings:', error);
      return {};
    }
  }

  /**
   * Cache data with expiration
   */
  setCache(key: string, value: any, ttlMinutes: number = 60): void {
    try {
      const cache = this.loadCache();
      cache[key] = {
        value,
        expires: Date.now() + ttlMinutes * 60 * 1000,
      };
      localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache));
    } catch (error) {
      console.error('❌ Failed to set cache:', error);
    }
  }

  /**
   * Get cached data
   */
  getCache(key: string): any | null {
    try {
      const cache = this.loadCache();
      const item = cache[key];

      if (!item) return null;

      // Check if expired
      if (Date.now() > item.expires) {
        delete cache[key];
        localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache));
        return null;
      }

      return item.value;
    } catch (error) {
      console.error('❌ Failed to get cache:', error);
      return null;
    }
  }

  /**
   * Load cache
   */
  private loadCache(): Record<string, { value: any; expires: number }> {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CACHE);
      if (!data) return {};
      return JSON.parse(data);
    } catch (error) {
      return {};
    }
  }

  /**
   * Clear all storage
   */
  clearAll(): void {
    Object.values(STORAGE_KEYS).forEach((key) => {
      localStorage.removeItem(key);
    });
    console.log('🗑️ All storage cleared');
  }

  /**
   * Clear expired cache
   */
  clearExpiredCache(): void {
    try {
      const cache = this.loadCache();
      const now = Date.now();
      let cleared = 0;

      Object.keys(cache).forEach((key) => {
        if (cache[key].expires < now) {
          delete cache[key];
          cleared++;
        }
      });

      if (cleared > 0) {
        localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache));
        console.log(`🗑️ Cleared ${cleared} expired cache entries`);
      }
    } catch (error) {
      console.error('❌ Failed to clear expired cache:', error);
    }
  }

  /**
   * Get storage usage
   */
  getStorageUsage(): {
    used: number;
    total: number;
    percentage: number;
  } {
    try {
      let used = 0;
      Object.values(STORAGE_KEYS).forEach((key) => {
        const item = localStorage.getItem(key);
        if (item) {
          used += item.length * 2; // UTF-16 encoding
        }
      });

      const total = 5 * 1024 * 1024; // 5MB typical limit
      const percentage = (used / total) * 100;

      return { used, total, percentage };
    } catch (error) {
      return { used: 0, total: 0, percentage: 0 };
    }
  }

  /**
   * Export all data
   */
  exportData(): string {
    const data = {
      agents: this.loadAgents(),
      userAgents: this.loadUserAgents(),
      settings: this.loadSettings(),
      exportedAt: new Date().toISOString(),
    };

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import data
   */
  importData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);

      if (data.agents) {
        this.saveAgents(data.agents);
      }

      if (data.userAgents) {
        this.saveUserAgents(data.userAgents);
      }

      if (data.settings) {
        this.saveSettings(data.settings);
      }

      console.log('✅ Data imported successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to import data:', error);
      return false;
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();
