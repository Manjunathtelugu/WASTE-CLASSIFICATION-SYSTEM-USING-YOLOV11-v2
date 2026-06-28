import React from 'react';
import { Bot as Bottle, FileText, Wrench, Wine, Leaf } from 'lucide-react';

const categories = [
  {
    name: 'Plastic',
    icon: Bottle,
    color: 'bg-blue-500',
    description: 'Bottles, containers, packaging',
    accuracy: '94.2%'
  },
  {
    name: 'Paper',
    icon: FileText,
    color: 'bg-yellow-500',
    description: 'Newspapers, cardboard, documents',
    accuracy: '91.8%'
  },
  {
    name: 'Metal',
    icon: Wrench,
    color: 'bg-gray-500',
    description: 'Cans, foil, metal objects',
    accuracy: '96.1%'
  },
  {
    name: 'Glass',
    icon: Wine,
    color: 'bg-green-500',
    description: 'Bottles, jars, glass containers',
    accuracy: '93.7%'
  },
  {
    name: 'Biodegradable',
    icon: Leaf,
    color: 'bg-emerald-500',
    description: 'Food waste, organic materials',
    accuracy: '89.4%'
  }
];

export default function WasteCategories() {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Classification Categories</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {categories.map((category) => {
          const IconComponent = category.icon;
          return (
            <div key={category.name} className="text-center p-4 rounded-lg border-2 border-gray-100 hover:border-green-200 transition-colors">
              <div className={`${category.color} w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3`}>
                <IconComponent className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">{category.name}</h3>
              <p className="text-sm text-gray-600 mb-2">{category.description}</p>
              <div className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
                {category.accuracy} accuracy
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}