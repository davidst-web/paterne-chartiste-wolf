import { DetectedPattern } from '../lib/supabase';
import { TrendingUp, TrendingDown, Flag, Triangle, ChevronRight } from 'lucide-react';

interface PatternListProps {
  patterns: DetectedPattern[];
}

const patternIcons: Record<string, React.ReactNode> = {
  wolfe_wave: <TrendingUp size={18} className="text-amber-400" />,
  flag: <Flag size={18} className="text-purple-400" />,
  pennant: <Triangle size={18} className="text-purple-400" />,
  wedge_ascending: <TrendingUp size={18} className="text-cyan-400" />,
  wedge_descending: <TrendingDown size={18} className="text-cyan-400" />,
};

const patternNames: Record<string, string> = {
  wolfe_wave: 'Wolfe Wave',
  flag: 'Drapeau',
  pennant: 'Fanion',
  wedge_ascending: 'Biseau Ascendant',
  wedge_descending: 'Biseau Descendant',
};

const patternColors: Record<string, string> = {
  wolfe_wave: 'border-amber-500/50 bg-amber-500/10',
  flag: 'border-purple-500/50 bg-purple-500/10',
  pennant: 'border-purple-500/50 bg-purple-500/10',
  wedge_ascending: 'border-cyan-500/50 bg-cyan-500/10',
  wedge_descending: 'border-cyan-500/50 bg-cyan-500/10',
};

export function PatternList({ patterns }: PatternListProps) {
  const activePatterns = patterns.filter(p => p.status === 'active');

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-2xl h-fit max-h-[calc(100vh-200px)] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Patterns Détectés</h2>
        <span className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">
          {activePatterns.length}
        </span>
      </div>

      {activePatterns.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <TrendingUp className="w-8 h-8 text-slate-500" />
          </div>
          <p className="text-slate-400 text-sm mb-2">Aucun pattern détecté</p>
          <p className="text-slate-500 text-xs">Cliquez sur "Analyser les patterns" pour commencer</p>
        </div>
      ) : (
        <div className="space-y-3">
          {activePatterns.map((pattern) => (
            <div
              key={pattern.id}
              className={`border rounded-xl p-4 transition hover:scale-[1.02] cursor-pointer ${
                patternColors[pattern.pattern_type] || 'border-slate-600 bg-slate-700/50'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-slate-900/50 rounded-lg flex items-center justify-center">
                    {patternIcons[pattern.pattern_type]}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-sm">
                      {patternNames[pattern.pattern_type]}
                    </h3>
                    <p className="text-slate-400 text-xs">
                      {new Date(pattern.detection_time).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Confiance</div>
                    <div className="text-sm font-bold text-white">{pattern.confidence}%</div>
                  </div>
                </div>
              </div>

              {pattern.entry_price && (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-2 border-t border-slate-700/50">
                    <span className="text-slate-400">Entrée</span>
                    <span className="text-white font-mono font-medium">
                      ${pattern.entry_price.toFixed(2)}
                    </span>
                  </div>

                  {pattern.target_price && (
                    <div className="flex justify-between items-center py-2 border-t border-slate-700/50">
                      <span className="text-slate-400">Cible</span>
                      <span className="text-green-400 font-mono font-medium">
                        ${pattern.target_price.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {pattern.stop_loss && (
                    <div className="flex justify-between items-center py-2 border-t border-slate-700/50">
                      <span className="text-slate-400">Stop Loss</span>
                      <span className="text-red-400 font-mono font-medium">
                        ${pattern.stop_loss.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {pattern.target_price && pattern.entry_price && (
                    <div className="flex justify-between items-center py-2 border-t border-slate-700/50">
                      <span className="text-slate-400">Potentiel</span>
                      <span className="text-blue-400 font-mono font-medium">
                        {(((pattern.target_price - pattern.entry_price) / pattern.entry_price) * 100).toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
              )}

              {pattern.notes && (
                <div className="mt-3 pt-3 border-t border-slate-700/50">
                  <p className="text-xs text-slate-400 leading-relaxed">{pattern.notes}</p>
                </div>
              )}

              <div className="mt-3 flex items-center justify-end">
                <button className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition">
                  Voir détails
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
