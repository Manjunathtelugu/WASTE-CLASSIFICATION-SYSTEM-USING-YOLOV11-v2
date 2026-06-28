import React from 'react';
import { Recycle, Zap } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Recycle className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Smart Waste Classifier</h1>
              <p className="text-green-100 text-sm">YOLO11-Powered Recycling System</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 bg-white/10 px-3 py-1 rounded-full">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-medium">Real-time Detection</span>
          </div>
        </div>
      </div>
    </header>
  );
}