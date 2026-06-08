import { useState } from 'react';
import { Lightbulb, X, ChevronDown, ChevronUp, ArrowRight, Sparkles, Trash2, Target } from 'lucide-react';

/**
 * ChangeInsights - A floating suggestions panel that shows what changed
 * between the previous and current resampling results.
 * 
 * It computes change metrics and displays them as friendly visual insights.
 */
const ChangeInsights = ({ changeInfo, onDismiss }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [prevChangeInfo, setPrevChangeInfo] = useState(changeInfo);

  if (changeInfo !== prevChangeInfo) {
    setPrevChangeInfo(changeInfo);
    if (changeInfo) {
      setIsCollapsed(false);
    }
  }

  if (!changeInfo || !changeInfo.hasChanges) return null;

  const { paramChanges, syntheticDelta, minorityDelta, majorityDelta, regionOfChange } = changeInfo;

  return (
    <div className="absolute top-3 right-3 z-20 w-72 pointer-events-auto"
         style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="bg-gradient-to-br from-violet-600/95 to-indigo-700/95 backdrop-blur-md 
                      rounded-xl shadow-2xl border border-white/20 overflow-hidden
                      transition-all duration-300 ease-out"
           style={{ 
             animation: 'slideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)' 
           }}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/15">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-full bg-amber-400/20 flex items-center justify-center">
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
            </div>
            <span className="text-white font-semibold text-sm tracking-tight">Change Insights</span>
          </div>
          <div className="flex items-center space-x-1">
            <button onClick={() => setIsCollapsed(!isCollapsed)}
                    className="p-1 rounded-md hover:bg-white/10 text-white/70 hover:text-white transition-colors">
              {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
            <button onClick={onDismiss}
                    className="p-1 rounded-md hover:bg-white/10 text-white/70 hover:text-white transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isCollapsed && (
          <div className="px-4 py-3 space-y-3">
            {/* Parameter that changed */}
            {paramChanges.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-medium text-indigo-200/80 uppercase tracking-wider">
                  Parameter Changed
                </div>
                {paramChanges.map((pc, i) => (
                  <div key={i} className="flex items-center space-x-2 bg-white/10 rounded-lg px-3 py-2">
                    <Target className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                    <div className="flex items-center space-x-1.5 text-xs text-white">
                      <span className="font-medium">{pc.label}</span>
                      <span className="text-white/50">:</span>
                      <span className="text-rose-300 line-through font-mono text-[11px]">{pc.oldValue}</span>
                      <ArrowRight className="w-3 h-3 text-white/40" />
                      <span className="text-emerald-300 font-mono text-[11px]">{pc.newValue}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Impact Summary */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-medium text-indigo-200/80 uppercase tracking-wider">
                Impact on Chart
              </div>
              
              <div className="grid grid-cols-1 gap-1.5">
                {/* Synthetic points change */}
                {syntheticDelta !== 0 && (
                  <div className="flex items-center space-x-2 bg-white/8 rounded-lg px-3 py-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-rose-300 flex-shrink-0" />
                    <span className="text-xs text-white/90">
                      <span className={`font-semibold ${syntheticDelta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {syntheticDelta > 0 ? '+' : ''}{syntheticDelta}
                      </span>
                      {' '}synthetic points
                    </span>
                  </div>
                )}

                {/* Minority count change */}
                {minorityDelta !== 0 && (
                  <div className="flex items-center space-x-2 bg-white/8 rounded-lg px-3 py-1.5">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-orange-400 flex-shrink-0" />
                    <span className="text-xs text-white/90">
                      Minority class: {' '}
                      <span className={`font-semibold ${minorityDelta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {minorityDelta > 0 ? '+' : ''}{minorityDelta}
                      </span>
                    </span>
                  </div>
                )}

                {/* Majority count change (for cleaning algorithms) */}
                {majorityDelta !== 0 && (
                  <div className="flex items-center space-x-2 bg-white/8 rounded-lg px-3 py-1.5">
                    <Trash2 className="w-3.5 h-3.5 text-blue-300 flex-shrink-0" />
                    <span className="text-xs text-white/90">
                      Majority class: {' '}
                      <span className={`font-semibold ${majorityDelta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {majorityDelta > 0 ? '+' : ''}{majorityDelta}
                      </span>
                    </span>
                  </div>
                )}

                {syntheticDelta === 0 && minorityDelta === 0 && majorityDelta === 0 && (
                  <div className="flex items-center space-x-2 bg-white/8 rounded-lg px-3 py-1.5">
                    <span className="text-xs text-white/60 italic">
                      No visible changes — try a bigger adjustment
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Where to look hint */}
            {regionOfChange && (
              <div className="bg-amber-400/15 border border-amber-400/20 rounded-lg px-3 py-2">
                <div className="text-[10px] font-medium text-amber-300/80 uppercase tracking-wider mb-1">
                  👁 Where to Look
                </div>
                <p className="text-[11px] text-amber-100/90 leading-relaxed">
                  {regionOfChange}
                </p>
              </div>
            )}

            {/* Legend for chart annotations */}
            <div className="border-t border-white/10 pt-2">
              <div className="text-[10px] text-white/40 flex items-center space-x-3">
                <span className="flex items-center space-x-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                  <span>New points</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-2 h-2 rounded-full bg-rose-400 inline-block"></span>
                  <span>Removed</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-0.5 border-t border-dashed border-amber-400 inline-block"></span>
                  <span>Region</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChangeInsights;
