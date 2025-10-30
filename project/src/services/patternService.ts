import { supabase, MarketData, DetectedPattern } from '../lib/supabase';
import { detectAllPatterns } from '../utils/patternDetection';

export async function generateMockData(symbol: string, timeframe: string, count: number = 100): Promise<MarketData[]> {
  const data: MarketData[] = [];
  const now = Date.now();
  let basePrice = 50000;

  const timeframeMs: Record<string, number> = {
    '1m': 60 * 1000,
    '5m': 5 * 60 * 1000,
    '15m': 15 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '4h': 4 * 60 * 60 * 1000,
    '1d': 24 * 60 * 60 * 1000,
  };

  const interval = timeframeMs[timeframe] || timeframeMs['1h'];

  for (let i = count; i > 0; i--) {
    const timestamp = new Date(now - i * interval).toISOString();

    const trend = Math.sin(i / 10) * 0.02;
    const volatility = Math.random() * 0.01;

    const open = basePrice;
    const direction = Math.random() > 0.5 ? 1 : -1;
    const change = basePrice * (trend + volatility * direction);
    const close = open + change;

    const high = Math.max(open, close) + Math.random() * basePrice * 0.005;
    const low = Math.min(open, close) - Math.random() * basePrice * 0.005;
    const volume = Math.random() * 1000 + 500;

    data.push({
      id: crypto.randomUUID(),
      symbol,
      timeframe,
      timestamp,
      open,
      high,
      low,
      close,
      volume,
      created_at: new Date().toISOString(),
    });

    basePrice = close;
  }

  return data;
}

export async function analyzeMarketData(
  symbol: string,
  timeframe: string,
  userId: string
): Promise<DetectedPattern[]> {
  let marketData = await generateMockData(symbol, timeframe);

  const detectedPatterns = detectAllPatterns(marketData);

  const patternsToSave = detectedPatterns.map(pattern => ({
    user_id: userId,
    symbol,
    timeframe,
    ...pattern,
  }));

  const savedPatterns: DetectedPattern[] = [];

  for (const pattern of patternsToSave) {
    const { data, error } = await supabase
      .from('detected_patterns')
      .insert(pattern)
      .select()
      .maybeSingle();

    if (!error && data) {
      savedPatterns.push(data);
    }
  }

  return savedPatterns;
}

export async function getUserPatterns(userId: string): Promise<DetectedPattern[]> {
  const { data, error } = await supabase
    .from('detected_patterns')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('detection_time', { ascending: false });

  if (error) {
    console.error('Error fetching patterns:', error);
    return [];
  }

  return data || [];
}

export async function updatePatternStatus(
  patternId: string,
  status: 'active' | 'completed' | 'invalidated'
): Promise<void> {
  const { error } = await supabase
    .from('detected_patterns')
    .update({ status })
    .eq('id', patternId);

  if (error) {
    console.error('Error updating pattern:', error);
    throw error;
  }
}

export async function addToWatchlist(
  userId: string,
  symbol: string,
  timeframes: string[],
  patternFilters: string[]
): Promise<void> {
  const { error } = await supabase
    .from('user_watchlists')
    .insert({
      user_id: userId,
      symbol,
      timeframes,
      pattern_filters: patternFilters,
    });

  if (error) {
    console.error('Error adding to watchlist:', error);
    throw error;
  }
}

export async function getUserWatchlist(userId: string) {
  const { data, error } = await supabase
    .from('user_watchlists')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching watchlist:', error);
    return [];
  }

  return data || [];
}
