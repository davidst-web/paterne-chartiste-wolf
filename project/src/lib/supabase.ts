import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type MarketData = {
  id: string;
  symbol: string;
  timeframe: string;
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  created_at: string;
};

export type PatternType = 'wolfe_wave' | 'flag' | 'pennant' | 'wedge_ascending' | 'wedge_descending';

export type DetectedPattern = {
  id: string;
  user_id: string;
  symbol: string;
  pattern_type: PatternType;
  timeframe: string;
  detection_time: string;
  start_time: string;
  end_time: string;
  key_points: Array<{ time: string; price: number }>;
  confidence: number;
  status: 'active' | 'completed' | 'invalidated';
  entry_price?: number;
  target_price?: number;
  stop_loss?: number;
  notes?: string;
  created_at: string;
};

export type Watchlist = {
  id: string;
  user_id: string;
  symbol: string;
  timeframes: string[];
  pattern_filters: PatternType[];
  created_at: string;
};
