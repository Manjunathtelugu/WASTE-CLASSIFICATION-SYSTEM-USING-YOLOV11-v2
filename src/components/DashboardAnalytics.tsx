import React, { useEffect, useState } from 'react';
import { Line, Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { TrendingUp, BarChart3, PieChart as PieIcon, Cpu, AlertCircle } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DashboardAnalyticsProps {
  stats: {
    total_classifications: number;
    average_confidence: number;
    total_carbon_saved: number;
    category_distribution: Array<{ category: string; count: number; carbon: number }>;
    daily_usage: Array<{ date: string; full_date: string; count: number }>;
    monthly_usage: Array<{ month: string; count: number }>;
  } | null;
}

export default function DashboardAnalytics({ stats }: DashboardAnalyticsProps) {
  const [mlMetrics, setMlMetrics] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'usage' | 'ai'>('usage');

  useEffect(() => {
    // Fetch AI performance metrics
    fetch('/api/ml-metrics')
      .then(res => res.json())
      .then(data => setMlMetrics(data))
      .catch(err => console.error("Error fetching ML metrics:", err));
  }, []);

  if (!stats) {
    return (
      <div className="glass-panel p-8 text-center text-gray-500">
        <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-2" />
        <p className="text-sm">Loading analytics statistics...</p>
      </div>
    );
  }

  // 1. Category Distribution (Pie Chart)
  const categoryLabels = stats.category_distribution.map(d => d.category);
  const categoryCounts = stats.category_distribution.map(d => d.count);
  const categoryColors = [
    'rgba(37, 99, 235, 0.7)',  // Blue (Plastic)
    'rgba(217, 119, 6, 0.7)',  // Yellow (Paper)
    'rgba(71, 85, 105, 0.7)',  // Slate (Metal)
    'rgba(22, 163, 74, 0.7)',  // Green (Glass)
    'rgba(5, 150, 105, 0.7)'   // Emerald (Biodegradable)
  ];
  const categoryBorderColors = [
    '#2563EB', '#D97706', '#475569', '#16A34A', '#059669'
  ];

  const pieData = {
    labels: categoryLabels,
    datasets: [{
      data: categoryCounts,
      backgroundColor: categoryColors,
      borderColor: categoryBorderColors,
      borderWidth: 1.5,
    }]
  };

  // 2. Weekly Activity (Line Chart)
  const lineLabels = stats.daily_usage.map(d => d.date);
  const lineCounts = stats.daily_usage.map(d => d.count);
  const lineData = {
    labels: lineLabels,
    datasets: [{
      label: 'Classifications Run',
      data: lineCounts,
      borderColor: '#10B981', // Emerald 500
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderWidth: 2,
      fill: true,
      tension: 0.3,
      pointBackgroundColor: '#10B981',
    }]
  };

  // 3. Carbon Saved by Category (Bar Chart)
  const barLabels = stats.category_distribution.map(d => d.category);
  const barCarbons = stats.category_distribution.map(d => d.carbon);
  const barData = {
    labels: barLabels,
    datasets: [{
      label: 'CO2 Saved (kg)',
      data: barCarbons,
      backgroundColor: 'rgba(5, 150, 105, 0.7)',
      borderColor: '#059669',
      borderWidth: 1.5,
      borderRadius: 6,
    }]
  };

  // 4. Monthly usage (Bar Chart)
  const monthlyLabels = stats.monthly_usage.map(d => d.month);
  const monthlyCounts = stats.monthly_usage.map(d => d.count);
  const monthlyData = {
    labels: monthlyLabels,
    datasets: [{
      label: 'Monthly Scans',
      data: monthlyCounts,
      backgroundColor: 'rgba(59, 130, 246, 0.7)',
      borderColor: '#3B82F6',
      borderWidth: 1,
      borderRadius: 4,
    }]
  };

  return (
    <div className="space-y-6">
      {/* Tab Selectors */}
      <div className="flex bg-gray-100 dark:bg-gray-900/60 p-1.5 rounded-xl max-w-sm border dark:border-gray-800">
        <button
          onClick={() => setActiveTab('usage')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'usage'
              ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-md'
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Usage & Telemetry
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'ai'
              ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-md'
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <Cpu className="w-4 h-4" />
          YOLO11 Diagnostics
        </button>
      </div>

      {activeTab === 'usage' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Usage */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Weekly Usage Activity
            </h3>
            <div className="h-[260px] flex items-center justify-center">
              <Line 
                data={lineData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  plugins: { legend: { display: false } }
                }} 
              />
            </div>
          </div>

          {/* Category Distribution */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <PieIcon className="w-4 h-4 text-emerald-500" />
              Waste Categories Distribution
            </h3>
            <div className="h-[260px] flex items-center justify-center">
              <Pie 
                data={pieData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 10 } } } }
                }} 
              />
            </div>
          </div>

          {/* Environmental Carbon Savings */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
              Carbon Footprint Saved by Category (kg CO2)
            </h3>
            <div className="h-[260px] flex items-center justify-center">
              <Bar 
                data={barData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } }
                }} 
              />
            </div>
          </div>

          {/* Monthly usage */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
              Monthly Detection Statistics
            </h3>
            <div className="h-[260px] flex items-center justify-center">
              <Bar 
                data={monthlyData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
                }} 
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {mlMetrics ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Training metrics overview */}
              <div className="glass-panel p-6 space-y-4 xl:col-span-2">
                <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">YOLO11 Model Accuracy & Validation Indicators</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border dark:border-gray-800 text-center">
                    <span className="text-xs text-gray-500 block uppercase font-semibold">Overall Accuracy</span>
                    <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{mlMetrics.accuracy}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border dark:border-gray-800 text-center">
                    <span className="text-xs text-gray-500 block uppercase font-semibold">Mean Average Precision (mAP50)</span>
                    <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{mlMetrics.mAP50}</span>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border dark:border-gray-800 text-center">
                    <span className="text-xs text-gray-500 block uppercase font-semibold">Precision / Recall</span>
                    <span className="text-2xl font-black">{mlMetrics.overall_precision}% / {mlMetrics.overall_recall}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border dark:border-gray-800 text-center">
                    <span className="text-xs text-gray-500 block uppercase font-semibold">F1 Score</span>
                    <span className="text-2xl font-black text-indigo-500">{mlMetrics.overall_f1}%</span>
                  </div>
                </div>
              </div>

              {/* Learning Loss Graph */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500">Training Loss Curve (50 Epochs)</h4>
                <div className="h-[250px]">
                  <Line
                    data={{
                      labels: mlMetrics.learning_curves.epochs,
                      datasets: [
                        {
                          label: 'Train Box Loss',
                          data: mlMetrics.learning_curves.train_box_loss,
                          borderColor: '#EF4444',
                          borderWidth: 1.5,
                          fill: false,
                          pointRadius: 0,
                        },
                        {
                          label: 'Val Box Loss',
                          data: mlMetrics.learning_curves.val_box_loss,
                          borderColor: '#3B82F6',
                          borderWidth: 1.5,
                          fill: false,
                          pointRadius: 0,
                        }
                      ]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: { x: { title: { display: true, text: 'Epochs', font: { size: 10 } } } }
                    }}
                  />
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500">Confusion Matrix Grid (%)</h4>
                <div className="grid grid-cols-6 gap-1.5 text-center text-xs font-bold pt-2">
                  <div></div>
                  {mlMetrics.categories.map((c: string) => (
                    <div key={c} className="py-2 text-[10px] truncate">{c}</div>
                  ))}
                  
                  {mlMetrics.categories.map((row_cat: string, row_idx: number) => (
                    <React.Fragment key={row_idx}>
                      <div className="flex items-center text-[10px] justify-start text-left truncate">{row_cat}</div>
                      {mlMetrics.confusion_matrix[row_idx].map((val: number, col_idx: number) => {
                        // Higher value gets a darker emerald color
                        let bg_color = 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-400';
                        if (val > 80) bg_color = 'bg-emerald-600 text-white';
                        else if (val > 50) bg_color = 'bg-emerald-500 text-white';
                        else if (val > 20) bg_color = 'bg-emerald-400/40 text-emerald-950 dark:text-emerald-200';
                        else if (val > 0) bg_color = 'bg-emerald-500/5 text-gray-400';
                        
                        return (
                          <div
                            key={col_idx}
                            className={`aspect-square flex items-center justify-center rounded ${bg_color} text-[11px] font-black border dark:border-gray-800`}
                            title={`True: ${row_cat}, Pred: ${mlMetrics.categories[col_idx]} = ${val}%`}
                          >
                            {val}%
                          </div>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Class Metrics Table */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500">Category-Specific Validation Metrics</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border dark:border-gray-800 rounded-lg">
                    <thead className="bg-gray-50 dark:bg-gray-900/40 font-bold uppercase border-b dark:border-gray-800">
                      <tr>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Precision</th>
                        <th className="px-4 py-2.5">Recall</th>
                        <th className="px-4 py-2.5">F1-Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-gray-800">
                      {mlMetrics.class_metrics.map((row: any) => (
                        <tr key={row.category} className="hover:bg-gray-50/50">
                          <td className="px-4 py-2 font-bold">{row.category}</td>
                          <td className="px-4 py-2">{row.precision}%</td>
                          <td className="px-4 py-2">{row.recall}%</td>
                          <td className="px-4 py-2 text-emerald-600 dark:text-emerald-400 font-bold">{row.f1}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ROC Curve */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500">ROC Curve (Receiver Operating Characteristic)</h4>
                <div className="h-[210px]">
                  <Line
                    data={{
                      labels: mlMetrics.roc_curve.map((p: any) => p.fpr),
                      datasets: [
                        {
                          label: 'YOLO11 Model (AUC = 0.96)',
                          data: mlMetrics.roc_curve.map((p: any) => p.tpr),
                          borderColor: '#10B981',
                          borderWidth: 2,
                          fill: false,
                          pointRadius: 3,
                          pointBackgroundColor: '#10B981',
                        },
                        {
                          label: 'Random Guess',
                          data: [0, 0.2, 0.5, 0.7, 0.9, 1.0], // diagonal line
                          borderColor: '#9CA3AF',
                          borderWidth: 1,
                          borderDash: [5, 5] as number[],
                          fill: false,
                          pointRadius: 0,
                        }
                      ]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { title: { display: true, text: 'False Positive Rate (FPR)', font: { size: 9 } } },
                        y: { title: { display: true, text: 'True Positive Rate (TPR)', font: { size: 9 } } }
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-8 text-center text-gray-500">Loading AI diagnostics data...</div>
          )}
        </div>
      )}
    </div>
  );
}
