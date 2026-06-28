import React from 'react';
import { Brain, Database, Cpu, Globe } from 'lucide-react';

export default function TechnicalDetails() {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Technical Implementation</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Brain className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">YOLO11 Architecture</h3>
              <p className="text-sm text-gray-600 mt-1">
                State-of-the-art object detection framework optimized for real-time waste classification with enhanced accuracy and speed.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <Database className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Training Dataset</h3>
              <p className="text-sm text-gray-600 mt-1">
                Trained on publicly available waste datasets combined with custom images, totaling over 50,000 annotated samples.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <Cpu className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Real-time Processing</h3>
              <p className="text-sm text-gray-600 mt-1">
                Optimized for deployment in automated collection systems with sub-second classification times.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="bg-orange-100 p-2 rounded-lg">
              <Globe className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Smart Recycling</h3>
              <p className="text-sm text-gray-600 mt-1">
                Supports smart recycling initiatives by reducing sorting errors and enabling automated waste management.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold text-gray-800 mb-2">Key Benefits</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Reduces manual sorting time by up to 87%</li>
          <li>• Minimizes human error in waste classification</li>
          <li>• Enables 24/7 automated sorting operations</li>
          <li>• Supports environmental sustainability goals</li>
          <li>• Scalable for various facility sizes</li>
        </ul>
      </div>
    </div>
  );
}