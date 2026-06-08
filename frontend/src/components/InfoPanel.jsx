import { Info, BarChart2 } from 'lucide-react';

const explanations = {
  'SMOTE': {
    title: 'Synthetic Minority Over-sampling Technique',
    text: 'SMOTE generates artificial data points by linear interpolation between existing minority class instances. It selects a minority point, finds its k-nearest neighbors (from the same class), and creates new points along the lines connecting them. This expands the decision region of the minority class without duplicating exact points.'
  },
  'Borderline-SMOTE': {
    title: 'Borderline-SMOTE',
    text: 'Unlike standard SMOTE which treats all minority points equally, Borderline-SMOTE focuses only on the minority examples near the decision boundary (the "borderline"). It ignores minority points that are either safe (surrounded by minority class) or noise (surrounded entirely by majority class), thereby sharpening the boundary.'
  },
  'ADASYN': {
    title: 'Adaptive Synthetic Sampling',
    text: 'ADASYN uses a weighted distribution to automatically decide how many synthetic samples to generate for each minority instance. More synthetic data is generated for minority examples that are harder to learn (those surrounded by many majority instances), thereby shifting the classification decision boundary toward the difficult examples.'
  },
  'SMOTE-Tomek': {
    title: 'SMOTE + Tomek Links',
    text: 'This is a hybrid approach. First, SMOTE is applied to oversample the minority class. Then, Tomek Links (pairs of closest points belonging to different classes) are identified and the majority class point in the pair is removed. This cleans overlapping areas and creates a more distinct boundary.'
  },
  'SMOTE-ENN': {
    title: 'SMOTE + Edited Nearest Neighbors',
    text: 'Similar to SMOTE-Tomek, this hybrid method oversamples the minority class and then heavily cleans the dataset. ENN removes any instance whose class label differs from the majority of its k-nearest neighbors. It provides a deeper cleaning of the feature space than Tomek Links, often leading to very smooth boundaries.'
  }
};

const InfoPanel = ({ algorithm, metrics }) => {
  const info = explanations[algorithm] || explanations['SMOTE'];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col space-y-6">
      <div className="flex items-center space-x-2 text-slate-800 border-b pb-2">
        <Info className="w-5 h-5 text-indigo-600" />
        <h2 className="font-semibold text-lg">Educational Guide</h2>
      </div>

      <div className="space-y-3">
        <h3 className="font-medium text-slate-900">{info.title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          {info.text}
        </p>
      </div>

      {metrics && (
        <div className="pt-4 border-t">
          <div className="flex items-center space-x-2 text-slate-800 mb-4">
            <BarChart2 className="w-4 h-4 text-indigo-600" />
            <h3 className="font-medium">Class Distribution</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
             <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="text-xs text-slate-500 mb-1">Original (Before)</div>
                <div className="flex justify-between items-center text-sm">
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>Maj: {metrics.before.majority}</span>
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-orange-500 mr-2"></span>Min: {metrics.before.minority}</span>
                </div>
             </div>
             <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                <div className="text-xs text-indigo-600 mb-1">Resampled (After)</div>
                <div className="flex justify-between items-center text-sm">
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>Maj: {metrics.after.majority}</span>
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-orange-500 mr-2"></span>Min: {metrics.after.minority}</span>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InfoPanel;
