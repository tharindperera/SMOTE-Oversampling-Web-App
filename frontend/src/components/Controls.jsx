import { Settings, RefreshCw, Lightbulb, Eraser } from 'lucide-react';

const Controls = ({ 
  datasets, algorithms, 
  selectedDataset, setSelectedDataset,
  selectedAlgorithm, setSelectedAlgorithm,
  params, setParams,
  handleRun, handleGetInsights, handleClearData, isLoading
}) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col space-y-6">
      <div className="flex items-center space-x-2 text-slate-800 border-b pb-2">
        <Settings className="w-5 h-5 text-indigo-600" />
        <h2 className="font-semibold text-lg">Configuration</h2>
      </div>

      <div className="space-y-4">
        {/* Dataset Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Dataset Shape</label>
          <select 
            value={selectedDataset}
            onChange={(e) => setSelectedDataset(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {datasets.map(ds => (
              <option key={ds} value={ds}>{ds.charAt(0).toUpperCase() + ds.slice(1)}</option>
            ))}
          </select>
        </div>

        {/* Algorithm Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Oversampling Algorithm</label>
          <select 
            value={selectedAlgorithm}
            onChange={(e) => setSelectedAlgorithm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {algorithms.map(alg => (
              <option key={alg} value={alg}>{alg}</option>
            ))}
          </select>
        </div>

        {/* Parameters */}
        <div className="pt-2 border-t space-y-4">
          <label className="block text-sm font-medium text-slate-700">Hyperparameters</label>
          
          <div>
            <div className="flex justify-between">
              <label className="text-xs text-slate-500">K-Neighbors</label>
              <span className="text-xs font-medium text-indigo-600">{params.k_neighbors}</span>
            </div>
            <input 
              type="range" 
              min="1" max="15" step="1"
              value={params.k_neighbors}
              onChange={(e) => setParams({...params, k_neighbors: parseInt(e.target.value)})}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {selectedAlgorithm === 'Borderline-SMOTE' && (
            <div>
              <div className="flex justify-between">
                <label className="text-xs text-slate-500">M-Neighbors (Borderline)</label>
                <span className="text-xs font-medium text-indigo-600">{params.m_neighbors}</span>
              </div>
              <input 
                type="range" 
                min="1" max="20" step="1"
                value={params.m_neighbors}
                onChange={(e) => setParams({...params, m_neighbors: parseInt(e.target.value)})}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          )}

          <div>
             <div className="flex justify-between">
              <label className="text-xs text-slate-500">Sampling Strategy (Ratio)</label>
              <span className="text-xs font-medium text-indigo-600">
                 {params.sampling_strategy === 'auto' ? 'Auto' : parseFloat(params.sampling_strategy).toFixed(2)}
              </span>
            </div>
            <input 
              type="range" 
              min="0.1" max="1.0" step="0.1"
              value={params.sampling_strategy === 'auto' ? 1.0 : params.sampling_strategy}
              onChange={(e) => setParams({...params, sampling_strategy: parseFloat(e.target.value)})}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col space-y-3 mt-4">
        <button
          onClick={handleRun}
          disabled={isLoading}
          className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Processing...' : 'Apply Resampling'}</span>
        </button>
        
        <div className="flex space-x-3">
          <button
            onClick={handleGetInsights}
            disabled={isLoading}
            className="w-1/2 flex items-center justify-center space-x-2 bg-amber-500 hover:bg-amber-600 text-white font-medium py-2 px-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            <Lightbulb className="w-4 h-4" />
            <span>Change Insights</span>
          </button>

          <button
            onClick={handleClearData}
            disabled={isLoading}
            className="w-1/2 flex items-center justify-center space-x-2 bg-slate-500 hover:bg-slate-600 text-white font-medium py-2 px-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            <Eraser className="w-4 h-4" />
            <span>Clear Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Controls;
