export type ContentType = 'movie' | 'series' | 'short' | 'documentary'
  | 'natok' | 'telefilm' | 'music' | 'sports' | 'reels';

export interface Genre {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

export interface Content {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  /** Missing until migration 011 has run */
  title_en?: string | null;
  description_en?: string | null;
  content_type: ContentType;
  thumbnail_url: string | null;
  poster_url: string | null;
  video_url: string | null;
  trailer_url: string | null;
  duration_minutes: number | null;
  release_year: number | null;
  rating: string | null;
  imdb_rating: number | null;
  is_premium: boolean;
  is_featured: boolean;
  is_trending: boolean;
  view_count: number;
  genre_id: string | null;
  created_at?: string;
  genres?: Genre;
}

export interface Season {
  id: string;
  content_id: string;
  season_number: number;
  title: string | null;
}

export interface Episode {
  id: string;
  season_id: string;
  episode_number: number;
  title: string;
  description: string | null;
  title_en?: string | null;
  description_en?: string | null;
  thumbnail_url: string | null;
  video_url: string | null;
  duration_minutes: number | null;
}

export type ArtistJob = 'actor' | 'voice' | 'host' | 'narrator' | 'singer' | 'composer'
  | 'director' | 'writer' | 'cinematographer' | 'producer';

/** Anyone credited on a title, in front of the camera or behind it. */
export interface Artist {
  id: string;
  name: string;
  image_url: string | null;
  role: string | null;
  /** The rest is missing until migration 013 has run */
  slug?: string;
  name_en?: string | null;
  bio?: string | null;
  bio_en?: string | null;
}

/** One thing an artist did on a title. */
export interface Credit {
  content_id: string;
  cast_id: string;
  character_name: string | null;
  character_name_en?: string | null;
  job?: ArtistJob;
  sort_order?: number;
}

export interface Director {
  id: string;
  name: string;
  image_url: string | null;
  bio: string | null;
}

export interface ContentWithRelations extends Content {
  seasons?: (Season & { episodes?: Episode[] })[];
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  subscription_status: string;
  subscription_plan: string | null;
  subscription_start: string | null;
  subscription_end: string | null;
}

export interface WatchlistItem {
  id: string;
  content: Content;
  created_at: string;
}

export interface WatchHistoryItem {
  id: string;
  content: Content;
  episode_id: string | null;
  progress_seconds: number;
  completed: boolean;
  last_watched: string;
}

export interface Review {
  id: string;
  user_id: string;
  content_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles?: Profile;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_monthly: number;
  price_yearly: number | null;
  features: string[];
  is_popular: boolean;
}

export interface TVChannelCategory {
  id: string;
  name: string;
  name_bn: string;
  slug: string;
  icon: string | null;
  sort_order: number;
}

export interface TVChannel {
  id: string;
  name: string;
  name_bn: string;
  slug: string;
  logo_url: string | null;
  stream_url: string | null;
  category_id: string;
  is_premium: boolean;
  is_featured: boolean;
  sort_order: number;
  country: string;
  language: string;
  category?: TVChannelCategory;
}

export interface ContentCategory {
  id: string;
  name: string;
  name_bn: string;
  slug: string;
  description: string | null;
  description_bn: string | null;
  icon: string | null;
  image_url: string | null;
  sort_order: number;
}

export interface Payment {
  id: string;
  user_id: string | null;
  provider: 'eps' | 'wallet';
  mode: 'sandbox' | 'live' | null;
  plan_slug: string;
  billing: 'monthly' | 'yearly';
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'review';
  merchant_transaction_id: string | null;
  gateway_transaction_id: string | null;
  payment_method: string | null;
  created_at: string;
  paid_at: string | null;
}
