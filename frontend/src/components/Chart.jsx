import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js/dist/plotly';
import ChangeInsights from './ChangeInsights';

/**
 * Computes the annotations (circles + arrows) to overlay on the Plotly chart
 * that visually indicate what changed between the previous and current data.
 */
function computeChartAnnotations(prevData, currentData) {
  if (!prevData || !currentData) return { shapes: [], annotations: [] };

  const shapes = [];
  const annotations = [];

  // Build sets of point keys from previous synthetic points
  const prevSyntheticSet = new Set(
    prevData.synthetic_points.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );
  const currSyntheticSet = new Set(
    currentData.synthetic_points.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );

  // New synthetic points (present in current but not in previous)
  const newSynthetic = currentData.synthetic_points.filter(
    p => !prevSyntheticSet.has(`${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );
  // Removed synthetic points (were in previous but not in current)
  const removedSynthetic = prevData.synthetic_points.filter(
    p => !currSyntheticSet.has(`${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );

  // Check for majority changes (cleaning algorithms)
  const currMajSet = new Set(
    currentData.original_majority.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );
  const removedMajority = prevData.original_majority.filter(
    p => !currMajSet.has(`${p.x.toFixed(4)},${p.y.toFixed(4)}`)
  );

  // Add green dashed circles around NEW synthetic points (sample up to 30 for performance)
  const newToMark = newSynthetic.slice(0, 30);
  newToMark.forEach(p => {
    shapes.push({
      type: 'circle',
      xref: 'x',
      yref: 'y',
      x0: p.x - 0.15,
      y0: p.y - 0.15,
      x1: p.x + 0.15,
      y1: p.y + 0.15,
      line: {
        color: 'rgba(52, 211, 153, 0.7)',
        width: 2,
        dash: 'dot'
      },
      fillcolor: 'rgba(52, 211, 153, 0.08)'
    });
  });

  // Add red X-marks / circles for REMOVED synthetic points (sample up to 20)
  const removedToMark = removedSynthetic.slice(0, 20);
  removedToMark.forEach(p => {
    shapes.push({
      type: 'circle',
      xref: 'x',
      yref: 'y',
      x0: p.x - 0.12,
      y0: p.y - 0.12,
      x1: p.x + 0.12,
      y1: p.y + 0.12,
      line: {
        color: 'rgba(251, 113, 133, 0.6)',
        width: 2,
        dash: 'dash'
      },
      fillcolor: 'rgba(251, 113, 133, 0.06)'
    });
  });

  // Add red circles for REMOVED majority points (cleaning effect)
  const removedMajToMark = removedMajority.slice(0, 15);
  removedMajToMark.forEach(p => {
    shapes.push({
      type: 'circle',
      xref: 'x',
      yref: 'y',
      x0: p.x - 0.12,
      y0: p.y - 0.12,
      x1: p.x + 0.12,
      y1: p.y + 0.12,
      line: {
        color: 'rgba(251, 113, 133, 0.5)',
        width: 1.5,
        dash: 'dash'
      },
      fillcolor: 'rgba(251, 113, 133, 0.04)'
    });
  });

  // If there are new points, add an arrow annotation pointing to the centroid of new points
  if (newSynthetic.length > 0) {
    const cx = newSynthetic.reduce((s, p) => s + p.x, 0) / newSynthetic.length;
    const cy = newSynthetic.reduce((s, p) => s + p.y, 0) / newSynthetic.length;

    annotations.push({
      x: cx,
      y: cy,
      xref: 'x',
      yref: 'y',
      text: `+${newSynthetic.length} new`,
      showarrow: true,
      arrowhead: 2,
      arrowsize: 1.2,
      arrowwidth: 2,
      arrowcolor: '#34d399',
      ax: 50,
      ay: -40,
      font: {
        size: 11,
        color: '#059669',
        family: 'Inter, sans-serif'
      },
      bgcolor: 'rgba(236, 253, 245, 0.9)',
      bordercolor: '#34d399',
      borderwidth: 1,
      borderpad: 4
    });
  }

  // If there are removed points, add an arrow annotation
  if (removedSynthetic.length > 0 || removedMajority.length > 0) {
    const allRemoved = [...removedSynthetic, ...removedMajority];
    const cx = allRemoved.reduce((s, p) => s + p.x, 0) / allRemoved.length;
    const cy = allRemoved.reduce((s, p) => s + p.y, 0) / allRemoved.length;

    annotations.push({
      x: cx,
      y: cy,
      xref: 'x',
      yref: 'y',
      text: `−${allRemoved.length} removed`,
      showarrow: true,
      arrowhead: 2,
      arrowsize: 1.2,
      arrowwidth: 2,
      arrowcolor: '#fb7185',
      ax: -50,
      ay: -40,
      font: {
        size: 11,
        color: '#e11d48',
        family: 'Inter, sans-serif'
      },
      bgcolor: 'rgba(255, 241, 242, 0.9)',
      bordercolor: '#fb7185',
      borderwidth: 1,
      borderpad: 4
    });
  }

  // Draw a dashed bounding rectangle around the "region of change" if there are enough new points
  if (newSynthetic.length >= 3) {
    const xs = newSynthetic.map(p => p.x);
    const ys = newSynthetic.map(p => p.y);
    const pad = 0.2;
    shapes.push({
      type: 'rect',
      xref: 'x',
      yref: 'y',
      x0: Math.min(...xs) - pad,
      y0: Math.min(...ys) - pad,
      x1: Math.max(...xs) + pad,
      y1: Math.max(...ys) + pad,
      line: {
        color: 'rgba(251, 191, 36, 0.45)',
        width: 2,
        dash: 'dashdot'
      },
      fillcolor: 'rgba(251, 191, 36, 0.04)'
    });
  }

  return { shapes, annotations };
}

const Chart = ({ data, isLoading, prevData, changeInfo, onDismissInsights }) => {
  const plotRef = useRef(null);

  useEffect(() => {
    if (!plotRef.current || !data) return;

    const { original_majority, original_minority, synthetic_points } = data;

    const traces = [
      {
        x: original_majority.map(p => p.x),
        y: original_majority.map(p => p.y),
        mode: 'markers',
        type: 'scatter',
        name: 'Original Majority',
        marker: { color: '#3b82f6', size: 8, symbol: 'circle', opacity: 0.7 }
      },
      {
        x: original_minority.map(p => p.x),
        y: original_minority.map(p => p.y),
        mode: 'markers',
        type: 'scatter',
        name: 'Original Minority',
        marker: { color: '#f97316', size: 8, symbol: 'circle', opacity: 0.9 }
      },
      {
        x: synthetic_points.map(p => p.x),
        y: synthetic_points.map(p => p.y),
        mode: 'markers',
        type: 'scatter',
        name: 'Synthetic Points',
        marker: { color: '#ef4444', size: 10, symbol: 'star', line: { width: 1, color: '#991b1b' } }
      }
    ];

    // Compute annotations based on what changed
    const { shapes, annotations } = computeChartAnnotations(prevData, data);

    const layout = {
      title: {
        text: 'Feature Space Visualization',
        font: { family: 'Inter, sans-serif', size: 18 }
      },
      autosize: true,
      margin: { l: 40, r: 40, t: 60, b: 40 },
      xaxis: { title: 'Feature 1', zeroline: false },
      yaxis: { title: 'Feature 2', zeroline: false },
      legend: { orientation: 'h', y: -0.15 },
      hovermode: 'closest',
      plot_bgcolor: '#fafafa',
      paper_bgcolor: '#ffffff',
      shapes: shapes,
      annotations: annotations
    };

    const config = { displayModeBar: false, responsive: true };

    Plotly.react(plotRef.current, traces, layout, config);

    // Handle resize
    const resizeObserver = new ResizeObserver(() => {
      if (plotRef.current) {
        Plotly.Plots.resize(plotRef.current);
      }
    });
    resizeObserver.observe(plotRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [data, prevData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-white rounded-xl shadow-sm border border-slate-200 text-slate-500">
        No data to display. Please configure and run resampling.
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col p-2 relative">
      <div ref={plotRef} style={{ width: '100%', height: '100%' }} />
      {/* Floating Change Insights overlay */}
      <ChangeInsights changeInfo={changeInfo} onDismiss={onDismissInsights} />
    </div>
  );
};

export default Chart;
