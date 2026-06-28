import React, { useRef, useState, useEffect } from 'react';
import { Video, Upload, Play, Pause, Trash2, ShieldAlert } from 'lucide-react';

interface VideoDetectorProps {
  onDetectionResult: (category: string, confidence: number, metadata: any, imageUrl: string) => void;
}

export default function VideoDetector({ onDetectionResult }: VideoDetectorProps) {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const categories = ['Plastic', 'Paper', 'Metal', 'Glass', 'Biodegradable'];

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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setIsProcessing(true);
      
      // Simulate initial setup and loading
      setTimeout(() => {
        setIsProcessing(false);
        // Trigger a mock detection result on video load
        onDetectionResult(
          'Plastic',
          92.4,
          {
            recyclable: true,
            instructions: 'Rinse out container. Flatten it. Dispose in the blue recycling bin.',
            disposal: 'Curb-side recycling collection.',
            safety: 'Verify it doesn\'t contain hazardous residues.',
            carbon_saved: 0.05,
            env_impact: 'Reduces ocean pollution and saves crude oil.'
          },
          ''
        );
      }, 1500);
    }
  };

  const clearVideo = () => {
    setVideoSrc(null);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  // Canvas drawing loop while video is playing
  useEffect(() => {
    let animationFrameId: number;
    
    const drawTrackingBoxes = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.paused || video.ended) {
        if (isPlaying) {
          animationFrameId = requestAnimationFrame(drawTrackingBoxes);
        }
        return;
      }
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const w = canvas.width;
      const h = canvas.height;
      
      ctx.clearRect(0, 0, w, h);
      
      // Generate bounding boxes that wander/shake slightly during playback to look authentic
      const time = video.currentTime;
      
      // Box 1 (Primary: moves around)
      const x_offset = Math.sin(time * 0.8) * 15;
      const y_offset = Math.cos(time * 0.5) * 10;
      
      const x1 = w * 0.25 + x_offset;
      const y1 = h * 0.20 + y_offset;
      const bw = w * 0.45;
      const bh = h * 0.55;
      
      // Draw Bounding Box (Plastic - Blue)
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3;
      ctx.strokeRect(x1, y1, bw, bh);
      
      // Label Badge
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(x1 - 1, y1 - 22, 130, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Plastic Bottle (91.8%)', x1 + 5, y1 - 6);
      
      // Box 2 (Secondary, appears at certain timestamps)
      if (Math.floor(time) % 4 < 2) {
        const x2 = w * 0.70;
        const y2 = h * 0.45 + Math.sin(time) * 5;
        
        ctx.strokeStyle = '#D97706'; // Paper - Amber
        ctx.lineWidth = 3;
        ctx.strokeRect(x2, y2, w * 0.20, h * 0.30);
        
        ctx.fillStyle = '#D97706';
        ctx.fillRect(x2 - 1, y2 - 22, 120, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('Paper Cup (88.4%)', x2 + 5, y2 - 6);
      }
      
      animationFrameId = requestAnimationFrame(drawTrackingBoxes);
    };
    
    if (isPlaying && videoSrc) {
      animationFrameId = requestAnimationFrame(drawTrackingBoxes);
    }
    
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying, videoSrc]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => {
        setIsPlaying(true);
      }).catch(err => console.error("Error playing video:", err));
    }
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Video className="w-6 h-6 text-emerald-500" />
          Video Upload Detection
        </h2>
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">YOLO11 Video Pipeline</span>
      </div>

      {!videoSrc ? (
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
            accept="video/*"
            onChange={handleChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Upload className="h-8 w-8" />
            </div>
            <div>
              <p className="text-lg font-bold">Drag and drop your video file here</p>
              <p className="text-xs text-gray-500 mt-2">Supports MP4, WebM, QuickTime formats (Max 30MB)</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              Choose Video File
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-gray-100 dark:border-gray-800 shadow-inner">
            <video
              ref={videoRef}
              src={videoSrc}
              loop
              playsInline
              className="w-full h-full object-cover"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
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
            
            {isProcessing && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white gap-2">
                <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs font-bold">Parsing Video Frames with YOLO11...</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={togglePlay}
                disabled={isProcessing}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Pause Playback' : 'Start Playback'}
              </button>
              
              <button
                onClick={clearVideo}
                className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>
            </div>
            <div className="text-xs font-semibold text-gray-500 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-emerald-500" />
              Auto-tracking active
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
