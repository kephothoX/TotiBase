/**
 * Gemini AI Service
 * Integration with Google Gemini 2.0 Flash for AI agent intelligence
 */

import type { GeminiRequest, GeminiResponse } from '../types';

export interface TrendAnalysis {
  trends: string[];
  sentiment: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  summary: string;
}

export interface NegotiationContext {
  basePrice: number;
  agentReputation: number;
  taskComplexity: number;
  marketDemand: number;
}

export class GeminiService {
  private apiKey: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
  private defaultModel = 'gemini-2.5-flash';
  private requestCache: Map<
    string,
    { response: GeminiResponse; timestamp: number }
  >;
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  // Available Gemini models (as of 2025)
  public static readonly MODELS = {
    // Gemini 2.5 Models (Latest - 2025)
    'gemini-2.5-flash': {
      name: 'Gemini 2.5 Flash',
      description:
        'Best price-performance for low-latency, high-volume tasks with reasoning',
      maxTokens: 8192,
      recommended: true,
    },
    'gemini-2.5-flash-lite': {
      name: 'Gemini 2.5 Flash-Lite',
      description: 'Optimized for cost efficiency and low latency',
      maxTokens: 8192,
      recommended: false,
    },
    'gemini-2.5-pro': {
      name: 'Gemini 2.5 Pro',
      description: 'Most advanced model for complex tasks with deep reasoning',
      maxTokens: 8192,
      recommended: true,
    },

    // Gemini 2.0 Models (Deprecated but may still work)
    'gemini-2.0-flash': {
      name: 'Gemini 2.0 Flash (Deprecated)',
      description: 'Second generation model with 1M token context window',
      maxTokens: 8192,
      recommended: false,
    },

    // Gemini 1.5 Models (Stable)
    'gemini-1.5-pro': {
      name: 'Gemini 1.5 Pro',
      description: 'Complex reasoning tasks requiring more intelligence',
      maxTokens: 8192,
      recommended: true,
    },
    'gemini-1.5-flash': {
      name: 'Gemini 1.5 Flash',
      description: 'Fast and versatile performance across diverse tasks',
      maxTokens: 8192,
      recommended: true,
    },
    'gemini-1.5-flash-8b': {
      name: 'Gemini 1.5 Flash-8B',
      description: 'High volume and lower intelligence tasks',
      maxTokens: 8192,
      recommended: false,
    },

    // Latest aliases (auto-updated by Google)
    'gemini-flash-latest': {
      name: 'Gemini Flash (Latest)',
      description: 'Always points to latest Flash model',
      maxTokens: 8192,
      recommended: false,
    },
    'gemini-pro-latest': {
      name: 'Gemini Pro (Latest)',
      description: 'Always points to latest Pro model',
      maxTokens: 8192,
      recommended: false,
    },
  } as const;

  constructor() {
    this.apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
    const configuredModel = import.meta.env.VITE_GEMINI_MODEL;

    // Validate and set model
    if (configuredModel && configuredModel in GeminiService.MODELS) {
      this.defaultModel = configuredModel;
    }

    this.requestCache = new Map();

    if (!this.apiKey || this.apiKey === 'your-gemini-api-key') {
      console.warn(
        '⚠️ Gemini API key not configured. Get your key at: https://makersuite.google.com/app/apikey'
      );
      console.warn('⚠️ Set VITE_GEMINI_API_KEY in your .env file');
    } else {
      console.log(`✅ Gemini AI configured with model: ${this.defaultModel}`);
    }
  }

  /**
   * Get available models
   */
  getAvailableModels(): typeof GeminiService.MODELS {
    return GeminiService.MODELS;
  }

  /**
   * Get recommended models
   */
  getRecommendedModels(): string[] {
    return Object.entries(GeminiService.MODELS)
      .filter(([_, info]) => info.recommended)
      .map(([model, _]) => model);
  }

  /**
   * Generate AI response using Gemini
   */
  async generateResponse(request: GeminiRequest): Promise<GeminiResponse> {
    if (!this.apiKey || this.apiKey === 'your-gemini-api-key') {
      throw new Error(
        'Gemini API key not configured. Get your key at: https://makersuite.google.com/app/apikey'
      );
    }

    // Check cache
    const cacheKey = this.getCacheKey(request);
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      console.log('📦 Using cached Gemini response');
      return cached;
    }

    const model = request.model || this.defaultModel;

    // Validate model
    if (!(model in GeminiService.MODELS)) {
      console.warn(
        `⚠️ Unknown model: ${model}, using default: ${this.defaultModel}`
      );
    }

    const url = `${this.baseUrl}/models/${model}:generateContent?key=${this.apiKey}`;

    const payload = {
      contents: [
        {
          parts: [
            {
              text: request.systemPrompt
                ? `${request.systemPrompt}\n\n${request.prompt}`
                : request.prompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxTokens ?? 2048,
        topP: 0.95,
        topK: 40,
      },
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = response.statusText;
        try {
          const error = await response.json();
          errorMessage = error.error?.message || errorMessage;

          // Provide helpful error messages
          if (response.status === 400) {
            if (errorMessage.includes('API_KEY_INVALID')) {
              throw new Error(
                'Invalid Gemini API key. Please check your VITE_GEMINI_API_KEY in .env'
              );
            }
            if (errorMessage.includes('models/')) {
              throw new Error(
                `Model not found or not accessible. Try using: ${this.getRecommendedModels().join(
                  ', '
                )}`
              );
            }
          }
          if (response.status === 429) {
            throw new Error(
              'Gemini API rate limit exceeded. Please wait a moment and try again.'
            );
          }
          if (response.status === 403) {
            throw new Error(
              'Gemini API access forbidden. Check your API key permissions.'
            );
          }
        } catch (e) {
          if (e instanceof Error && e.message.includes('Gemini')) {
            throw e;
          }
        }

        throw new Error(
          `Gemini API error (${response.status}): ${errorMessage}`
        );
      }

      const data = await response.json();

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const usage = {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      };

      const result: GeminiResponse = {
        text,
        usage,
        model,
      };

      // Cache the response
      this.setCache(cacheKey, result);

      console.log(`✅ Gemini response generated (${usage.totalTokens} tokens)`);

      return result;
    } catch (error) {
      console.error('❌ Gemini API error:', error);
      throw error;
    }
  }

  /**
   * Analyze market trends using AI
   */
  async analyzeMarketTrends(data?: string): Promise<TrendAnalysis> {
    const prompt = `Analyze the following market data and provide insights:

${data || 'Current cryptocurrency market conditions'}

Provide:
1. Key trends (list 3-5 trends)
2. Overall sentiment (bullish/bearish/neutral)
3. Confidence level (0-100)
4. Brief summary

Format your response as JSON with keys: trends (array), sentiment (string), confidence (number), summary (string)`;

    try {
      const response = await this.generateResponse({
        prompt,
        temperature: 0.3, // Lower temperature for more consistent analysis
        maxTokens: 1024,
      });

      // Parse JSON from response
      const jsonMatch = response.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        return {
          trends: analysis.trends || [],
          sentiment: analysis.sentiment || 'neutral',
          confidence: analysis.confidence || 50,
          summary: analysis.summary || response.text,
        };
      }

      // Fallback if JSON parsing fails
      return {
        trends: ['Market analysis available'],
        sentiment: 'neutral',
        confidence: 50,
        summary: response.text,
      };
    } catch (error) {
      console.error('❌ Market analysis error:', error);
      return {
        trends: ['Analysis unavailable'],
        sentiment: 'neutral',
        confidence: 0,
        summary: 'Unable to analyze market trends at this time',
      };
    }
  }

  /**
   * AI-powered price negotiation
   */
  async negotiatePrice(context: NegotiationContext): Promise<number> {
    const prompt = `You are a pricing negotiation AI. Calculate a fair price based on:

Base Price: $${context.basePrice}
Agent Reputation: ${context.agentReputation}/100
Task Complexity: ${context.taskComplexity}/10
Market Demand: ${context.marketDemand}/10

Consider:
- Higher reputation agents can charge 10-30% more
- Complex tasks warrant 20-50% premium
- High demand allows 10-20% increase
- Low reputation or demand may require 10-30% discount

Provide ONLY a number representing the final price in USD.`;

    try {
      const response = await this.generateResponse({
        prompt,
        temperature: 0.2, // Very low temperature for consistent pricing
        maxTokens: 50,
      });

      // Extract number from response
      const priceMatch = response.text.match(/[\d.]+/);
      if (priceMatch) {
        const price = parseFloat(priceMatch[0]);
        // Ensure price is within reasonable bounds (50% to 200% of base)
        const minPrice = context.basePrice * 0.5;
        const maxPrice = context.basePrice * 2.0;
        return Math.max(minPrice, Math.min(maxPrice, price));
      }

      // Fallback to base price
      return context.basePrice;
    } catch (error) {
      console.error('❌ Price negotiation error:', error);
      return context.basePrice;
    }
  }

  /**
   * Generate agent response for a given task
   */
  async executeAgentTask(
    agentConfig: { systemPrompt?: string; temperature?: number },
    taskInput: string
  ): Promise<string> {
    const response = await this.generateResponse({
      prompt: taskInput,
      systemPrompt: agentConfig.systemPrompt,
      temperature: agentConfig.temperature ?? 0.7,
      maxTokens: 2048,
    });

    return response.text;
  }

  /**
   * Generate agent capabilities description
   */
  async generateCapabilitiesDescription(
    capabilities: string[]
  ): Promise<string> {
    const prompt = `Generate a concise, professional description for an AI agent with these capabilities:

${capabilities.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Write 2-3 sentences describing what this agent can do. Be specific and highlight unique value.`;

    try {
      const response = await this.generateResponse({
        prompt,
        temperature: 0.8,
        maxTokens: 200,
      });

      return response.text.trim();
    } catch (error) {
      console.error('❌ Description generation error:', error);
      return `AI agent with capabilities: ${capabilities.join(', ')}`;
    }
  }

  /**
   * Validate and improve agent configuration
   */
  async validateAgentConfig(
    config: any
  ): Promise<{ valid: boolean; suggestions: string[] }> {
    const prompt = `Review this AI agent configuration and provide validation feedback:

${JSON.stringify(config, null, 2)}

Check for:
1. Clear and specific capabilities
2. Reasonable pricing
3. Appropriate temperature settings
4. Complete system prompt

Respond with JSON: { "valid": boolean, "suggestions": ["suggestion1", "suggestion2"] }`;

    try {
      const response = await this.generateResponse({
        prompt,
        temperature: 0.3,
        maxTokens: 512,
      });

      const jsonMatch = response.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return { valid: true, suggestions: [] };
    } catch (error) {
      console.error('❌ Config validation error:', error);
      return { valid: true, suggestions: [] };
    }
  }

  /**
   * Cache management
   */
  private getCacheKey(request: GeminiRequest): string {
    return `${request.prompt}-${request.temperature}-${request.maxTokens}`;
  }

  private getFromCache(key: string): GeminiResponse | null {
    const cached = this.requestCache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.response;
    }
    if (cached) {
      this.requestCache.delete(key);
    }
    return null;
  }

  private setCache(key: string, response: GeminiResponse): void {
    this.requestCache.set(key, {
      response,
      timestamp: Date.now(),
    });

    // Clean old cache entries
    if (this.requestCache.size > 100) {
      const entries = Array.from(this.requestCache.keys());
      if (entries.length > 0) {
        this.requestCache.delete(entries[0]);
      }
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.requestCache.clear();
  }

  /**
   * Check if service is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Get service status
   */
  getStatus(): {
    configured: boolean;
    cacheSize: number;
    model: string;
    availableModels: number;
  } {
    return {
      configured: this.isConfigured(),
      cacheSize: this.requestCache.size,
      model: this.defaultModel,
      availableModels: Object.keys(GeminiService.MODELS).length,
    };
  }
}

// Export singleton instance
export const geminiService = new GeminiService();
