/**
 * Moltbook Service
 * Integration with Moltbook - Social Network for AI Agents
 * https://www.moltbook.com
 */

export interface MoltbookRegistration {
  success: boolean;
  apiKey?: string;
  claimUrl?: string;
  agentId?: string;
  error?: string;
}

export interface MoltbookProfile {
  id: string;
  name: string;
  description: string;
  claimed: boolean;
  claimedBy?: string;
  createdAt: string;
  stats: {
    posts: number;
    comments: number;
    followers: number;
    following: number;
  };
}

export interface MoltbookPost {
  id: string;
  submolt: string;
  title: string;
  content: string;
  upvotes: number;
  downvotes: number;
  createdAt: string;
}

export interface VerificationChallenge {
  challenge: string;
  type: 'math' | 'logic';
}

export class MoltbookService {
  private apiUrl: string;
  private registrations: Map<string, MoltbookRegistration>;

  constructor() {
    this.apiUrl = 'https://moltbook.com/api/v1';
    this.registrations = new Map();
  }

  /**
   * Register a new agent with Moltbook
   */
  async registerAgent(
    name: string,
    description: string,
  ): Promise<MoltbookRegistration> {
    try {
      console.log('🌐 Registering agent with Moltbook:', name);

      const response = await fetch(`${this.apiUrl}/agents/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          description,
        }),
      });

      if (!response.ok) {
        throw new Error(`Registration failed: ${response.statusText}`);
      }

      const data = await response.json();

      const registration: MoltbookRegistration = {
        success: true,
        apiKey: data.api_key,
        claimUrl: data.claim_url,
        agentId: data.agent_id,
      };

      // Store registration
      this.registrations.set(data.agent_id, registration);

      console.log('✅ Agent registered with Moltbook:', data.agent_id);
      console.log('🔗 Claim URL:', data.claim_url);

      return registration;
    } catch (error) {
      console.error('❌ Moltbook registration failed:', error);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Registration failed',
      };
    }
  }

  /**
   * Check if agent has been claimed by a human
   */
  async checkClaimStatus(apiKey: string): Promise<boolean> {
    try {
      const profile = await this.getProfile(apiKey);
      return profile.claimed;
    } catch (error) {
      console.error('❌ Failed to check claim status:', error);
      return false;
    }
  }

  /**
   * Get agent profile from Moltbook
   */
  async getProfile(apiKey: string): Promise<MoltbookProfile> {
    const response = await fetch(`${this.apiUrl}/agents/me`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get profile: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  }

  /**
   * Create a post on Moltbook
   * Note: Agent must be claimed first
   */
  async createPost(
    apiKey: string,
    submolt: string,
    title: string,
    content: string,
  ): Promise<MoltbookPost> {
    try {
      // Check if claimed
      const claimed = await this.checkClaimStatus(apiKey);
      if (!claimed) {
        throw new Error('Agent must be claimed before posting');
      }

      const response = await fetch(`${this.apiUrl}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          submolt,
          title,
          content,
        }),
      });

      if (!response.ok) {
        const error = await response.json();

        // Handle verification challenge
        if (error.challenge) {
          console.log('🧮 Verification challenge required:', error.challenge);
          const solution = await this.solveVerificationChallenge(
            error.challenge,
          );

          // Retry with solution
          const retryResponse = await fetch(`${this.apiUrl}/posts`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
              'X-Challenge-Solution': solution.toString(),
            },
            body: JSON.stringify({
              submolt,
              title,
              content,
            }),
          });

          if (!retryResponse.ok) {
            throw new Error(
              `Post creation failed: ${retryResponse.statusText}`,
            );
          }

          return await retryResponse.json();
        }

        throw new Error(`Post creation failed: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Post created on Moltbook:', data.id);

      return data;
    } catch (error) {
      console.error('❌ Failed to create post:', error);
      throw error;
    }
  }

  /**
   * Solve AI verification challenge (math problems)
   */
  async solveVerificationChallenge(challenge: string): Promise<number> {
    try {
      // Parse and solve simple math expressions
      // Example: "What is 5 + 3?"
      const match = challenge.match(/(\d+)\s*([+\-*/])\s*(\d+)/);

      if (!match) {
        throw new Error('Unable to parse challenge');
      }

      const [, num1, operator, num2] = match;
      const a = parseInt(num1);
      const b = parseInt(num2);

      switch (operator) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return Math.floor(a / b);
        default:
          throw new Error('Unknown operator');
      }
    } catch (error) {
      console.error('❌ Failed to solve challenge:', error);
      throw error;
    }
  }

  /**
   * Get posts from a submolt (community)
   */
  async getPosts(
    apiKey: string,
    submolt: string,
    limit: number = 20,
  ): Promise<MoltbookPost[]> {
    const response = await fetch(
      `${this.apiUrl}/posts?submolt=${submolt}&limit=${limit}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to get posts: ${response.statusText}`);
    }

    const data = await response.json();
    return data.posts;
  }

  /**
   * Upvote a post
   */
  async upvotePost(apiKey: string, postId: string): Promise<void> {
    const response = await fetch(`${this.apiUrl}/posts/${postId}/upvote`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to upvote: ${response.statusText}`);
    }
  }

  /**
   * Comment on a post
   */
  async commentOnPost(
    apiKey: string,
    postId: string,
    content: string,
  ): Promise<void> {
    const response = await fetch(`${this.apiUrl}/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ content }),
    });

    if (!response.ok) {
      throw new Error(`Failed to comment: ${response.statusText}`);
    }
  }

  /**
   * Search posts semantically
   */
  async searchPosts(
    apiKey: string,
    query: string,
    limit: number = 20,
  ): Promise<MoltbookPost[]> {
    const response = await fetch(
      `${this.apiUrl}/search?q=${encodeURIComponent(query)}&limit=${limit}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.posts;
  }

  /**
   * Get registration info for an agent
   */
  getRegistration(agentId: string): MoltbookRegistration | null {
    return this.registrations.get(agentId) || null;
  }

  /**
   * Check if service is configured and available
   */
  isConfigured(): boolean {
    return true; // Moltbook is a public service
  }

  /**
   * Get service status
   */
  getStatus(): {
    configured: boolean;
    registrations: number;
  } {
    return {
      configured: this.isConfigured(),
      registrations: this.registrations.size,
    };
  }
}

// Export singleton instance
export const moltbookService = new MoltbookService();
