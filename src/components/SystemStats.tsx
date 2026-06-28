import React from 'react';
import { BarChart3, TrendingUp, Zap, Target } from 'lucide-react';

const stats = [
  {
    label: 'Overall Accuracy',
    value: '93.2%',
    icon: Target,
    color: 'text-green-600',
    bgColor: 'bg-green-100'
  },
  {
    label: 'Processing Speed',
    value: '0.15s',
    icon: Zap,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100'
  },
  {
    label: 'Images Processed',
    value: '12,847',
    icon: BarChart3,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100'
  },
  {
    label: 'Sorting Efficiency',
    value: '+87%',
    icon: TrendingUp,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100'
  }
];

export default function SystemStats() {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">System Performance</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const IconComponent = stat.icon;
          return (
            <div key={stat.label} className="text-center p-4">
              <div className={`${stat.bgColor} w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3`}>
                <IconComponent className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div className="text-2xl font-bold text-gray-800 mb-1">{stat.value}</div>
              <div className="text-sm text-gray-600">{stat.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}