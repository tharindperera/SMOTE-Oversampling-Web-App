import { useState, useEffect, useCallback, useRef } from 'react';
import Chart from '../components/Chart';
import Controls from '../components/Controls';
import InfoPanel from '../components/InfoPanel';
import { fetchDatasetsAndAlgorithms, resampleData } from '../services/api';
import '../App.css';

/**
 * Generates a human-readable "where to look" description
 * based on the parameter that changed.
 */
function generateWhereToLook(paramChanges) {
  if (!paramChanges || paramChanges.length === 0) return null;

  const hints = [];
  for (const pc of paramChanges) {
    if (pc.param === 'k_neighbors') {
      const dir = Number(pc.newValue) > Number(pc.oldValue) ? 'increased' : 'decreased';
      hints.push(
        `K-neighbors ${dir}: synthetic points will be ${dir === 'increased' ? 'more spread out (interpolated from farther neighbors)' : 'clustered tighter around minority points'}. Look at the ★ star markers near minority clusters.`
      );
    } else if (pc.param === 'm_neighbors') {
      hints.push(
        `M-neighbors changed: affects which minority points are classified as "borderline." Look for synthetic points shifting toward or away from the decision boundary between classes.`
      );
    } else if (pc.param === 'sampling_strategy') {
      const newVal = pc.newValue === 'auto' ? 1.0 : Number(pc.newValue);
      const oldVal = pc.oldValue === 'auto' ? 1.0 : Number(pc.oldValue);
      if (newVal > oldVal) {
        hints.push(
          `Sampling ratio increased: more synthetic points are generated to further balance the classes. Look for a denser cloud of ★ stars.`
        );
      } else {
        hints.push(
          `Sampling ratio decreased: fewer synthetic points generated. The ★ star cluster will be sparser.`
        );
      }
    }
  }
  return hints.join(' ');
}

/**
 * Friendly label for parameter names
 */
function paramLabel(key) {
  const labels = {
    k_neighbors: 'K-Neighbors',
    m_neighbors: 'M-Neighbors',
    sampling_strategy: 'Sampling Ratio',
    algorithm: 'Algorithm',
    dataset: 'Dataset'
  };
  return labels[key] || key;
}

function Dashboard() {
  const [datasets, setDatasets] = useState([]);
  const [algorithms, setAlgorithms] = useState([]);

  const [selectedDataset, setSelectedDataset] = useState('classification');
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('SMOTE');
  const [params, setParams] = useState({
    k_neighbors: 5,
    m_neighbors: 10,
    sampling_strategy: 'auto'
  });

  const [data, setData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---- Change tracking state ----
  const [prevData, setPrevData] = useState(null);
  const [changeInfo, setChangeInfo] = useState(null);
  const [showInsights, setShowInsights] = useState(true);

  // Refs to track previous config/data for computing deltas (avoids re-render loops)
  const baselineConfigRef = useRef(null);
  const baselineDataRef = useRef(null);
  const dataRef = useRef(null);

  // Initial load
  useEffect(() => {
    const init = async () => {
      try {
        const config = await fetchDatasetsAndAlgorithms();
        setDatasets(config.datasets);
        setAlgorithms(config.algorithms);

        if (config.datasets.length > 0 && config.algorithms.length > 0) {
          const defaultDataset = config.datasets[0];
          const defaultAlgorithm = config.algorithms[0];
          setSelectedDataset(defaultDataset);
          setSelectedAlgorithm(defaultAlgorithm);
          
          const initialParams = {
            k_neighbors: 5,
            m_neighbors: 10,
            sampling_strategy: 'auto'
          };
          
          const response = await resampleData(defaultDataset, defaultAlgorithm, initialParams);
          const newData = response.data;
          const newMetrics = response.metrics;
          
          setData(newData);
          dataRef.current = newData;
          setMetrics(newMetrics);
          
          baselineDataRef.current = newData;
          baselineConfigRef.current = {
            dataset: defaultDataset,
            algorithm: defaultAlgorithm,
            ...initialParams
          };
        }
      } catch (err) {
        console.error(err);
        setError('Failed to connect to backend API. Please ensure the backend is running.');
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const handleRun = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // Snapshot current config before the call
    const currentConfig = {
      dataset: selectedDataset,
      algorithm: selectedAlgorithm,
      k_neighbors: params.k_neighbors,
      m_neighbors: params.m_neighbors,
      sampling_strategy: params.sampling_strategy
    };

    try {
      const response = await resampleData(selectedDataset, selectedAlgorithm, params);
      const newData = response.data;
      const newMetrics = response.metrics;

      // Auto-run: Hide insights and annotations because user is changing parameters
      setShowInsights(false);
      setChangeInfo(null);
      setPrevData(null);

      if (!baselineDataRef.current) {
        baselineDataRef.current = newData;
        baselineConfigRef.current = currentConfig;
      }

      setData(newData);
      dataRef.current = newData;
      setMetrics(newMetrics);

    } catch (err) {
      setError(err.response?.data?.detail || 'An error occurred during resampling.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedDataset, selectedAlgorithm, params]);

  const handleGetInsights = useCallback(() => {
    const currentData = dataRef.current;
    const currentConfig = {
      dataset: selectedDataset,
      algorithm: selectedAlgorithm,
      k_neighbors: params.k_neighbors,
      m_neighbors: params.m_neighbors,
      sampling_strategy: params.sampling_strategy
    };
    
    const baselineData = baselineDataRef.current;
    const baselineConfig = baselineConfigRef.current;

    if (currentData && baselineData && baselineConfig) {
      if (baselineConfig.dataset !== currentConfig.dataset || baselineConfig.algorithm !== currentConfig.algorithm) {
        // User requested not to show insights when Dataset or Algorithm changes.
        // Update the baseline silently and hide insights.
        baselineDataRef.current = currentData;
        baselineConfigRef.current = currentConfig;
        setShowInsights(false);
        setChangeInfo(null);
        setPrevData(null);
        return;
      }

      const paramChanges = [];
      if (baselineConfig.k_neighbors !== currentConfig.k_neighbors) {
        paramChanges.push({
          param: 'k_neighbors',
          label: paramLabel('k_neighbors'),
          oldValue: String(baselineConfig.k_neighbors),
          newValue: String(currentConfig.k_neighbors)
        });
      }
      if (baselineConfig.m_neighbors !== currentConfig.m_neighbors && currentConfig.algorithm === 'Borderline-SMOTE') {
        paramChanges.push({
          param: 'm_neighbors',
          label: paramLabel('m_neighbors'),
          oldValue: String(baselineConfig.m_neighbors),
          newValue: String(currentConfig.m_neighbors)
        });
      }
      if (String(baselineConfig.sampling_strategy) !== String(currentConfig.sampling_strategy)) {
        paramChanges.push({
          param: 'sampling_strategy',
          label: paramLabel('sampling_strategy'),
          oldValue: baselineConfig.sampling_strategy === 'auto' ? 'Auto' : String(baselineConfig.sampling_strategy),
          newValue: currentConfig.sampling_strategy === 'auto' ? 'Auto' : String(currentConfig.sampling_strategy)
        });
      }

      const syntheticDelta = currentData.synthetic_points.length - baselineData.synthetic_points.length;
      const minorityDelta = (currentData.original_minority.length + currentData.synthetic_points.length) 
                          - (baselineData.original_minority.length + baselineData.synthetic_points.length);
      const majorityDelta = currentData.original_majority.length - baselineData.original_majority.length;

      const hasChanges = paramChanges.length > 0 || syntheticDelta !== 0 || minorityDelta !== 0 || majorityDelta !== 0;

      const regionOfChange = generateWhereToLook(paramChanges);

      setPrevData(baselineData);
      setChangeInfo({
        hasChanges,
        paramChanges,
        syntheticDelta,
        minorityDelta,
        majorityDelta,
        newPointsCount: Math.max(0, syntheticDelta),
        removedPointsCount: Math.max(0, -syntheticDelta),
        regionOfChange
      });
      setShowInsights(true);

      // Update baseline to current
      baselineDataRef.current = currentData;
      baselineConfigRef.current = currentConfig;
    }
  }, [selectedDataset, selectedAlgorithm, params]);

  const handleClearData = useCallback(() => {
    if (dataRef.current) {
      const clearedData = { ...dataRef.current, synthetic_points: [] };
      setData(clearedData);
      dataRef.current = clearedData;
      baselineDataRef.current = clearedData;
      
      setMetrics(prev => prev ? { ...prev, after: prev.before } : null);

      setShowInsights(false);
      setChangeInfo(null);
      setPrevData(null);
    }
  }, []);

  const handleDismissInsights = () => {
    setShowInsights(false);
    setChangeInfo(null);
    setPrevData(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-8 pt-0">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <header className="flex items-center justify-between pt-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">SMOTE Visualizer</h1>
            <p className="text-slate-500 mt-1">Imbalanced Data Visualizer for an Interactive Exploration of Oversampling Techniques</p>
          </div>
        </header>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold text-red-700 hover:text-red-900">&times;</button>
          </div>
        )}

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[800px]">

          {/* Left Column: Controls and Info */}
          <div className="lg:col-span-4 flex flex-col space-y-6 overflow-y-auto pr-1 pb-4">
            <Controls
              datasets={datasets}
              algorithms={algorithms}
              selectedDataset={selectedDataset}
              setSelectedDataset={setSelectedDataset}
              selectedAlgorithm={selectedAlgorithm}
              setSelectedAlgorithm={setSelectedAlgorithm}
              params={params}
              setParams={setParams}
              handleRun={handleRun}
              handleGetInsights={handleGetInsights}
              handleClearData={handleClearData}
              isLoading={isLoading}
            />
            <InfoPanel
              algorithm={selectedAlgorithm}
              metrics={metrics}
            />
          </div>

          {/* Right Column: Visualization Dashboard */}
          <div className="lg:col-span-8 h-full">
            <Chart 
              data={data} 
              isLoading={isLoading} 
              prevData={showInsights ? prevData : null}
              changeInfo={showInsights ? changeInfo : null}
              onDismissInsights={handleDismissInsights}
            />
          </div>

        </div>
      </div>
    </div>
  );
}

export default Dashboard;
