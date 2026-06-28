import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, RefreshCw, Eye } from 'lucide-react';

interface Detection {
  category: string;
  confidence: number;
  box: number[];
  metadata: any;
}

interface ImageUploaderProps {
  onClassification: (result: { category: string; confidence: number; metadata: any; imageUrl: string; detections: Detection[] }) => void;
  authToken: string | null;
}

export default function ImageUploader({ onClassification, authToken }: ImageUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [showHeatmap, setShowHeatmap] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedImage(e.target?.result as string);
        uploadAndDetect(file);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadAndDetect = async (file: File) => {
    setIsProcessing(true);
    setDetections([]);
    setHeatmapData([]);
    
    const formData = new FormData();
    formData.append('image', file);

    try {
      const headers: HeadersInit = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/predict', {
        method: 'POST',
        headers,
        body: formData
      });

      if (!res.ok) throw new Error("API call failed");
      const data = await res.json();
      
      if (data.detections && data.detections.length > 0) {
        setDetections(data.detections);
        setHeatmapData(data.heatmap || []);
        
        const primary = data.detections[0];
        onClassification({
          category: primary.category,
          confidence: primary.confidence,
          metadata: primary.metadata,
          imageUrl: data.image_url,
          detections: data.detections
        });
      }
    } catch (err) {
      console.error("Single detection error:", err);
      alert("Error processing image classification.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Redraw bounding boxes and heatmap when dependencies adjust
  useEffect(() => {
    drawOverlay();
  }, [detections, showHeatmap, heatmapData, uploadedImage]);

  const drawOverlay = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !uploadedImage || img.clientWidth === 0 || img.clientHeight === 0) return;

    // Synchronize canvas size to image rendered sizes
    canvas.width = img.clientWidth;
    canvas.height = img.clientHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;

    // Draw Heatmap Overlay
    if (showHeatmap && heatmapData.length > 0) {
      heatmapData.forEach(point => {
        const cx = (point.x / 100) * w;
        const cy = (point.y / 100) * h;
        const radius = 55;
        
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        const color = `rgba(16, 185, 129, ${point.intensity * 0.45})`;
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Draw Bounding Boxes
    detections.forEach(det => {
      const [x1_pct, y1_pct, x2_pct, y2_pct] = det.box;
      const x1 = (x1_pct / 100) * w;
      const y1 = (y1_pct / 100) * h;
      const x2 = (x2_pct / 100) * w;
      const y2 = (y2_pct / 100) * h;
      
      const width = x2 - x1;
      const height = y2 - y1;

      let color = '#2563EB'; // Plastic Blue
      if (det.category === 'Paper') color = '#D97706'; // Paper Yellow
      if (det.category === 'Metal') color = '#475569'; // Metal Gray
      if (det.category === 'Glass') color = '#16A34A'; // Glass Green
      if (det.category === 'Biodegradable') color = '#059669'; // Compostable Emerald

      // Draw bounding box border
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x1, y1, width, height);

      // Label Badge
      ctx.fillStyle = color;
      ctx.font = 'bold 12px sans-serif';
      const labelText = `${det.category} (${det.confidence}%)`;
      const textWidth = ctx.measureText(labelText).width;
      
      ctx.fillRect(x1 - 1, y1 - 22, textWidth + 12, 22);

      // Label Text
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(labelText, x1 + 5, y1 - 6);
    });
  };

  const clearImage = () => {
    setUploadedImage(null);
    setDetections([]);
    setHeatmapData([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <h2 className="text-2xl font-bold">Upload Waste Image</h2>
      
      {!uploadedImage ? (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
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
            accept="image/*"
            onChange={handleChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Upload className="h-8 w-8" />
            </div>
            <div>
              <p className="text-lg font-bold">Drop your waste image here, or click to browse</p>
              <p className="text-xs text-gray-500 mt-2">Supports JPG, PNG, WEBP formats (Max 16MB)</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              Choose Image File
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative border dark:border-gray-800 rounded-xl overflow-hidden bg-black flex items-center justify-center">
            <img
              ref={imageRef}
              src={uploadedImage}
              alt="Uploaded waste"
              className="w-full h-64 object-contain"
              onLoad={drawOverlay}
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full pointer-events-none"
            />
            <button
              onClick={clearImage}
              className="absolute top-3 right-3 bg-red-600 text-white p-1.5 rounded-full hover:bg-red-700 active:scale-95 transition-all shadow-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          
          {isProcessing && (
            <div className="flex items-center justify-center py-4 bg-gray-50/50 dark:bg-gray-800/10 rounded-lg border dark:border-gray-800">
              <RefreshCw className="h-5 w-5 text-emerald-600 animate-spin" />
              <span className="ml-3 text-xs font-bold">YOLO11 Model Processing...</span>
            </div>
          )}

          {detections.length > 0 && (
            <div className="flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/10 p-3 rounded-lg border dark:border-gray-800">
              <span className="text-xs text-gray-500 font-bold">{detections.length} objects detected in frame.</span>
              <button
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={`px-3 py-1.5 text-xs font-bold rounded flex items-center gap-1 transition-colors ${
                  showHeatmap ? 'bg-indigo-600 text-white' : 'bg-transparent text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}