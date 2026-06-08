import { useState, useMemo } from 'react';
import { Settings2, RefreshCw, Play, Info, AlertTriangle } from 'lucide-react';

// Custom dataset to highlight ADASYN's behavior
const initialDataset = [
  // --- Majority Class (Left Cluster) ---
  { id: 1, x: 2, y: 3, type: 'majority' },
  { id: 2, x: 2, y: 6, type: 'majority' },
  { id: 3, x: 3, y: 2, type: 'majority' },
  { id: 4, x: 3, y: 4.5, type: 'majority' },
  { id: 5, x: 3, y: 7, type: 'majority' },
  { id: 6, x: 4, y: 3.5, type: 'majority' },
  { id: 7, x: 4, y: 6.5, type: 'majority' },
  { id: 8, x: 5, y: 5, type: 'majority' }, // Pushing boundary
  { id: 9, x: 5.5, y: 3, type: 'majority' },
  { id: 10, x: 5.5, y: 7, type: 'majority' },

  // --- Minority Class ---
  // Safe region (Deep right)
  { id: 11, x: 8.5, y: 3, type: 'minority' },
  { id: 12, x: 8.5, y: 7, type: 'minority' },
  { id: 13, x: 9.5, y: 5, type: 'minority' },

  // Boundary region (Mixed with majority)
  { id: 14, x: 6.5, y: 4, type: 'minority' },
  { id: 15, x: 6.5, y: 6, type: 'minority' },

  // Noise/Outlier (Deep inside majority cluster - ADASYN's known weakness)
  { id: 16, x: 3.5, y: 5.5, type: 'minority' },
];

// Helper: Euclidean distance
const getDist = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

export default function AdasynSimulator() {
  const [algorithm, setAlgorithm] = useState('adasyn'); // 'regular' or 'adasyn'
  const [kNeighbors, setKNeighbors] = useState(5);
  const [syntheticPoints, setSyntheticPoints] = useState([]);
  const TOTAL_SYNTHETIC_NEEDED = 30; // Fixed number to generate for visual consistency

  // Clear synthetic points when algorithm or K changes during render
  const [prevAlgorithm, setPrevAlgorithm] = useState(algorithm);
  const [prevKNeighbors, setPrevKNeighbors] = useState(kNeighbors);

  if (algorithm !== prevAlgorithm || kNeighbors !== prevKNeighbors) {
    setPrevAlgorithm(algorithm);
    setPrevKNeighbors(kNeighbors);
    setSyntheticPoints([]);
  }

  // Compute ADASYN weights and distribution
  const pointsWithDistribution = useMemo(() => {
    const minorityPoints = initialDataset.filter(p => p.type === 'minority');

    // 1. Calculate raw weights (r_i) for each minority point
    const pointsWithRi = minorityPoints.map(pt => {
      // Find k-nearest neighbors among ALL points
      const distances = initialDataset
        .filter(p => p.id !== pt.id)
        .map(p => ({ ...p, dist: getDist(pt, p) }))
        .sort((a, b) => a.dist - b.dist);

      const kNearestAll = distances.slice(0, kNeighbors);

      // Count majority points in neighborhood (Delta_i)
      const majorityCount = kNearestAll.filter(p => p.type === 'majority').length;

      // Raw weight r_i = Delta_i / k
      const ri = majorityCount / kNeighbors;

      return { ...pt, ri, majorityCount };
    });

    const totalRi = pointsWithRi.reduce((sum, pt) => sum + pt.ri, 0);

    // 2. Normalize weights (\hat{r}_i) and calculate allocation (g_i)
    return initialDataset.map(pt => {
      if (pt.type === 'majority') return { ...pt, allocation: 0, rHat: 0 };

      const minorityPt = pointsWithRi.find(p => p.id === pt.id);
      let rHat = 0;
      let allocation = 0;

      if (algorithm === 'adasyn') {
        if (totalRi > 0) {
          rHat = minorityPt.ri / totalRi;
          allocation = Math.round(rHat * TOTAL_SYNTHETIC_NEEDED);
        }
      } else {
        // Regular SMOTE: Equal distribution
        rHat = 1 / minorityPoints.length;
        allocation = Math.floor(TOTAL_SYNTHETIC_NEEDED / minorityPoints.length);
      }

      return { ...minorityPt, rHat, allocation };
    });
  }, [kNeighbors, algorithm]);

  const generateData = () => {
    const newPoints = [];
    const minorityPoints = pointsWithDistribution.filter(p => p.type === 'minority');

    minorityPoints.forEach(seed => {
      // Find k nearest *minority* neighbors for SMOTE interpolation step
      const kSmote = Math.min(3, minorityPoints.length - 1);
      const nearestMinority = minorityPoints
        .filter(p => p.id !== seed.id)
        .map(p => ({ ...p, dist: getDist(seed, p) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, kSmote);

      // Generate exact number of points allocated to this seed
      for (let i = 0; i < seed.allocation; i++) {
        if (nearestMinority.length === 0) break; // Fallback

        // Pick a random minority neighbor
        const neighbor = nearestMinority[Math.floor(Math.random() * nearestMinority.length)];
        const lambda = Math.random();

        newPoints.push({
          x: seed.x + lambda * (neighbor.x - seed.x),
          y: seed.y + lambda * (neighbor.y - seed.y),
          seedId: seed.id
        });
      }
    });

    setSyntheticPoints(newPoints);
  };

  // SVG rendering configuration
  const viewBoxWidth = 600;
  const viewBoxHeight = 450;
  const scale = 50;
  const offsetX = 30;
  const offsetY = 30;

  const getSvgX = (x) => (x * scale) + offsetX;
  const getSvgY = (y) => viewBoxHeight - (y * scale) - offsetY;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 p-4 md:p-8 font-sans text-slate-800 flex items-center justify-center">
      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col lg:flex-row border border-slate-200">

        {/* Left Side: Interactive SVG Canvas */}
        <div className="w-full lg:w-3/5 bg-slate-900 p-6 flex flex-col relative">
          <h2 className="text-white text-xl font-bold mb-4 flex items-center gap-2">
            <Settings2 size={20} className="text-emerald-400" />
            Adaptive Feature Space
          </h2>

          <div className="relative w-full aspect-video md:aspect-[4/3] bg-slate-800 rounded-xl shadow-inner border border-slate-700 overflow-hidden">
            <svg viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} className="w-full h-full">
              {/* Cartesian Grid */}
              {Array.from({ length: 12 }).map((_, i) => (
                <g key={`grid-${i}`}>
                  <line x1={getSvgX(i)} y1={0} x2={getSvgX(i)} y2={viewBoxHeight} stroke="#334155" strokeWidth="1" />
                  <line x1={0} y1={getSvgY(i)} x2={viewBoxWidth} y2={getSvgY(i)} stroke="#334155" strokeWidth="1" />
                </g>
              ))}

              {/* Connecting Interpolation Lines */}
              {syntheticPoints.map((sp, i) => {
                const seed = pointsWithDistribution.find(p => p.id === sp.seedId);
                return (
                  <line
                    key={`line-${i}`}
                    x1={getSvgX(seed.x)} y1={getSvgY(seed.y)}
                    x2={getSvgX(sp.x)} y2={getSvgY(sp.y)}
                    stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4"
                  />
                );
              })}

              {/* Data Points */}
              {pointsWithDistribution.map(pt => {
                const cx = getSvgX(pt.x);
                const cy = getSvgY(pt.y);

                if (pt.type === 'majority') {
                  return <circle key={pt.id} cx={cx} cy={cy} r="6" fill="#3b82f6" opacity="0.9" />;
                }

                // Minority Points rendering
                return (
                  <g key={pt.id}>
                    {/* ADASYN Allocation Indicator (Halos) */}
                    {algorithm === 'adasyn' && pt.allocation > 0 && (
                      <>
                        <circle
                          cx={cx} cy={cy}
                          r={6 + (pt.allocation * 1.5)}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2"
                          opacity="0.6"
                          className="transition-all duration-300"
                        />
                        <text x={cx + 12 + (pt.allocation * 1.2)} y={cy + 4} fill="#10b981" fontSize="12" fontWeight="bold">
                          +{pt.allocation}
                        </text>
                      </>
                    )}
                    {algorithm === 'regular' && (
                      <text x={cx + 10} y={cy + 4} fill="#94a3b8" fontSize="10">
                        +{pt.allocation}
                      </text>
                    )}

                    {/* The Point Itself */}
                    <rect x={cx - 5} y={cy - 5} width="10" height="10" fill="#f97316" />
                  </g>
                );
              })}

              {/* Generated Synthetic Points */}
              {syntheticPoints.map((pt, i) => (
                <polygon
                  key={`syn-${i}`}
                  points={`${getSvgX(pt.x)},${getSvgY(pt.y) - 6} ${getSvgX(pt.x) - 6},${getSvgY(pt.y) + 4} ${getSvgX(pt.x) + 6},${getSvgY(pt.y) + 4}`}
                  fill="#fbbf24"
                  stroke="#b45309"
                  strokeWidth="1"
                  className="animate-in zoom-in duration-300"
                />
              ))}
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300 justify-center bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Majority</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500"></div> Minority</div>
            <div className="flex items-center gap-2">
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[10px] border-b-amber-400"></div>
              Synthetic
            </div>
            {algorithm === 'adasyn' && (
              <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-2 border-emerald-500 opacity-60"></div> Allocation Weight</div>
            )}
          </div>
        </div>

        {/* Right Side: Control Panel */}
        <div className="w-full lg:w-2/5 p-6 md:p-8 flex flex-col bg-white">
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">ADASYN Simulator</h1>
          <p className="text-sm text-slate-500 mb-6 pb-6 border-b border-slate-100">
            Observe how ADASYN dynamically shifts generation focus to the "hardest to learn" minority samples.
          </p>

          {/* Algorithm Toggle */}
          <div className="mb-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Select Algorithm</h3>

            <label className={`flex items-start p-3 rounded-xl border cursor-pointer transition-all duration-200 ${algorithm === 'regular' ? 'bg-blue-50 border-blue-300 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <input
                type="radio" name="algorithm" value="regular"
                checked={algorithm === 'regular'}
                onChange={() => setAlgorithm('regular')}
                className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500"
              />
              <div className="ml-3">
                <span className="block font-bold text-slate-900">Regular SMOTE</span>
                <span className="block text-xs text-slate-500 mt-1 leading-relaxed">Generates an equal number of synthetic points for every single minority sample.</span>
              </div>
            </label>

            <label className={`flex items-start p-3 rounded-xl border cursor-pointer transition-all duration-200 ${algorithm === 'adasyn' ? 'bg-emerald-50 border-emerald-300 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <input
                type="radio" name="algorithm" value="adasyn"
                checked={algorithm === 'adasyn'}
                onChange={() => setAlgorithm('adasyn')}
                className="mt-1 w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
              <div className="ml-3">
                <span className="block font-bold text-slate-900">ADASYN</span>
                <span className="block text-xs text-slate-500 mt-1 leading-relaxed">Adaptively distributes points. More synthetic data is generated where the neighborhood is dominated by majority classes.</span>
              </div>
            </label>
          </div>

          {/* K-Neighbors Slider */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Density Neighbors (k)</h3>
              <span className="font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md border border-slate-200">{kNeighbors}</span>
            </div>
            <input
              type="range" min="3" max="9" step="1"
              value={kNeighbors}
              onChange={(e) => setKNeighbors(parseInt(e.target.value))}
              className={`w-full h-2 rounded-lg appearance-none cursor-pointer transition-colors ${algorithm === 'adasyn' ? 'bg-emerald-200 accent-emerald-600' : 'bg-slate-200 accent-slate-400'}`}
            />
            <p className="text-xs text-slate-400 mt-2 text-center">Controls the local neighborhood size used to calculate the difficulty weight.</p>
          </div>

          {/* Action Buttons */}
          <div className="mt-auto space-y-3">
            <button
              onClick={generateData}
              className={`w-full py-3.5 text-white font-bold rounded-xl shadow-md transition-all flex justify-center items-center gap-2 ${algorithm === 'adasyn' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              <Play size={18} /> Generate {TOTAL_SYNTHETIC_NEEDED} Synthetic Samples
            </button>

            <button
              onClick={() => setSyntheticPoints([])}
              disabled={syntheticPoints.length === 0}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw size={16} /> Clear Generated Data
            </button>
          </div>

          {/* Educational Insights Box */}
          <div className={`mt-6 p-4 rounded-xl border flex gap-3 text-sm leading-relaxed ${algorithm === 'adasyn' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
            {algorithm === 'adasyn' ? (
              <>
                <Info size={28} className="text-emerald-500 shrink-0" />
                <div>
                  <strong>Notice the Halos:</strong> The green circles represent the calculated allocation. Safe points on the far right get <strong>0</strong> samples. Points on the boundary get more.
                  <br /><br />
                  <span className="flex items-center gap-1 font-semibold text-rose-700">
                    <AlertTriangle size={14} /> The ADASYN Weakness:
                  </span>
                  Look at the single isolated orange point inside the blue cluster. ADASYN assumes it's "very hard to learn" and dumps massive amounts of synthetic data on it. If that point is just mislabeled noise, ADASYN severely overfits to it!
                </div>
              </>
            ) : (
              <>
                <Info size={24} className="text-blue-500 shrink-0" />
                <div>
                  <strong>Regular SMOTE:</strong> Allocates exactly {Math.floor(TOTAL_SYNTHETIC_NEEDED / pointsWithDistribution.filter(p => p.type === 'minority').length)} synthetic points to every minority sample, regardless of where they are located. It wastes computation generating data in "safe" regions that the classifier already understands.
                </div>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
