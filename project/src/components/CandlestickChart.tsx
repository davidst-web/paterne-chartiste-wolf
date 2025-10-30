import { useEffect, useRef, useState } from 'react';
import { MarketData, DetectedPattern } from '../lib/supabase';

interface CandlestickChartProps {
  data: MarketData[];
  patterns: DetectedPattern[];
  onPatternDetected?: (pattern: Omit<DetectedPattern, 'id' | 'user_id' | 'created_at'>) => void;
}

export function CandlestickChart({ data, patterns, onPatternDetected }: CandlestickChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredCandle, setHoveredCandle] = useState<MarketData | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!canvasRef.current || data.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, right: 80, bottom: 40, left: 10 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const prices = data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;

    const priceToY = (price: number) => {
      return padding.top + chartHeight - ((price - minPrice) / priceRange) * chartHeight;
    };

    const candleWidth = Math.max(2, chartWidth / data.length - 2);
    const candleSpacing = chartWidth / data.length;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const price = maxPrice - (priceRange / 5) * i;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(price.toFixed(2), width - padding.right + 5, y + 4);
    }

    data.forEach((candle, i) => {
      const x = padding.left + i * candleSpacing + candleSpacing / 2;
      const openY = priceToY(candle.open);
      const closeY = priceToY(candle.close);
      const highY = priceToY(candle.high);
      const lowY = priceToY(candle.low);

      const isUp = candle.close >= candle.open;
      const color = isUp ? '#10b981' : '#ef4444';

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, highY);
      ctx.lineTo(x, lowY);
      ctx.stroke();

      ctx.fillStyle = color;
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.abs(closeY - openY) || 1;
      ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
    });

    patterns.forEach(pattern => {
      if (pattern.key_points && pattern.key_points.length > 1) {
        ctx.strokeStyle = pattern.pattern_type === 'wolfe_wave' ? '#f59e0b' :
                         pattern.pattern_type === 'flag' || pattern.pattern_type === 'pennant' ? '#8b5cf6' :
                         '#06b6d4';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);

        ctx.beginPath();
        pattern.key_points.forEach((point, idx) => {
          const dataIdx = data.findIndex(d => new Date(d.timestamp).getTime() >= new Date(point.time).getTime());
          if (dataIdx !== -1) {
            const x = padding.left + dataIdx * candleSpacing + candleSpacing / 2;
            const y = priceToY(point.price);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    if (hoveredCandle) {
      const dataIdx = data.indexOf(hoveredCandle);
      if (dataIdx !== -1) {
        const x = padding.left + dataIdx * candleSpacing + candleSpacing / 2;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, padding.top);
        ctx.lineTo(x, height - padding.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

  }, [data, patterns, hoveredCandle]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || data.length === 0) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setMousePos({ x: e.clientX, y: e.clientY });

    const padding = { left: 10, right: 80 };
    const chartWidth = rect.width - padding.left - padding.right;
    const candleSpacing = chartWidth / data.length;

    const index = Math.floor((x - padding.left) / candleSpacing);
    if (index >= 0 && index < data.length) {
      setHoveredCandle(data[index]);
    } else {
      setHoveredCandle(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredCandle(null);
  };

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />

      {hoveredCandle && (
        <div
          className="absolute z-10 bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl pointer-events-none"
          style={{
            left: `${mousePos.x + 10}px`,
            top: `${mousePos.y + 10}px`,
          }}
        >
          <div className="text-xs space-y-1">
            <div className="text-slate-400">
              {new Date(hoveredCandle.timestamp).toLocaleString('fr-FR')}
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              <span className="text-slate-400">O:</span>
              <span className="text-white font-mono">{hoveredCandle.open.toFixed(2)}</span>
              <span className="text-slate-400">H:</span>
              <span className="text-green-400 font-mono">{hoveredCandle.high.toFixed(2)}</span>
              <span className="text-slate-400">L:</span>
              <span className="text-red-400 font-mono">{hoveredCandle.low.toFixed(2)}</span>
              <span className="text-slate-400">C:</span>
              <span className="text-white font-mono">{hoveredCandle.close.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
