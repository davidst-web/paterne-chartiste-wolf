import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { CandlestickChart } from './CandlestickChart';
import { PatternList } from './PatternList';
import { MarketData, DetectedPattern } from '../lib/supabase';
import { analyzeMarketData, generateMockData, getUserPatterns } from '../services/patternService';
import { TrendingUp, LogOut, Activity, Search, Plus } from 'lucide-react';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const [marketData, setMarketData] = useState<MarketData[]>([]);
  const [patterns, setPatterns] = useState<DetectedPattern[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState('BTC/USD');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1h');
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const symbols = ['BTC/USD', 'ETH/USD', 'BNB/USD', 'SOL/USD', 'ADA/USD'];
  const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'];

  useEffect(() => {
    loadData();
  }, [selectedSymbol, selectedTimeframe, user]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = await generateMockData(selectedSymbol, selectedTimeframe);
      setMarketData(data);

      const userPatterns = await getUserPatterns(user.id);
      const filteredPatterns = userPatterns.filter(
        p => p.symbol === selectedSymbol && p.timeframe === selectedTimeframe
      );
      setPatterns(filteredPatterns);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!user) return;

    setAnalyzing(true);
    try {
      const newPatterns = await analyzeMarketData(selectedSymbol, selectedTimeframe, user.id);
      setPatterns(prev => [...newPatterns, ...prev]);
    } catch (error) {
      console.error('Error analyzing:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="bg-slate-900/50 border-b border-slate-700 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Trading Patterns</h1>
                <p className="text-xs text-slate-400">Analyse technique avancée</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-slate-400">Connecté en tant que</p>
                <p className="text-sm font-medium text-white">{user?.email}</p>
              </div>
              <button
                onClick={() => signOut()}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1 border border-slate-700">
              <Search size={16} className="text-slate-400 ml-2" />
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="bg-transparent text-white px-3 py-2 outline-none cursor-pointer"
              >
                {symbols.map(symbol => (
                  <option key={symbol} value={symbol} className="bg-slate-800">
                    {symbol}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700">
              {timeframes.map(tf => (
                <button
                  key={tf}
                  onClick={() => setSelectedTimeframe(tf)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                    selectedTimeframe === tf
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {analyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Analyse en cours...
              </>
            ) : (
              <>
                <Activity size={20} />
                Analyser les patterns
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">
                  Graphique {selectedSymbol}
                </h2>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  En temps réel
                </div>
              </div>

              {loading ? (
                <div className="h-[500px] flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-slate-400">Chargement des données...</p>
                  </div>
                </div>
              ) : (
                <div className="h-[500px]">
                  <CandlestickChart data={marketData} patterns={patterns} />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <PatternList patterns={patterns} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-slate-400 text-sm font-medium">Wolfe Waves</h3>
            </div>
            <p className="text-2xl font-bold text-white">
              {patterns.filter(p => p.pattern_type === 'wolfe_wave').length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Patterns actifs</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-slate-400 text-sm font-medium">Drapeaux</h3>
            </div>
            <p className="text-2xl font-bold text-white">
              {patterns.filter(p => p.pattern_type === 'flag' || p.pattern_type === 'pennant').length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Patterns actifs</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                <Plus className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="text-slate-400 text-sm font-medium">Biseaux</h3>
            </div>
            <p className="text-2xl font-bold text-white">
              {patterns.filter(p => p.pattern_type === 'wedge_ascending' || p.pattern_type === 'wedge_descending').length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Patterns actifs</p>
          </div>
        </div>
      </main>
    </div>
  );
}
