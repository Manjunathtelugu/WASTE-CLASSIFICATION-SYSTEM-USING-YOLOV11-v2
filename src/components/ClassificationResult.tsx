import React from 'react';
import { CheckCircle, Target, Clock, Zap } from 'lucide-react';

interface ClassificationResult {
  category: string;
  confidence: number;
  color: string;
}

interface ClassificationResultProps {
  result: ClassificationResult | null;
}

export default function ClassificationResult({ result }: ClassificationResultProps) {
  if (!result) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Classification Result</h2>
        <div className="text-center py-12 text-gray-500">
          <Target className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p>Upload an image to see classification results</p>
        </div>
      </div>
    );
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600 bg-green-100';
    if (confidence >= 80) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 90) return 'High Confidence';
    if (confidence >= 80) return 'Medium Confidence';
    return 'Low Confidence';
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Classification Result</h2>
      
      <div className="space-y-6">
        <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Classification Complete</h3>
              <p className="text-sm text-gray-600">YOLO11 model processed successfully</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-green-600">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-medium">Real-time</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Detected Category</label>
              <div className={`text-2xl font-bold ${result.color} mt-1`}>
                {result.category}
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-600">Confidence Score</label>
              <div className="flex items-center space-x-3 mt-2">
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-green-600 h-3 rounded-full transition-all duration-1000"
                    style={{ width: `${result.confidence}%` }}
                  ></div>
                </div>
                <span className="text-lg font-semibold text-gray-800">
                  {result.confidence}%
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className={`p-3 rounded-lg ${getConfidenceColor(result.confidence)}`}>
              <div className="flex items-center space-x-2">
                <Target className="h-5 w-5" />
                <span className="font-medium">{getConfidenceLabel(result.confidence)}</span>
              </div>
            </div>
            
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center space-x-2 text-gray-600">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Processing time: ~0.15s</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-800 mb-2">Recycling Instructions</h4>
          <p className="text-sm text-blue-700">
            {result.category === 'Plastic' && 'Clean container and place in plastic recycling bin. Remove caps if different plastic type.'}
            {result.category === 'Paper' && 'Ensure paper is clean and dry. Remove any plastic components before recycling.'}
            {result.category === 'Metal' && 'Rinse container to remove food residue. Can be recycled indefinitely.'}
            {result.category === 'Glass' && 'Remove caps and lids. Rinse clean. Glass can be recycled endlessly.'}
            {result.category === 'Biodegradable' && 'Compost in organic waste bin or home composter. Avoid meat and dairy in home composting.'}
          </p>
        </div>
      </div>
    </div>
  );
}