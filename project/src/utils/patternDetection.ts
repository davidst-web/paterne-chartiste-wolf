import { MarketData, PatternType } from '../lib/supabase';

interface Point {
  time: string;
  price: number;
  index: number;
}

interface PatternResult {
  pattern_type: PatternType;
  start_time: string;
  end_time: string;
  key_points: Array<{ time: string; price: number }>;
  confidence: number;
  entry_price?: number;
  target_price?: number;
  stop_loss?: number;
  notes: string;
}

function findPeaks(data: MarketData[], lookback: number = 5): Point[] {
  const peaks: Point[] = [];

  for (let i = lookback; i < data.length - lookback; i++) {
    let isPeak = true;
    for (let j = 1; j <= lookback; j++) {
      if (data[i].high <= data[i - j].high || data[i].high <= data[i + j].high) {
        isPeak = false;
        break;
      }
    }
    if (isPeak) {
      peaks.push({
        time: data[i].timestamp,
        price: data[i].high,
        index: i
      });
    }
  }

  return peaks;
}

function findTroughs(data: MarketData[], lookback: number = 5): Point[] {
  const troughs: Point[] = [];

  for (let i = lookback; i < data.length - lookback; i++) {
    let isTrough = true;
    for (let j = 1; j <= lookback; j++) {
      if (data[i].low >= data[i - j].low || data[i].low >= data[i + j].low) {
        isTrough = false;
        break;
      }
    }
    if (isTrough) {
      troughs.push({
        time: data[i].timestamp,
        price: data[i].low,
        index: i
      });
    }
  }

  return troughs;
}

export function detectWolfeWave(data: MarketData[]): PatternResult | null {
  if (data.length < 50) return null;

  const peaks = findPeaks(data);
  const troughs = findTroughs(data);

  if (peaks.length < 3 || troughs.length < 2) return null;

  const recentPeaks = peaks.slice(-3);
  const recentTroughs = troughs.slice(-2);

  const points = [
    recentTroughs[0],
    recentPeaks[0],
    recentTroughs[1],
    recentPeaks[1],
    recentPeaks[2]
  ].sort((a, b) => a.index - b.index);

  if (points.length !== 5) return null;

  const slope1to3 = (points[2].price - points[0].price) / (points[2].index - points[0].index);
  const slope2to4 = (points[3].price - points[1].price) / (points[3].index - points[1].index);

  const slopeDiff = Math.abs(slope1to3 - slope2to4);
  const avgSlope = (Math.abs(slope1to3) + Math.abs(slope2to4)) / 2;
  const confidence = Math.max(0, 100 - (slopeDiff / avgSlope) * 100);

  if (confidence < 60) return null;

  const targetSlope = (points[3].price - points[0].price) / (points[3].index - points[0].index);
  const projectedIndex = points[4].index + 10;
  const targetPrice = points[3].price + targetSlope * (projectedIndex - points[3].index);

  return {
    pattern_type: 'wolfe_wave',
    start_time: points[0].time,
    end_time: points[4].time,
    key_points: points.map(p => ({ time: p.time, price: p.price })),
    confidence: Math.round(confidence),
    entry_price: points[4].price,
    target_price: targetPrice,
    stop_loss: points[2].price,
    notes: 'Wolfe Wave détecté - Configuration 5 points avec convergence des lignes 1-3 et 2-4'
  };
}

export function detectFlag(data: MarketData[]): PatternResult | null {
  if (data.length < 30) return null;

  const recentData = data.slice(-30);
  const firstHalf = recentData.slice(0, 15);
  const secondHalf = recentData.slice(15);

  const firstTrend = (firstHalf[firstHalf.length - 1].close - firstHalf[0].close) / firstHalf[0].close;

  if (Math.abs(firstTrend) < 0.05) return null;

  const isBullish = firstTrend > 0;

  const highs = secondHalf.map(d => d.high);
  const lows = secondHalf.map(d => d.low);

  const avgHigh = highs.reduce((a, b) => a + b, 0) / highs.length;
  const avgLow = lows.reduce((a, b) => a + b, 0) / lows.length;

  const consolidationRange = (avgHigh - avgLow) / avgLow;

  if (consolidationRange > 0.03) return null;

  const highSlope = (highs[highs.length - 1] - highs[0]) / highs.length;
  const lowSlope = (lows[lows.length - 1] - lows[0]) / lows.length;

  const isParallel = Math.abs(Math.abs(highSlope) - Math.abs(lowSlope)) < (avgHigh * 0.001);
  const confidence = isParallel ? 85 : 70;

  const lastPrice = recentData[recentData.length - 1].close;
  const breakoutTarget = isBullish ? lastPrice * 1.05 : lastPrice * 0.95;
  const stopLoss = isBullish ? avgLow * 0.99 : avgHigh * 1.01;

  return {
    pattern_type: 'flag',
    start_time: recentData[0].timestamp,
    end_time: recentData[recentData.length - 1].timestamp,
    key_points: [
      { time: firstHalf[0].timestamp, price: firstHalf[0].close },
      { time: firstHalf[firstHalf.length - 1].timestamp, price: firstHalf[firstHalf.length - 1].close },
      { time: secondHalf[0].timestamp, price: secondHalf[0].high },
      { time: secondHalf[secondHalf.length - 1].timestamp, price: secondHalf[secondHalf.length - 1].high },
    ],
    confidence,
    entry_price: lastPrice,
    target_price: breakoutTarget,
    stop_loss: stopLoss,
    notes: `Drapeau ${isBullish ? 'haussier' : 'baissier'} - Zone de consolidation après forte tendance`
  };
}

export function detectPennant(data: MarketData[]): PatternResult | null {
  if (data.length < 30) return null;

  const recentData = data.slice(-30);
  const highs = recentData.map(d => d.high);
  const lows = recentData.map(d => d.low);

  const highSlope = (highs[highs.length - 1] - highs[0]) / highs.length;
  const lowSlope = (lows[lows.length - 1] - lows[0]) / lows.length;

  const isConverging = highSlope < 0 && lowSlope > 0;

  if (!isConverging) return null;

  const startRange = highs[0] - lows[0];
  const endRange = highs[highs.length - 1] - lows[lows.length - 1];
  const convergenceRatio = endRange / startRange;

  if (convergenceRatio > 0.5 || convergenceRatio < 0.1) return null;

  const confidence = Math.round(80 - convergenceRatio * 30);

  const lastPrice = recentData[recentData.length - 1].close;
  const apex = (highs[highs.length - 1] + lows[lows.length - 1]) / 2;
  const targetDistance = startRange;
  const breakoutTarget = apex + targetDistance;

  return {
    pattern_type: 'pennant',
    start_time: recentData[0].timestamp,
    end_time: recentData[recentData.length - 1].timestamp,
    key_points: [
      { time: recentData[0].timestamp, price: highs[0] },
      { time: recentData[0].timestamp, price: lows[0] },
      { time: recentData[recentData.length - 1].timestamp, price: highs[highs.length - 1] },
      { time: recentData[recentData.length - 1].timestamp, price: lows[lows.length - 1] },
    ],
    confidence,
    entry_price: lastPrice,
    target_price: breakoutTarget,
    stop_loss: lows[lows.length - 1] * 0.98,
    notes: 'Fanion détecté - Triangle de consolidation symétrique avec convergence'
  };
}

export function detectWedge(data: MarketData[]): PatternResult | null {
  if (data.length < 40) return null;

  const recentData = data.slice(-40);
  const highs = recentData.map(d => d.high);
  const lows = recentData.map(d => d.low);

  const highSlope = (highs[highs.length - 1] - highs[0]) / highs.length;
  const lowSlope = (lows[lows.length - 1] - lows[0]) / lows.length;

  const isAscending = highSlope > 0 && lowSlope > 0 && lowSlope > highSlope;
  const isDescending = highSlope < 0 && lowSlope < 0 && highSlope < lowSlope;

  if (!isAscending && !isDescending) return null;

  const startRange = highs[0] - lows[0];
  const endRange = highs[highs.length - 1] - lows[lows.length - 1];
  const convergenceRatio = endRange / startRange;

  if (convergenceRatio > 0.7 || convergenceRatio < 0.2) return null;

  const confidence = Math.round(75 + (1 - convergenceRatio) * 15);

  const lastPrice = recentData[recentData.length - 1].close;
  const avgRange = (startRange + endRange) / 2;

  const targetPrice = isAscending
    ? lows[lows.length - 1] - avgRange * 0.8
    : highs[highs.length - 1] + avgRange * 0.8;

  const stopLoss = isAscending
    ? highs[highs.length - 1] * 1.01
    : lows[lows.length - 1] * 0.99;

  return {
    pattern_type: isAscending ? 'wedge_ascending' : 'wedge_descending',
    start_time: recentData[0].timestamp,
    end_time: recentData[recentData.length - 1].timestamp,
    key_points: [
      { time: recentData[0].timestamp, price: highs[0] },
      { time: recentData[0].timestamp, price: lows[0] },
      { time: recentData[recentData.length - 1].timestamp, price: highs[highs.length - 1] },
      { time: recentData[recentData.length - 1].timestamp, price: lows[lows.length - 1] },
    ],
    confidence,
    entry_price: lastPrice,
    target_price: targetPrice,
    stop_loss: stopLoss,
    notes: `Biseau ${isAscending ? 'ascendant (baissier)' : 'descendant (haussier)'} - Configuration de retournement`
  };
}

export function detectAllPatterns(data: MarketData[]): PatternResult[] {
  const patterns: PatternResult[] = [];

  const wolfeWave = detectWolfeWave(data);
  if (wolfeWave) patterns.push(wolfeWave);

  const flag = detectFlag(data);
  if (flag) patterns.push(flag);

  const pennant = detectPennant(data);
  if (pennant) patterns.push(pennant);

  const wedge = detectWedge(data);
  if (wedge) patterns.push(wedge);

  return patterns;
}
