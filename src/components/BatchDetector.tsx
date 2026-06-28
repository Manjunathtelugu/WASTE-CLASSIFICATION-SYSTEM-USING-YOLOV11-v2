import React, { useRef, useState } from 'react';
import { Layers, Upload, Download, Trash2, Eye } from 'lucide-react';

interface BatchResult {
  id: number;
  filename: string;
  image_url: string;
  processing_time: number;
  detections: Array<{
    category: string;
    confidence: number;
    box: number[];
    metadata: {
      recyclable: boolean;
      instructions: string;
      disposal: string;
      safety: string;
      carbon_saved: number;
      env_impact: string;
    };
  }>;
}

interface BatchDetectorProps {
  authToken: string | null;
  onViewDetails: (category: string, confidence: number, metadata: any, imageUrl: string) => void;
}

export default function BatchDetector({ authToken, onViewDetails }: BatchDetectorProps) {
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = async (files: File[]) => {
    // Filter only images
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setIsProcessing(true);
    setProgress(10);
    setResults([]);

    const formData = new FormData();
    imageFiles.forEach(file => {
      formData.append('images', file);
    });

    try {
      const headers: HeadersInit = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      setProgress(40);
      const res = await fetch('/api/predict/batch', {
        method: 'POST',
        headers,
        body: formData
      });

      setProgress(80);
      if (!res.ok) throw new Error('Batch processing failed');
      const data = await res.json();
      
      setResults(data.results || []);
      setProgress(100);
    } catch (err) {
      console.error(err);
      alert("Error processing batch images.");
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setProgress(0);
      }, 500);
    }
  };

  const removeResult = (index: number) => {
    const updated = [...results];
    updated.splice(index, 1);
    setResults(updated);
  };

  // Aggregated summaries
  const totalCount = results.length;
  const avgConfidence = totalCount 
    ? Math.round(results.reduce((acc, curr) => acc + (curr.detections[0]?.confidence || 0), 0) / totalCount * 10) / 10
    : 0;
  const totalCarbon = totalCount
    ? Math.round(results.reduce((acc, curr) => acc + (curr.detections[0]?.metadata?.carbon_saved || 0), 0) * 1000) / 1000
    : 0;
  
  const categoryCounts = results.reduce((acc: any, curr) => {
    const cat = curr.detections[0]?.category || 'Unknown';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  // Generate mock compilation CSV report
  const downloadBatchCSV = () => {
    if (results.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Filename,Detected Category,Confidence,Processing Time (s),Carbon Saved (kg)\n";
    
    results.forEach(r => {
      const det = r.detections[0];
      csvContent += `"${r.filename}","${det?.category}","${det?.confidence}%","${r.processing_time}","${det?.metadata?.carbon_saved}"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `batch_waste_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Layers className="w-6 h-6 text-emerald-500" />
          Batch Image Detection
        </h2>
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Pipeline processing</span>
      </div>

      {results.length === 0 && !isProcessing && (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all ${
            dragActive 
              ? 'border-emerald-400 bg-emerald-500/5' 
              : 'border-gray-200 dark:border-gray-800 hover:border-emerald-400 hover:bg-gray-50/5'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Upload className="h-8 w-8" />
            </div>
            <div>
              <p className="text-lg font-bold">Select multiple waste images</p>
              <p className="text-xs text-gray-500 mt-2">Upload up to 10 images at once. Supports JPG, PNG, WEBP.</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              Select Images
            </button>
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="p-8 text-center space-y-4">
          <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2.5">
            <div className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
          </div>
          <span className="text-sm font-bold text-gray-500">Processing Batch Uploads ({progress}%)...</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-6 animate-fade-in">
          {/* Summary stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800 text-center">
              <span className="text-xs text-gray-500 block uppercase font-bold tracking-wider">Total Scanned</span>
              <span className="text-2xl font-black">{totalCount} items</span>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800 text-center">
              <span className="text-xs text-gray-500 block uppercase font-bold tracking-wider">Avg Confidence</span>
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{avgConfidence}%</span>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800 text-center">
              <span className="text-xs text-gray-500 block uppercase font-bold tracking-wider">Carbon Savings</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{totalCarbon} kg</span>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800 text-center">
              <span className="text-xs text-gray-500 block uppercase font-bold tracking-wider">Breakdown</span>
              <div className="text-xs font-bold text-gray-700 dark:text-gray-300 mt-1 flex flex-wrap gap-1 justify-center">
                {Object.entries(categoryCounts).map(([cat, count]: any) => (
                  <span key={cat} className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-800">{cat}: {count}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Results table */}
          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-gray-50 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-800 text-gray-500">
                <tr>
                  <th className="px-6 py-4">Image</th>
                  <th className="px-6 py-4">Filename</th>
                  <th className="px-6 py-4">Prediction</th>
                  <th className="px-6 py-4">Confidence</th>
                  <th className="px-6 py-4">Speed</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {results.map((r, index) => {
                  const det = r.detections[0];
                  return (
                    <tr key={index} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10">
                      <td className="px-6 py-4">
                        <img src={r.image_url} alt="" className="w-12 h-12 object-cover rounded-lg border dark:border-gray-800" />
                      </td>
                      <td className="px-6 py-4 font-medium max-w-[150px] truncate">{r.filename}</td>
                      <td className="px-6 py-4 font-bold">{det?.category || 'N/A'}</td>
                      <td className="px-6 py-4">{det?.confidence || 0}%</td>
                      <td className="px-6 py-4">{r.processing_time}s</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onViewDetails(det.category, det.confidence, det.metadata, r.image_url)}
                            className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded-md transition-colors"
                            title="View Recycling Instructions"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeResult(index)}
                            className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-md transition-colors"
                            title="Remove from batch"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setResults([])}
              className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              Clear Results
            </button>
            <button
              onClick={downloadBatchCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all active:scale-95 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Compilation Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
