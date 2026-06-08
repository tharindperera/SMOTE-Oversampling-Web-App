import { useState, useMemo } from 'react';
import { Calculator, Info, Target } from 'lucide-react';

// --- DATASETS ---
// SMOTE-NC: 2 Continuous (X, Y), 1 Categorical (Shape)
const smoteNcData = [
  // Majority
  { id: 1, x: 2, y: 3, cat: 'Circle', class: 'maj' },
  { id: 2, x: 2.5, y: 5, cat: 'Square', class: 'maj' },
  { id: 3, x: 3, y: 2, cat: 'Circle', class: 'maj' },
  { id: 4, x: 4, y: 4.5, cat: 'Triangle', class: 'maj' },
  { id: 5, x: 5, y: 7, cat: 'Square', class: 'maj' },
  // Minority
  { id: 6, x: 6, y: 3, cat: 'Circle', class: 'min' },
  { id: 7, x: 7, y: 5, cat: 'Square', class: 'min' },
  { id: 8, x: 8, y: 4, cat: 'Triangle', class: 'min' },
  { id: 9, x: 8.5, y: 6, cat: 'Circle', class: 'min' },
  { id: 10, x: 7.5, y: 7, cat: 'Square', class: 'min' },
];

// SMOTE-N: 3 Categorical Features (Dept, Role, City)
const smoteNData = [
  { id: 1, f1: 'Tech', f2: 'Junior', f3: 'NYC', class: 'maj' },
  { id: 2, f1: 'Tech', f2: 'Senior', f3: 'NYC', class: 'maj' },
  { id: 3, f1: 'Sales', f2: 'Junior', f3: 'SFO', class: 'maj' },
  { id: 4, f1: 'Sales', f2: 'Senior', f3: 'SFO', class: 'maj' },
  { id: 5, f1: 'HR', f2: 'Junior', f3: 'CHI', class: 'maj' },
  { id: 6, f1: 'Tech', f2: 'Junior', f3: 'SFO', class: 'min' },
  { id: 7, f1: 'Tech', f2: 'Senior', f3: 'CHI', class: 'min' },
  { id: 8, f1: 'Sales', f2: 'Senior', f3: 'NYC', class: 'min' },
  { id: 9, f1: 'HR', f2: 'Senior', f3: 'SFO', class: 'min' },
  { id: 10, f1: 'Tech', f2: 'Senior', f3: 'NYC', class: 'min' },
];

// --- MATH HELPERS ---
const getStdDev = (arr) => {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return Math.sqrt(arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length);
};

export default function SmoteNCSimulator() {
  const [mode, setMode] = useState('NC'); // 'NC' or 'N'
  const [kNeighbors, setKNeighbors] = useState(3);
  
  // Selection state
  const minNcIds = smoteNcData.filter(d => d.class === 'min').map(d => d.id);
  const minNIds = smoteNData.filter(d => d.class === 'min').map(d => d.id);
  const [targetNcId, setTargetNcId] = useState(minNcIds[0]);
  const [targetNId, setTargetNId] = useState(minNIds[0]);

  // --- SMOTE-NC CALCULATIONS ---
  const ncCalculations = useMemo(() => {
    // 1. Calculate Std Dev of continuous features for minority class
    const minPoints = smoteNcData.filter(p => p.class === 'min');
    const stdX = getStdDev(minPoints.map(p => p.x));
    const stdY = getStdDev(minPoints.map(p => p.y));
    
    // 2. Median of Std Devs (Since there are 2, median is their average)
    const medianStd = (stdX + stdY) / 2;
    const catPenalty = Math.pow(medianStd, 2); // Squared penalty for formula

    // 3. Find distances from target to all OTHER minority points
    const target = smoteNcData.find(p => p.id === targetNcId);
    let neighbors = minPoints.filter(p => p.id !== targetNcId).map(p => {
      const euclidSq = Math.pow(target.x - p.x, 2) + Math.pow(target.y - p.y, 2);
      const isMismatch = target.cat !== p.cat;
      const penalty = isMismatch ? catPenalty : 0;
      const totalDist = Math.sqrt(euclidSq + penalty);
      return { ...p, euclidSq, isMismatch, penalty, totalDist };
    });

    neighbors.sort((a, b) => a.totalDist - b.totalDist);
    const topK = neighbors.slice(0, kNeighbors);

    return { stdX, stdY, medianStd, catPenalty, target, neighbors, topK };
  }, [targetNcId, kNeighbors]);

  // --- SMOTE-N CALCULATIONS (VDM) ---
  const nCalculations = useMemo(() => {
    // 1. Calculate Probabilities for Value Difference Metric (VDM)
    // Formula: sum(|P(class | feature = v1) - P(class | feature = v2)|)
    const getProb = (feature, value, targetClass) => {
      const subset = smoteNData.filter(d => d[feature] === value);
      if (subset.length === 0) return 0;
      const matchClass = subset.filter(d => d.class === targetClass).length;
      return matchClass / subset.length;
    };

    const calcVDM = (feat, val1, val2) => {
      if (val1 === val2) return 0;
      const pMaj1 = getProb(feat, val1, 'maj');
      const pMin1 = getProb(feat, val1, 'min');
      const pMaj2 = getProb(feat, val2, 'maj');
      const pMin2 = getProb(feat, val2, 'min');
      // L1 Norm for VDM
      return Math.abs(pMaj1 - pMaj2) + Math.abs(pMin1 - pMin2);
    };

    const target = smoteNData.find(p => p.id === targetNId);
    const minPoints = smoteNData.filter(p => p.class === 'min');
    
    let neighbors = minPoints.filter(p => p.id !== targetNId).map(p => {
      const distF1 = calcVDM('f1', target.f1, p.f1);
      const distF2 = calcVDM('f2', target.f2, p.f2);
      const distF3 = calcVDM('f3', target.f3, p.f3);
      
      // Total VDM distance can use magnitude (Euclidean-like L2) or Manhattan L1
      // Original SMOTE-N uses L2 norm for the sum of categorical distances
      const totalDist = Math.sqrt(Math.pow(distF1, 2) + Math.pow(distF2, 2) + Math.pow(distF3, 2));
      
      return { ...p, distF1, distF2, distF3, totalDist };
    });

    neighbors.sort((a, b) => a.totalDist - b.totalDist);
    const topK = neighbors.slice(0, kNeighbors);

    return { target, neighbors, topK, calcVDM };
  }, [targetNId, kNeighbors]);

  // SVG Helpers
  const scale = 40;
  const getX = (x) => (x * scale) + 20;
  const getY = (y) => 350 - (y * scale) - 20;

  const renderShape = (type, cx, cy, fill, stroke) => {
    if (type === 'Circle') return <circle cx={cx} cy={cy} r="6" fill={fill} stroke={stroke} strokeWidth="2" />;
    if (type === 'Square') return <rect x={cx-5} y={cy-5} width="10" height="10" fill={fill} stroke={stroke} strokeWidth="2" />;
    if (type === 'Triangle') return <polygon points={`${cx},${cy-6} ${cx-6},${cy+6} ${cx+6},${cy+6}`} fill={fill} stroke={stroke} strokeWidth="2" />;
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 text-slate-800 font-sans p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-7xl flex flex-col gap-6">
        
        {/* Header & Controls */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">SMOTE-NC & SMOTE-N</h1>
            <p className="text-slate-500 mt-1">Understanding distance metrics for categorical data in synthetic sampling.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 bg-slate-100 p-2 rounded-xl">
            <button 
              onClick={() => setMode('NC')}
              className={`px-6 py-2.5 rounded-lg font-bold transition-all shadow-sm ${mode === 'NC' ? 'bg-indigo-600 text-white shadow-indigo-200' : 'bg-transparent text-slate-600 hover:bg-slate-200'}`}
            >
              SMOTE-NC (Mixed Data)
            </button>
            <button 
              onClick={() => setMode('N')}
              className={`px-6 py-2.5 rounded-lg font-bold transition-all shadow-sm ${mode === 'N' ? 'bg-emerald-600 text-white shadow-emerald-200' : 'bg-transparent text-slate-600 hover:bg-slate-200'}`}
            >
              SMOTE-N (Pure Categorical)
            </button>
          </div>
        </div>

        {/* Dynamic Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          
          {/* LEFT: VISUALIZATION */}
          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-slate-900 text-white p-4 border-b border-slate-800 flex justify-between items-center">
              <h2 className="font-bold flex items-center gap-2">
                <Target size={18} className={mode === 'NC' ? "text-indigo-400" : "text-emerald-400"} /> 
                {mode === 'NC' ? 'Feature Space Visualization' : 'Categorical Distance Network'}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-300">K = {kNeighbors}</span>
                <input 
                  type="range" min="1" max={mode === 'NC' ? minNcIds.length - 1 : minNIds.length - 1} 
                  value={kNeighbors} 
                  onChange={(e) => setKNeighbors(parseInt(e.target.value))}
                  className={`w-24 h-1.5 rounded-lg appearance-none cursor-pointer ${mode === 'NC' ? 'bg-indigo-900 accent-indigo-400' : 'bg-emerald-900 accent-emerald-400'}`}
                />
              </div>
            </div>

            {/* Render SMOTE-NC Visualization */}
            {mode === 'NC' && (
              <div className="flex-grow p-6 flex flex-col items-center justify-center bg-slate-50 relative min-h-[400px]">
                <svg width="400" height="350" className="bg-white border border-slate-200 rounded-xl shadow-inner">
                  {/* Grid */}
                  {Array.from({ length: 11 }).map((_, i) => (
                    <g key={`grid-${i}`}>
                      <line x1={getX(i)} y1={0} x2={getX(i)} y2={350} stroke="#f1f5f9" strokeWidth="1" />
                      <line x1={0} y1={getY(i)} x2={400} y2={getY(i)} stroke="#f1f5f9" strokeWidth="1" />
                    </g>
                  ))}

                  {/* Lines to K-Nearest */}
                  {ncCalculations.topK.map(n => (
                    <line 
                      key={`line-${n.id}`}
                      x1={getX(ncCalculations.target.x)} y1={getY(ncCalculations.target.y)}
                      x2={getX(n.x)} y2={getY(n.y)}
                      stroke="#818cf8" strokeWidth="2" strokeDasharray="5 5" opacity="0.6"
                    />
                  ))}

                  {/* Points */}
                  {smoteNcData.map(pt => {
                    const cx = getX(pt.x);
                    const cy = getY(pt.y);
                    const isTarget = pt.id === targetNcId;
                    const isNeighbor = ncCalculations.topK.some(n => n.id === pt.id);
                    
                    let fill = pt.class === 'maj' ? '#93c5fd' : '#fdba74';
                    let stroke = pt.class === 'maj' ? '#3b82f6' : '#f97316';
                    
                    if (isTarget) { fill = '#f97316'; stroke = '#0f172a'; }
                    if (isNeighbor) { stroke = '#4f46e5'; }

                    return (
                      <g key={pt.id} onClick={() => pt.class === 'min' && setTargetNcId(pt.id)} className={pt.class === 'min' ? 'cursor-pointer' : ''}>
                        {isTarget && <circle cx={cx} cy={cy} r="12" fill="none" stroke="#0f172a" strokeWidth="1" strokeDasharray="2 2" className="animate-spin-slow" />}
                        {renderShape(pt.cat, cx, cy, fill, stroke)}
                        {/* Interactive invisible hit area */}
                        {pt.class === 'min' && <circle cx={cx} cy={cy} r="15" fill="transparent" />}
                      </g>
                    );
                  })}
                </svg>
                
                <div className="w-full max-w-[400px] mt-4 flex gap-4 justify-center text-xs">
                  <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-300 border border-blue-500"></div> Majority</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 bg-orange-300 border border-orange-500"></div> Minority</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 bg-orange-500 border border-slate-900"></div> Target (Click others)</div>
                </div>
              </div>
            )}

            {/* Render SMOTE-N Visualization */}
            {mode === 'N' && (
              <div className="flex-grow p-6 bg-slate-50 relative flex flex-col items-center min-h-[400px]">
                 <p className="text-sm text-slate-500 mb-4 text-center">In pure categorical data, there is no spatial plane. Distance is network-based.</p>
                 
                 <div className="w-full flex justify-center mb-8 relative">
                   {/* Target Card */}
                   <div className="bg-emerald-600 text-white p-4 rounded-xl shadow-lg border-2 border-emerald-900 w-64 relative z-10 text-center cursor-pointer">
                      <div className="text-xs font-bold text-emerald-200 uppercase tracking-wider mb-2">Target Node (Click to change)</div>
                      <div className="font-mono text-sm space-y-1">
                        <div>Dept: <span className="font-bold text-white bg-emerald-700 px-1 rounded">{nCalculations.target.f1}</span></div>
                        <div>Role: <span className="font-bold text-white bg-emerald-700 px-1 rounded">{nCalculations.target.f2}</span></div>
                        <div>City: <span className="font-bold text-white bg-emerald-700 px-1 rounded">{nCalculations.target.f3}</span></div>
                      </div>
                   </div>
                 </div>

                 {/* K-Nearest Cards */}
                 <div className="w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-xs font-bold border border-slate-200">
                      Top {kNeighbors} Nearest Neighbors
                    </div>
                    <div className="flex flex-wrap justify-center gap-4 mt-2">
                      {nCalculations.topK.map((n, idx) => (
                        <div key={n.id} onClick={() => setTargetNId(n.id)} className="bg-orange-50 hover:bg-orange-100 transition-colors border border-orange-200 p-3 rounded-lg w-48 cursor-pointer relative">
                          <div className="absolute -top-2 -right-2 bg-emerald-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{idx + 1}</div>
                          <div className="text-xs text-orange-800 font-semibold mb-2 border-b border-orange-200 pb-1 flex justify-between">
                            <span>Neighbor</span>
                            <span className="font-mono text-emerald-600 font-bold">D: {n.totalDist.toFixed(2)}</span>
                          </div>
                          <div className="font-mono text-xs space-y-1 text-slate-700">
                            <div className={n.f1 === nCalculations.target.f1 ? 'opacity-50' : 'font-bold text-red-600'}>Dept: {n.f1}</div>
                            <div className={n.f2 === nCalculations.target.f2 ? 'opacity-50' : 'font-bold text-red-600'}>Role: {n.f2}</div>
                            <div className={n.f3 === nCalculations.target.f3 ? 'opacity-50' : 'font-bold text-red-600'}>City: {n.f3}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                 </div>
              </div>
            )}
          </div>

          {/* RIGHT: MATH BREAKDOWN */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[600px] overflow-hidden">
            <div className={`p-4 border-b flex items-center gap-2 ${mode === 'NC' ? 'bg-indigo-50 border-indigo-100 text-indigo-900' : 'bg-emerald-50 border-emerald-100 text-emerald-900'}`}>
              <Calculator size={18} />
              <h2 className="font-bold">{mode === 'NC' ? 'SMOTE-NC Penalty Math' : 'Value Difference Metric (VDM)'}</h2>
            </div>
            
            <div className="p-5 overflow-y-auto flex-grow text-sm text-slate-700 space-y-6">
              
              {/* SMOTE-NC MATH PANEL */}
              {mode === 'NC' && (
                <>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">1. Continuous Penalty Factor</h3>
                    <p className="mb-2 text-xs">SMOTE-NC calculates a constant penalty based on the variance of the continuous features in the minority class.</p>
                    <ul className="font-mono text-xs space-y-1 bg-white p-2 rounded border border-slate-100">
                      <li>Std Dev (X axis) = {ncCalculations.stdX.toFixed(3)}</li>
                      <li>Std Dev (Y axis) = {ncCalculations.stdY.toFixed(3)}</li>
                      <li className="font-bold text-indigo-700 pt-1 mt-1 border-t border-slate-100">
                        Median Std Dev (Penalty) = {ncCalculations.medianStd.toFixed(3)}
                      </li>
                      <li className="text-slate-500">Squared for formula = {ncCalculations.catPenalty.toFixed(3)}</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">2. Distance to Nearest Neighbor</h3>
                    {ncCalculations.topK.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span>Target Shape: <strong className="bg-orange-100 px-1 rounded">{ncCalculations.target.cat}</strong></span>
                          <span>Neighbor Shape: <strong className="bg-orange-100 px-1 rounded">{ncCalculations.topK[0].cat}</strong></span>
                        </div>
                        
                        <div className="bg-indigo-900 text-indigo-100 p-3 rounded-lg font-mono text-xs">
                          <div><span className="text-indigo-300">D</span> = √ [ (ΔX)² + (ΔY)² + {ncCalculations.topK[0].isMismatch ? <span className="text-rose-400 font-bold">Penalty</span> : <span className="text-emerald-400 font-bold">0</span>} ]</div>
                          <div className="mt-2 text-white">
                            = √ [ ({ncCalculations.target.x} - {ncCalculations.topK[0].x})² + ({ncCalculations.target.y} - {ncCalculations.topK[0].y})² + {ncCalculations.topK[0].isMismatch ? ncCalculations.catPenalty.toFixed(3) : 0} ]
                          </div>
                          <div className="mt-1 font-bold text-emerald-400 border-t border-indigo-700 pt-1">
                            = {ncCalculations.topK[0].totalDist.toFixed(4)}
                          </div>
                        </div>
                        
                        {ncCalculations.topK[0].isMismatch && (
                          <div className="text-xs text-rose-600 flex gap-1 items-start bg-rose-50 p-2 rounded">
                            <Info size={14} className="shrink-0 mt-0.5" />
                            Because the shapes differ, the Euclidean distance is artificially inflated by the penalty, pushing dissimilar categorical points further away!
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* SMOTE-N MATH PANEL */}
              {mode === 'N' && (
                <>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">1. VDM Explanation</h3>
                    <p className="text-xs leading-relaxed">
                      Instead of arbitrary penalties, SMOTE-N looks at the whole dataset. The distance between two categories (e.g., 'Tech' vs 'HR') is based on how often they correlate with the Majority vs Minority classes. If 'Tech' and 'Sales' both heavily imply 'Majority', their VDM distance is small.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">2. Distance to Nearest Neighbor</h3>
                    {nCalculations.topK.length > 0 && (
                      <div className="space-y-4">
                        <div className="font-mono text-[10px] sm:text-xs space-y-2">
                          
                          {/* Feature 1 Breakdown */}
                          <div className="bg-white p-2 rounded border border-slate-200">
                            <div className="font-bold text-emerald-700 mb-1 flex justify-between">
                              <span>F1 (Dept): {nCalculations.target.f1} vs {nCalculations.topK[0].f1}</span>
                              <span>VDM = {nCalculations.topK[0].distF1.toFixed(2)}</span>
                            </div>
                            {nCalculations.target.f1 === nCalculations.topK[0].f1 ? (
                              <span className="text-slate-400">Match (Distance = 0)</span>
                            ) : (
                              <div className="text-slate-500">
                                | P(maj|{nCalculations.target.f1}) - P(maj|{nCalculations.topK[0].f1}) | + <br/>
                                | P(min|{nCalculations.target.f1}) - P(min|{nCalculations.topK[0].f1}) |
                              </div>
                            )}
                          </div>

                          {/* Feature 2 Breakdown */}
                          <div className="bg-white p-2 rounded border border-slate-200">
                            <div className="font-bold text-emerald-700 mb-1 flex justify-between">
                              <span>F2 (Role): {nCalculations.target.f2} vs {nCalculations.topK[0].f2}</span>
                              <span>VDM = {nCalculations.topK[0].distF2.toFixed(2)}</span>
                            </div>
                            {nCalculations.target.f2 === nCalculations.topK[0].f2 ? (
                              <span className="text-slate-400">Match (Distance = 0)</span>
                            ) : (
                              <div className="text-slate-500">
                                | P(maj|{nCalculations.target.f2}) - P(maj|{nCalculations.topK[0].f2}) | ...
                              </div>
                            )}
                          </div>

                        </div>

                        {/* Total Dist */}
                        <div className="bg-emerald-900 text-emerald-100 p-3 rounded-lg font-mono text-xs">
                           <div><span className="text-emerald-300">Total Distance (L2)</span></div>
                           <div className="mt-2 text-white">
                             = √ [ VDM(F1)² + VDM(F2)² + VDM(F3)² ]
                           </div>
                           <div className="mt-1 font-bold text-emerald-400 border-t border-emerald-700 pt-1">
                             = {nCalculations.topK[0].totalDist.toFixed(4)}
                           </div>
                        </div>

                      </div>
                    )}
                  </div>
                </>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
