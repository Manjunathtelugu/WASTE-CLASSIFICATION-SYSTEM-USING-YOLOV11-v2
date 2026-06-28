import { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, AlertTriangle, Eye, VideoOff } from 'lucide-react';

interface Detection {
  category: string;
  confidence: number;
  box: number[]; // [x_min, y_min, x_max, y_max] in percentages
  metadata: {
    recyclable: boolean;
    instructions: string;
    disposal: string;
    safety: string;
    carbon_saved: number;
    env_impact: string;
  };
}

interface WebcamDetectorProps {
  onDetectionResult: (category: string, confidence: number, metadata: any, imageUrl: string) => void;
  authToken: string | null;
}

export default function WebcamDetector({ onDetectionResult, authToken }: WebcamDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [activeTracking, setActiveTracking] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);

  // Start webcam
  const startCamera = async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'environment' }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      setError("Unable to access camera. Check browser permissions.");
      console.error("Camera access error:", err);
    }
  };

  // Stop webcam
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setActiveTracking(false);
    setDetections([]);
    setHeatmapData([]);
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Frame processing loop for active tracking
  useEffect(() => {
    let intervalId: any;
    if (activeTracking && stream) {
      intervalId = setInterval(() => {
        captureFrame();
      }, 1500); // Analyze frame every 1.5 seconds to balance performance & rate-limits
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeTracking, stream]);

  // Redraw canvas overlay whenever detections or options change
  useEffect(() => {
    drawOverlay();
  }, [detections, showHeatmap, heatmapData]);

  const captureFrame = async () => {
    if (!videoRef.current || !canvasRef.current || isScanning) return;
    
    setIsScanning(true);
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Draw current video frame on temp canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to Blob
    canvas.toBlob(async (blob) => {
      if (!blob) {
        setIsScanning(false);
        return;
      }
      
      const formData = new FormData();
      formData.append('image', blob, 'webcam_capture.jpg');
      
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
          
          // Trigger primary result callback to parent
          const primary = data.detections[0];
          onDetectionResult(
            primary.category,
            primary.confidence,
            primary.metadata,
            data.image_url
          );
        }
      } catch (err) {
        console.error("Frame capture analysis error:", err);
      } finally {
        setIsScanning(false);
      }
    }, 'image/jpeg', 0.85);
  };

  const drawOverlay = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear previous drawing
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;

    // Draw Heatmap Overlay first
    if (showHeatmap && heatmapData.length > 0) {
      heatmapData.forEach(point => {
        const cx = (point.x / 100) * w;
        const cy = (point.y / 100) * h;
        const radius = 60;
        
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        // Emerald/Red glows depending on intensity
        const color = `rgba(16, 185, 129, ${point.intensity * 0.4})`;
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

      // Color scheme according to category
      let color = '#2563EB'; // Plastic Blue
      if (det.category === 'Paper') color = '#D97706'; // Paper Yellow
      if (det.category === 'Metal') color = '#475569'; // Metal Gray
      if (det.category === 'Glass') color = '#16A34A'; // Glass Green
      if (det.category === 'Biodegradable') color = '#059669'; // Compostable Emerald

      // Draw bounding box border
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x1, y1, width, height);

      // Draw Label Badge background
      ctx.fillStyle = color;
      ctx.font = 'bold 12px sans-serif';
      const labelText = `${det.category} (${det.confidence}%)`;
      const textWidth = ctx.measureText(labelText).width;
      
      ctx.fillRect(x1 - 1, y1 - 22, textWidth + 12, 22);

      // Draw label text
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(labelText, x1 + 5, y1 - 6);
    });
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Camera className="w-6 h-6 text-emerald-500" />
          Live Webcam Detection
        </h2>
        <div className="flex items-center gap-2">
          {stream ? (
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
            </span>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {stream ? 'Camera Online' : 'Camera Offline'}
          </span>
        </div>
      </div>

      {error ? (
        <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/10 text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={startCamera}
            className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 active:scale-95 transition-all text-xs"
          >
            Retry Access
          </button>
        </div>
      ) : (
        <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-gray-100 dark:border-gray-800 shadow-inner">
          {stream ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                onLoadedMetadata={() => {
                  if (canvasRef.current && videoRef.current) {
                    canvasRef.current.width = videoRef.current.videoWidth || 640;
                    canvasRef.current.height = videoRef.current.videoHeight || 480;
                  }
                }}
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 gap-4">
              <VideoOff className="w-16 h-16 opacity-45" />
              <p className="text-sm">Webcam is powered off.</p>
              <button
                onClick={startCamera}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 active:scale-95 transition-all text-xs"
              >
                Turn On Camera
              </button>
            </div>
          )}
          
          {isScanning && (
            <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-bold flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              YOLO11 Analyzing...
            </div>
          )}
        </div>
      )}

      {/* Control Buttons */}
      {stream && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTracking(!activeTracking)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                activeTracking
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {activeTracking ? 'Stop Real-Time Tracking' : 'Start Real-Time Tracking'}
            </button>
            
            <button
              onClick={captureFrame}
              disabled={isScanning}
              className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50"
            >
              Capture Frame
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowHeatmap(!showHeatmap)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border flex items-center gap-1.5 active:scale-95 ${
                showHeatmap
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-transparent text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800'
              }`}
            >
              <Eye className="w-4 h-4" />
              {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
            </button>
            
            <button
              onClick={stopCamera}
              className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-xs font-bold rounded-lg transition-all active:scale-95"
            >
              Turn Off Camera
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
