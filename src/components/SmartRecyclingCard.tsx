import React from 'react';
import { Leaf, Info, ShieldAlert, Navigation, CheckCircle2, XCircle } from 'lucide-react';

interface WasteMetadata {
  recyclable: boolean;
  instructions: string;
  disposal: string;
  safety: string;
  carbon_saved: number;
  env_impact: string;
}

interface SmartRecyclingCardProps {
  category: string;
  confidence: number;
  metadata: WasteMetadata;
  onLocateBin?: () => void;
}

export default function SmartRecyclingCard({ category, confidence, metadata, onLocateBin }: SmartRecyclingCardProps) {
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Plastic': return 'from-blue-500 to-cyan-500';
      case 'Paper': return 'from-yellow-400 to-amber-500';
      case 'Metal': return 'from-gray-500 to-slate-600';
      case 'Glass': return 'from-green-500 to-emerald-600';
      case 'Biodegradable': return 'from-emerald-500 to-teal-600';
      default: return 'from-gray-400 to-gray-500';
    }
  };

  const getBadgeColor = (recyclable: boolean) => {
    return recyclable 
      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800'
      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800';
  };

  return (
    <div className="glass-panel overflow-hidden animate-glow">
      {/* Header Accent */}
      <div className={`h-2 bg-gradient-to-right ${getCategoryColor(category)}`} />
      
      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Analysis Result</span>
            <h2 className="text-3xl font-extrabold tracking-tight mt-1">{category}</h2>
          </div>
          
          <div className="text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Confidence Score</span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{confidence}%</div>
          </div>
        </div>

        {/* Recyclability Status */}
        <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-900/40 rounded-xl border border-gray-100 dark:border-gray-800">
          {metadata.recyclable ? (
            <CheckCircle2 className="w-8 h-8 text-green-500 shrink-0" />
          ) : (
            <XCircle className="w-8 h-8 text-amber-500 shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getBadgeColor(metadata.recyclable)}`}>
                {metadata.recyclable ? 'Recyclable Product' : 'Compostable / Organic'}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {metadata.recyclable 
                ? 'This material should be sorted and routed to your nearest collection center.'
                : 'This waste can be decomposed naturally and shouldn\'t be put in landfill recyclables.'}
            </p>
          </div>
        </div>

        {/* Environmental Impact Counter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Leaf className="w-6 h-6 animate-float" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block font-medium">Carbon Footprint Saved</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{metadata.carbon_saved} kg CO2eq</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Info className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block font-medium">Environmental Impact</span>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-tight mt-0.5">{metadata.env_impact}</p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-2">
              <span className="w-1.5 h-3 bg-emerald-500 rounded-full"></span>
              Recycling & Pre-Processing Instructions
            </h4>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-900/20 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
              {metadata.instructions}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-2">
              <span className="w-1.5 h-3 bg-emerald-500 rounded-full"></span>
              Disposal Guide
            </h4>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-900/20 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
              {metadata.disposal}
            </p>
          </div>

          {/* Safety */}
          {metadata.safety && (
            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block uppercase tracking-wider">Safety & Handling Warnings</span>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{metadata.safety}</p>
              </div>
            </div>
          )}
        </div>

        {/* Locator suggestion */}
        <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 self-start sm:self-center">
            <Navigation className="w-5 h-5 text-emerald-500 shrink-0" />
            <div className="text-left">
              <span className="text-xs font-semibold text-gray-500 block">Suggested Disposal Location</span>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-200">Smart Sorting Hub #3 (120m away)</span>
            </div>
          </div>
          
          <button
            onClick={onLocateBin}
            className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            Locate Bin on Map
          </button>
        </div>
      </div>
    </div>
  );
}
