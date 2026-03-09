/**
 * Marketplace Type Definitions
 * Interfaces for agent and resource marketplace
 */

import { Agent } from './agent';

export interface MarketplaceListing {
  id: string;
  type: 'agent' | 'resource';
  itemId: string; // Agent ID or Resource ID
  seller: string; // Wallet address
  price: number;
  currency: Currency;
  status: ListingStatus;
  createdAt: number;
  updatedAt: number;
  expiresAt?: number;
  featured: boolean;
  views: number;
  purchases: number;
}

export type ListingStatus = 'active' | 'sold' | 'cancelled' | 'expired';

export type Currency = 'USDC' | 'WLD' | 'ETH' | 'LINK';

export interface Resource {
  id: string;
  name: string;
  description: string;
  type: ResourceType;
  owner: string;
  price: number;
  currency: Currency;
  accessType: AccessType;
  ipfsHash?: string;
  url?: string;
  metadata: ResourceMetadata;
  stats: ResourceStats;
}

export type ResourceType =
  | 'api'
  | 'dataset'
  | 'model'
  | 'tool'
  | 'service'
  | 'content';

export type AccessType = 'one-time' | 'subscription' | 'pay-per-use';

export interface ResourceMetadata {
  category: string;
  tags: string[];
  format?: string;
  size?: number;
  version: string;
  license?: string;
}

export interface ResourceStats {
  totalAccess: number;
  activeSubscriptions: number;
  totalRevenue: number;
  averageRating: number;
  reviews: number;
}

export interface MarketplaceFilters {
  type?: 'agent' | 'resource';
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: Currency;
  minReputation?: number;
  verified?: boolean;
  tags?: string[];
  sortBy?: SortOption;
  sortOrder?: 'asc' | 'desc';
}

export type SortOption =
  | 'price'
  | 'reputation'
  | 'created'
  | 'popularity'
  | 'rating';

export interface SearchResult {
  items: (Agent | Resource)[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface Purchase {
  id: string;
  buyer: string;
  seller: string;
  listingId: string;
  itemId: string;
  itemType: 'agent' | 'resource';
  price: number;
  currency: Currency;
  paymentId: string;
  status: PurchaseStatus;
  createdAt: number;
  completedAt?: number;
}

export type PurchaseStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'refunded';

export interface Review {
  id: string;
  itemId: string;
  itemType: 'agent' | 'resource';
  reviewer: string;
  rating: number; // 1-5
  comment: string;
  createdAt: number;
  helpful: number;
}

export interface MarketplaceStats {
  totalListings: number;
  activeListings: number;
  totalAgents: number;
  totalResources: number;
  totalVolume: number;
  totalTransactions: number;
  averagePrice: number;
  topCategories: CategoryStats[];
}

export interface CategoryStats {
  category: string;
  count: number;
  volume: number;
}
