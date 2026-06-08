import { useState } from 'react';
import { Settings2, RefreshCw, Play, Scissors, ShieldAlert } from 'lucide-react';

// Custom dataset designed to highlight overlapping boundaries and noise for Tomek Links
const initialDataset = [
  // --- Majority Class (Left Cluster & Boundary) ---
  { id: 1, x: 2, y: 5, type: 'majority' },
  { id: 2, x: 2.5, y: 3.5, type: 'majority' },
  { id: 3, x: 3, y: 6.5, type: 'majority' },
  { id: 4, x: 3.5, y: 4.5, type: 'majority' },
  { id: 5, x: 4, y: 7, type: 'majority' },
  { id: 6, x: 4.5, y: 5.5, type: 'majority' },
  { id: 7, x: 5, y: 3.5, type: 'majority' },
  { id: 8, x: 5.5, y: 6.5, type: 'majority' },
  // Overlapping Majority (Pushed into minority space)
  { id: 9, x: 6.5, y: 4.5, type: 'majority' }, 
  { id: 10, x: 7.5, y: 5.5, type: 'majority' },
  
  // --- Minority Class (Right Cluster & Boundary) ---
  // Boundary Minority (Overlapping with majority)
  { id: 11, x: 6, y: 5, type: 'minority' },
  { id: 12, x: 7, y: 4, type: 'minority' },
  { id: 13, x: 7, y: 6, type: 'minority' },
  // Safe Minority (Deep right)
  { id: 14, x: 8.5, y: 5, type: 'minority' },
  { id: 15, x: 9.5, y: 4.5, type: 'minority' },
  { id: 16, x: 9.5, y: 6, type: 'minority' },
  { id: 17, x: 10, y: 3.5, type: 'minority' },
  // Noise Minority (Stuck deep inside majority)
  { id: 18, x: 3.5, y: 5.5, type: 'minority' }, 
];

const getDist = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

export default function SmoteTomekSimulator() {
  const [algorithm, setAlgorithm] = useState('tomek'); // 'regular' or 'tomek'
  const kNeighbors = 3;
  
  // Pipeline State
  const [step, setStep] = useState(0); // 0: Init, 1: SMOTE Generated, 2: Tomek Cleaned
  const [syntheticPoints, setSyntheticPoints] = useState([]);
  const [tomekLinks, setTomekLinks] = useState([]);
  const [removedIds, setRemovedIds] = useState(new Set());

  // Reset pipeline when algorithm changes during render
  const [prevAlgorithm, setPrevAlgorithm] = useState(algorithm);

  if (algorithm !== prevAlgorithm) {
    setPrevAlgorithm(algorithm);
    setStep(0);
    setSyntheticPoints([]);
    setTomekLinks([]);
    setRemovedIds(new Set());
  }

  const resetPipeline = () => {
    setStep(0);
    setSyntheticPoints([]);
    setTomekLinks([]);
    setRemovedIds(new Set());
  };

  // --- STEP 1: SMOTE GENERATION ---
  const generateSMOTE = () => {
    const newPoints = [];
    const minorityPoints = initialDataset.filter(p => p.type === 'minority');
    let synIdCounter = 100;

    minorityPoints.forEach(seed => {
      // Find k nearest *minority* neighbors
      const nearestMinority = minorityPoints
        .filter(p => p.id !== seed.id)
        .map(p => ({ ...p, dist: getDist(seed, p) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, kNeighbors);

      // Generate 2 synthetic points per original minority point
      for (let i = 0; i < 2; i++) {
        if (nearestMinority.length === 0) break; 
        const neighbor = nearestMinority[Math.floor(Math.random() * nearestMinority.length)];
        const lambda = Math.random();
        newPoints.push({
          id: synIdCounter++,
          x: seed.x + lambda * (neighbor.x - seed.x),
          y: seed.y + lambda * (neighbor.y - seed.y),
          type: 'synthetic',
          seedId: seed.id
        });
      }
    });

    setSyntheticPoints(newPoints);
    setStep(1);
  };

  // --- STEP 2: TOMEK LINKS CLEANING ---
  const applyTomekCleaning = () => {
    const allData = [...initialDataset, ...syntheticPoints];
    const toRemove = new Set();
    const links = [];

    // Helper to treat 'synthetic' as 'minority' for classification purposes
    const getClass = (pt) => pt.type === 'majority' ? 'majority' : 'minority';

    allData.forEach(p1 => {
      // 1. Find nearest neighbor to p1
      let minDist = Infinity;
      let nn1 = null;
      allData.forEach(p2 => {
        if (p1.id !== p2.id) {
          const d = getDist(p1, p2);
          if (d < minDist) { minDist = d; nn1 = p2; }
        }
      });

      // 2. If nn1 exists, check if p1 is nn1's nearest neighbor
      if (nn1) {
        let nnMinDist = Infinity;
        let nn2 = null;
        allData.forEach(p3 => {
          if (nn1.id !== p3.id) {
            const d = getDist(nn1, p3);
            if (d < nnMinDist) { nnMinDist = d; nn2 = p3; }
          }
        });

        // 3. Check for Tomek Link conditions: mutual NNs AND different classes
        if (nn2 && nn2.id === p1.id && getClass(p1) !== getClass(nn1)) {
          toRemove.add(p1.id);
          toRemove.add(nn1.id);
          
          // Add to links array for visualization (avoiding duplicates)
          const isDuplicate = links.some(l => 
            (l.p1.id === p1.id && l.p2.id === nn1.id) || 
            (l.p1.id === nn1.id && l.p2.id === p1.id)
          );
          if (!isDuplicate) {
            links.push({ p1, p2: nn1 });
          }
        }
      }
    });

    setTomekLinks(links);
    setRemovedIds(toRemove);
    setStep(2);
  };



  // SVG rendering configuration
  const viewBoxWidth = 600;
  const viewBoxHeight = 450;
  const scale = 50; 
  const offsetX = 10;
  const offsetY = 30;

  const getSvgX = (x) => (x * scale) + offsetX;
  const getSvgY = (y) => viewBoxHeight - (y * scale) - offsetY;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 p-4 md:p-8 font-sans text-slate-800 flex items-center justify-center">
      <div className="w-full max-w-7xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col lg:flex-row border border-slate-200">
        
        {/* Left Side: Interactive SVG Canvas */}
        <div className="w-full lg:w-3/5 bg-slate-900 flex flex-col relative border-r border-slate-200">
          <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
            <h2 className="text-white text-xl font-bold flex items-center gap-2">
              <Settings2 size={20} className="text-indigo-400" />
              Decision Boundary Space
            </h2>
            
            {/* Pipeline Step Indicator */}
            <div className="flex gap-2">
              <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${step >= 0 ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>1. Data</div>
              <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>2. SMOTE</div>
              {algorithm === 'tomek' && (
                <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${step >= 2 ? 'bg-rose-600 text-white' : 'bg-slate-700 text-slate-400'}`}>3. Tomek Clean</div>
              )}
            </div>
          </div>
          
          <div className="relative w-full aspect-video md:aspect-[4/3] bg-slate-900 overflow-hidden flex justify-center items-center p-4">
            <svg viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} className="w-full h-full max-h-[500px] bg-slate-800 rounded-lg shadow-inner border border-slate-700">
              
              {/* Cartesian Grid */}
              {Array.from({ length: 13 }).map((_, i) => (
                <g key={`grid-${i}`}>
                  <line x1={getSvgX(i)} y1={0} x2={getSvgX(i)} y2={viewBoxHeight} stroke="#334155" strokeWidth="1" />
                  <line x1={0} y1={getSvgY(i)} x2={viewBoxWidth} y2={getSvgY(i)} stroke="#334155" strokeWidth="1" />
                </g>
              ))}

              {/* SMOTE Generation Lines */}
              {step >= 1 && syntheticPoints.map((sp, i) => {
                const seed = initialDataset.find(p => p.id === sp.seedId);
                return (
                  <line 
                    key={`smote-line-${i}`}
                    x1={getSvgX(seed.x)} y1={getSvgY(seed.y)}
                    x2={getSvgX(sp.x)} y2={getSvgY(sp.y)}
                    stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4"
                  />
                );
              })}

              {/* Tomek Link Connections (Red Lines) */}
              {step === 2 && tomekLinks.map((link, i) => (
                <line 
                  key={`tomek-line-${i}`}
                  x1={getSvgX(link.p1.x)} y1={getSvgY(link.p1.y)}
                  x2={getSvgX(link.p2.x)} y2={getSvgY(link.p2.y)}
                  stroke="#ef4444" strokeWidth="3" className="animate-pulse" opacity="0.8"
                />
              ))}

              {/* Data Points rendering logic */}
              {[...initialDataset, ...(step >= 1 ? syntheticPoints : [])].map(pt => {
                const cx = getSvgX(pt.x);
                const cy = getSvgY(pt.y);
                const isRemoved = removedIds.has(pt.id);
                const opacity = isRemoved ? 0.2 : 1;

                let fill = pt.type === 'majority' ? '#3b82f6' : (pt.type === 'minority' ? '#f97316' : '#fbbf24');
                let stroke = pt.type === 'majority' ? '#1d4ed8' : (pt.type === 'minority' ? '#c2410c' : '#b45309');

                return (
                  <g key={pt.id} style={{ opacity, transition: 'opacity 0.5s' }}>
                    {/* Draw Shape */}
                    {pt.type === 'majority' ? (
                      <circle cx={cx} cy={cy} r="6" fill={fill} stroke={stroke} strokeWidth="2" />
                    ) : pt.type === 'minority' ? (
                      <rect x={cx-5} y={cy-5} width="10" height="10" fill={fill} stroke={stroke} strokeWidth="2" />
                    ) : (
                      <polygon points={`${cx},${cy-6} ${cx-6},${cy+5} ${cx+6},${cy+5}`} fill={fill} stroke={stroke} strokeWidth="1.5" className="animate-in zoom-in duration-300" />
                    )}

                    {/* Draw X over removed points */}
                    {isRemoved && (
                      <g stroke="#ef4444" strokeWidth="3" className="animate-in zoom-in duration-300">
                        <line x1={cx-8} y1={cy-8} x2={cx+8} y2={cy+8} />
                        <line x1={cx+8} y1={cy-8} x2={cx-8} y2={cy+8} />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="p-3 bg-slate-800 flex flex-wrap justify-center gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Majority Class</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500"></div> Minority Class</div>
            <div className="flex items-center gap-2">
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-amber-400"></div> 
              Synthetic
            </div>
            {step === 2 && (
              <>
                <div className="flex items-center gap-2"><div className="w-4 h-[3px] bg-red-500"></div> Tomek Link</div>
                <div className="flex items-center gap-2 font-bold text-red-400">✕ Removed Point</div>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Control Panel */}
        <div className="w-full lg:w-2/5 flex flex-col bg-slate-50 overflow-y-auto max-h-screen">
          
          <div className="p-6 bg-white border-b border-slate-200">
            <h1 className="text-2xl font-extrabold text-slate-900 mb-2">SMOTE-Tomek Visualizer</h1>
            <p className="text-sm text-slate-500">
              SMOTE-Tomek is a two-step pipeline that combines oversampling (SMOTE) with undersampling (Tomek Links) to clear up blurry decision boundaries.
            </p>
          </div>

          {/* Algorithm Toggle */}
          <div className="p-6 border-b border-slate-200 bg-white space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pipeline Selection</h3>
            
            <label className={`flex items-start p-3 rounded-xl border cursor-pointer transition-all duration-200 ${algorithm === 'regular' ? 'bg-indigo-50 border-indigo-300 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <input 
                type="radio" name="algorithm" value="regular" 
                checked={algorithm === 'regular'} 
                onChange={() => setAlgorithm('regular')}
                className="mt-1 w-4 h-4 text-indigo-600 focus:ring-indigo-500"
              />
              <div className="ml-3">
                <span className="block font-bold text-slate-900">Regular SMOTE</span>
                <span className="block text-xs text-slate-500 mt-1">Oversamples minority data, but leaves overlapping boundaries and noisy synthetic points untouched.</span>
              </div>
            </label>

            <label className={`flex items-start p-3 rounded-xl border cursor-pointer transition-all duration-200 ${algorithm === 'tomek' ? 'bg-rose-50 border-rose-300 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <input 
                type="radio" name="algorithm" value="tomek" 
                checked={algorithm === 'tomek'} 
                onChange={() => setAlgorithm('tomek')}
                className="mt-1 w-4 h-4 text-rose-600 focus:ring-rose-500"
              />
              <div className="ml-3">
                <span className="block font-bold text-slate-900">SMOTE + Tomek Links</span>
                <span className="block text-xs text-slate-500 mt-1">Runs SMOTE, then finds reciprocal nearest neighbors of opposite classes and removes BOTH to create a clear gap.</span>
              </div>
            </label>
          </div>

          {/* Math Info Box */}
          {algorithm === 'tomek' && (
            <div className="mx-6 mt-6 p-4 rounded-xl border bg-rose-50 border-rose-200 text-rose-900 text-sm">
              <div className="font-bold flex items-center gap-2 mb-2">
                <ShieldAlert size={16} /> What is a Tomek Link?
              </div>
              A Tomek Link exists between two samples x<sub>i</sub> and x<sub>j</sub> if:
              <ul className="list-disc pl-5 mt-2 space-y-1 font-mono text-xs text-rose-800">
                <li>x<sub>i</sub> is the absolute nearest neighbor to x<sub>j</sub></li>
                <li>x<sub>j</sub> is the absolute nearest neighbor to x<sub>i</sub></li>
                <li>They belong to <strong>different classes</strong>.</li>
              </ul>
            </div>
          )}

          {/* Action Buttons (The Pipeline) */}
          <div className="p-6 space-y-3">
            {step === 0 && (
              <button 
                onClick={generateSMOTE}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex justify-center items-center gap-2"
              >
                <Play size={18} /> Step 1: Generate SMOTE
              </button>
            )}
            
            {step === 1 && algorithm === 'tomek' && (
              <button 
                onClick={applyTomekCleaning}
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-all flex justify-center items-center gap-2 animate-pulse"
              >
                <Scissors size={18} /> Step 2: Apply Tomek Cleaning
              </button>
            )}

            {step > 0 && (
              <button 
                onClick={resetPipeline}
                className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition-colors flex justify-center items-center gap-2"
              >
                <RefreshCw size={16} /> Reset Pipeline
              </button>
            )}
          </div>



        </div>
      </div>
    </div>
  );
}
