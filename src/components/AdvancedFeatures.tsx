import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, MapPin, Compass, Trash, AlertTriangle, ScanBarcode, Type, Volume2, Info } from 'lucide-react';

interface AdvancedFeaturesProps {
  onTriggerClassification: (category: string, confidence: number, metadata: any) => void;
  activeGPSLocator: boolean;
  setActiveGPSLocator: (val: boolean) => void;
}

export default function AdvancedFeatures({ onTriggerClassification, activeGPSLocator, setActiveGPSLocator }: AdvancedFeaturesProps) {
  const [activeWidget, setActiveWidget] = useState<'voice' | 'gps' | 'iot' | 'ocr'>('voice');
  
  // 1. Voice Assistant State
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState('Click mic and say something like "Explain plastic" or "Identify metal".');
  const recognitionRef = useRef<any>(null);

  // Sync external GPS locator trigger with active widget tab
  useEffect(() => {
    if (activeGPSLocator) {
      setActiveWidget('gps');
      setActiveGPSLocator(false);
    }
  }, [activeGPSLocator, setActiveGPSLocator]);

  // 2. IoT Telemetry State
  const [binLevels, setBinLevels] = useState({
    Plastic: { level: 42, temp: 24, weight: 12 },
    Paper: { level: 78, temp: 22, weight: 18 },
    Metal: { level: 15, temp: 25, weight: 8 },
    Organics: { level: 92, temp: 29, weight: 34 }
  });

  // 3. GPS Map Bins State
  const [selectedDepot, setSelectedDepot] = useState<any>(null);
  const depots = [
    { id: 1, name: "Metro Recycling Hub", distance: "120m", coordinates: "Sector 4, Main Rd", accepts: "Plastic, Paper, Glass, Metal", hours: "08:00 AM - 08:00 PM" },
    { id: 2, name: "Eco-Depot organics", distance: "340m", coordinates: "Green Avenue, lane 2", accepts: "Biodegradable, Yard Waste", hours: "09:00 AM - 05:00 PM" },
    { id: 3, name: "Smart Metal Scraps", distance: "850m", coordinates: "Industrial Bypass", accepts: "Metal, Electronics, Glass", hours: "10:00 AM - 07:00 PM" }
  ];

  // 4. Barcode / OCR Simulation State
  const [barcodeResult, setBarcodeResult] = useState<string | null>(null);
  const [ocrTextResult, setOcrTextResult] = useState<string | null>(null);

  // Beep sound function using Web Audio API
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1000, audioCtx.currentTime); // 1000Hz frequency
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15); // beep duration 0.15s
    } catch (e) {
      console.warn("AudioContext block by browser permissions:", e);
    }
  };

  // Text-To-Speech engine
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Web Speech recognition setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';
      
      rec.onstart = () => {
        setIsListening(true);
        setVoiceText("Listening for command...");
      };
      
      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        setVoiceText(`You said: "${transcript}"`);
        handleVoiceCommand(transcript);
      };
      
      rec.onerror = (e: any) => {
        console.error("Speech Recognition error:", e);
        setIsListening(false);
        setVoiceText("Speech recognition failed or timed out.");
      };
      
      rec.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = rec;
    }
  }, []);

  const handleVoiceCommand = (command: string) => {
    if (command.includes('plastic')) {
      const text = "Plastic waste is recyclable. Instructions: Rinse container to clear food residue, compress the bottle, and place in blue bin.";
      speakText(text);
      onTriggerClassification('Plastic', 95.0, {
        recyclable: true,
        instructions: 'Rinse out container. Compress it. Dispose in the blue recycling bin.',
        disposal: 'Curb-side recycling collection.',
        safety: 'Verify it doesn\'t contain hazardous residues.',
        carbon_saved: 0.05,
        env_impact: 'Reduces ocean pollution and saves crude oil.'
      });
    } else if (command.includes('paper') || command.includes('cardboard')) {
      const text = "Paper is recyclable. Instructions: Ensure paper is clean and dry, flatten boxes, and place in yellow bin.";
      speakText(text);
      onTriggerClassification('Paper', 94.0, {
        recyclable: true,
        instructions: 'Ensure paper is clean and dry. Flatten cardboard boxes.',
        disposal: 'Place in paper recycling bin.',
        safety: 'Do not recycle grease-stained paper.',
        carbon_saved: 0.03,
        env_impact: 'Prevents deforestation, reduces landfill methane.'
      });
    } else if (command.includes('metal') || command.includes('can')) {
      const text = "Metal cans are recyclable. Rinse clean, empty cans completely, and place in metal recycling bin.";
      speakText(text);
      onTriggerClassification('Metal', 96.5, {
        recyclable: true,
        instructions: 'Rinse cans clean. Empty completely. Metal lids go in grey bin.',
        disposal: 'Place in metal recycling bin.',
        safety: 'Be careful of sharp edges on cans.',
        carbon_saved: 0.08,
        env_impact: 'Saves 95% of energy required to make new aluminum.'
      });
    } else if (command.includes('glass')) {
      const text = "Glass is recyclable. Rinse clean, remove caps, and place in designated green glass recycling bin.";
      speakText(text);
      onTriggerClassification('Glass', 92.0, {
        recyclable: true,
        instructions: 'Rinse glass jars and bottles. Separate metal caps.',
        disposal: 'Place in green glass bin.',
        safety: 'Handle carefully to avoid cuts and injury.',
        carbon_saved: 0.04,
        env_impact: 'Can be recycled endlessly without loss of quality.'
      });
    } else if (command.includes('biodegradable') || command.includes('food') || command.includes('organic')) {
      const text = "Organic items are compostable. Collect in compostable bags and dispose in organic bin.";
      speakText(text);
      onTriggerClassification('Biodegradable', 97.0, {
        recyclable: false,
        instructions: 'Collect in compostable bag. Include fruit skins, coffee grounds.',
        disposal: 'Organic compost bin.',
        safety: 'Avoid putting meats/oils to prevent pests.',
        carbon_saved: 0.02,
        env_impact: 'Nutrients enrich agricultural soil naturally.'
      });
    } else if (command.includes('bin') || command.includes('locate') || command.includes('gps')) {
      speakText("Locating nearest sorting hubs.");
      setActiveGPSLocator(true);
      setActiveWidget('gps');
    } else if (command.includes('assistant') || command.includes('hello')) {
      speakText("Hello. I am your Smart Recycling Assistant. Say explain plastic or scan bin to query details.");
    } else {
      speakText("Command not recognized. Try say explain plastic or locate bins.");
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
  };

  // IoT telemetry interval update simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setBinLevels(prev => {
        const update = (v: any) => {
          const delta = (Math.random() - 0.45) * 2;
          const newL = Math.min(100, Math.max(0, Math.round(v.level + delta)));
          return { level: newL, temp: Math.round(v.temp + (Math.random()-0.5)), weight: Math.max(0, Math.round(v.weight + delta * 0.4)) };
        };
        return {
          Plastic: update(prev.Plastic),
          Paper: update(prev.Paper),
          Metal: update(prev.Metal),
          Organics: update(prev.Organics)
        };
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Barcode / Scanner simulation trigger
  const runBarcodeScan = (type: 'soda' | 'cereal' | 'milk') => {
    playBeep();
    if (type === 'soda') {
      setBarcodeResult("ALUMINUM SODA CAN [UPC: 012000045618] -> Metal Category");
      onTriggerClassification('Metal', 98.2, {
        recyclable: true,
        instructions: 'Rinse can, empty contents fully. Place in grey bin.',
        disposal: 'Metal curbside recycling.',
        safety: 'Watch for sharp tab rims.',
        carbon_saved: 0.08,
        env_impact: 'Aluminum is 100% recyclable infinitely.'
      });
    } else if (type === 'cereal') {
      setBarcodeResult("CARDBOARD CEREAL BOX [UPC: 038000596542] -> Paper Category");
      onTriggerClassification('Paper', 97.4, {
        recyclable: true,
        instructions: 'Ensure box is flat. Discard the internal wax plastic bag.',
        disposal: 'Yellow recycling bin.',
        safety: 'Keep cardboard clean and dry.',
        carbon_saved: 0.03,
        env_impact: 'Reduces tree felling and paper mill emissions.'
      });
    } else if (type === 'milk') {
      setBarcodeResult("HDPE MILK JUG [UPC: 078564010255] -> Plastic Category");
      onTriggerClassification('Plastic', 96.0, {
        recyclable: true,
        instructions: 'Rinse jug thoroughly, crush flat to conserve bin space.',
        disposal: 'Blue recycling bin.',
        safety: 'Remove caps, sort caps in red/orange bin.',
        carbon_saved: 0.05,
        env_impact: 'Prevents plastic microparticles polluting oceans.'
      });
    }
  };

  // OCR Simulator
  const runOCRScan = (text_content: string) => {
    playBeep();
    setOcrTextResult(`OCR Text Captured: "${text_content}"`);
    
    if (text_content.includes('PETE 1') || text_content.includes('PET 1')) {
      onTriggerClassification('Plastic', 95.0, {
        recyclable: true,
        instructions: 'Polyester PET packaging. Rinse clean, flatten container, place in blue bin.',
        disposal: 'Blue recycling bin.',
        safety: 'Remove label wrappers if they are non-PET.',
        carbon_saved: 0.05,
        env_impact: 'PET can be shredded and turned into clean synthetic fiber.'
      });
    } else if (text_content.includes('PAP 20')) {
      onTriggerClassification('Paper', 94.0, {
        recyclable: true,
        instructions: 'Corrugated cardboard material. Keep dry, crush flat.',
        disposal: 'Yellow bin or backyard composter.',
        safety: 'Must not contain sticky food stains.',
        carbon_saved: 0.03,
        env_impact: 'Saves landfill airspace volume.'
      });
    }
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between border-b dark:border-gray-800 pb-3 gap-2">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Compass className="w-5 h-5 text-emerald-500 animate-float" />
          IoT & Advanced Assistant Suite
        </h3>
        
        {/* Navigation toggles */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-900/60 p-0.5 rounded-lg text-xs">
          <button onClick={() => setActiveWidget('voice')} className={`px-2.5 py-1 rounded font-bold transition-all ${activeWidget === 'voice' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400' : 'text-gray-500'}`}>Voice</button>
          <button onClick={() => { setActiveWidget('gps'); }} className={`px-2.5 py-1 rounded font-bold transition-all ${activeWidget === 'gps' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400' : 'text-gray-500'}`}>GPS Bins</button>
          <button onClick={() => setActiveWidget('iot')} className={`px-2.5 py-1 rounded font-bold transition-all ${activeWidget === 'iot' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400' : 'text-gray-500'}`}>IoT Bins</button>
          <button onClick={() => setActiveWidget('ocr')} className={`px-2.5 py-1 rounded font-bold transition-all ${activeWidget === 'ocr' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400' : 'text-gray-500'}`}>OCR/Barcode</button>
        </div>
      </div>

      {/* Widget panels */}
      {activeWidget === 'voice' && (
        <div className="p-4 rounded-xl bg-gray-50/20 border border-gray-100 dark:border-gray-800 flex flex-col items-center text-center space-y-4">
          <div className="relative">
            <button
              onClick={toggleListening}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                isListening 
                  ? 'bg-red-500 text-white animate-pulse shadow-red-500/50' 
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 shadow-emerald-500/30'
              } shadow-lg`}
            >
              {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7 animate-float" />}
            </button>
          </div>
          <div>
            <h4 className="font-bold text-sm">AI Speech Assistant</h4>
            <p className="text-xs text-gray-500 mt-2 px-6 max-w-sm italic">"{voiceText}"</p>
          </div>
          {isListening && (
            <div className="flex gap-1 justify-center">
              <span className="w-1.5 h-4 bg-emerald-500 rounded animate-pulse" style={{ animationDelay: '0.1s' }}></span>
              <span className="w-1.5 h-6 bg-emerald-500 rounded animate-pulse" style={{ animationDelay: '0.3s' }}></span>
              <span className="w-1.5 h-3 bg-emerald-500 rounded animate-pulse" style={{ animationDelay: '0.5s' }}></span>
            </div>
          )}
        </div>
      )}

      {activeWidget === 'gps' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-500" />
            <h4 className="font-bold text-sm">GPS Recycling Depot Finder (Local Map Area)</h4>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Visual Mini Map layout */}
            <div className="relative h-[200px] border dark:border-gray-800 rounded-xl overflow-hidden tech-grid bg-white dark:bg-gray-950 flex items-center justify-center">
              {/* Geolocation center tracker */}
              <div className="absolute top-1/2 left-1/3 w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500 flex items-center justify-center">
                <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping"></div>
                <div className="absolute w-2.5 h-2.5 bg-blue-500 rounded-full"></div>
              </div>
              
              {/* Depot Pin 1 */}
              <button onClick={() => setSelectedDepot(depots[0])} className="absolute top-[40%] left-[65%] text-red-500 hover:scale-110 transition-transform">
                <MapPin className="w-6 h-6 drop-shadow-md fill-red-500/30" />
              </button>
              
              {/* Depot Pin 2 */}
              <button onClick={() => setSelectedDepot(depots[1])} className="absolute top-[75%] left-[20%] text-emerald-500 hover:scale-110 transition-transform">
                <MapPin className="w-6 h-6 drop-shadow-md fill-emerald-500/30" />
              </button>

              {/* Depot Pin 3 */}
              <button onClick={() => setSelectedDepot(depots[2])} className="absolute top-[20%] left-[80%] text-indigo-500 hover:scale-110 transition-transform">
                <MapPin className="w-6 h-6 drop-shadow-md fill-indigo-500/30" />
              </button>
              
              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded text-[9px] text-white">Click pins to view Depot Rules</div>
            </div>

            {/* Depot details card */}
            <div className="p-4 border dark:border-gray-800 rounded-xl bg-gray-50/20 flex flex-col justify-center">
              {selectedDepot ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b dark:border-gray-800 pb-1.5">
                    <span className="font-bold text-sm text-emerald-600">{selectedDepot.name}</span>
                    <span className="font-black text-[10px] uppercase bg-emerald-500/10 px-1.5 py-0.5 rounded text-emerald-500">{selectedDepot.distance}</span>
                  </div>
                  <p><span className="text-gray-500">Address:</span> {selectedDepot.coordinates}</p>
                  <p><span className="text-gray-500">Accepted Items:</span> {selectedDepot.accepts}</p>
                  <p><span className="text-gray-500">Hours:</span> {selectedDepot.hours}</p>
                  <button className="w-full mt-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[10px] uppercase flex items-center justify-center gap-1">
                    Get Navigation Path Directions
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-500 text-xs py-8 space-y-2">
                  <Compass className="w-8 h-8 mx-auto opacity-50" />
                  <p>Click on map pins to view directions and accepted items of nearby recycling bins.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeWidget === 'iot' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Trash className="w-5 h-5 text-emerald-500" />
            <h4 className="font-bold text-sm">Smart Bins IoT Level Telemetry Simulator</h4>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(binLevels).map(([bin, data]: any) => {
              const isFull = data.level > 90;
              let barColor = 'bg-blue-500';
              if (bin === 'Paper') barColor = 'bg-yellow-500';
              else if (bin === 'Metal') barColor = 'bg-slate-500';
              else if (bin === 'Organics') barColor = 'bg-emerald-500';
              
              return (
                <div key={bin} className="p-4 rounded-xl border dark:border-gray-800 bg-gray-50/20 text-center space-y-3 relative overflow-hidden">
                  {isFull && (
                    <div className="absolute top-1.5 right-1.5 text-amber-500 animate-pulse" title="Bin capacity exceeded! Triggering collection alert.">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  )}
                  <span className="text-xs font-bold block">{bin} Hub</span>
                  
                  {/* Bin Fill Tube */}
                  <div className="mx-auto w-12 h-20 rounded-lg border dark:border-gray-800 bg-gray-200 dark:bg-gray-800 relative overflow-hidden flex items-end">
                    <div className={`${barColor} w-full transition-all duration-1000`} style={{ height: `${data.level}%` }}></div>
                    <div className="absolute inset-0 flex items-center justify-center font-black text-xs mix-blend-difference text-white">{data.level}%</div>
                  </div>

                  <div className="text-[10px] text-gray-500 leading-tight space-y-0.5">
                    <p>Weight: {data.weight} kg</p>
                    <p>Temp: {data.temp}°C</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeWidget === 'ocr' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5 text-emerald-500" />
            <h4 className="font-bold text-sm">Product Barcode & OCR Label Diagnostics</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Barcode scanner */}
            <div className="p-4 border dark:border-gray-800 rounded-xl bg-gray-50/20 space-y-3 text-xs">
              <span className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1"><ScanBarcode className="w-4 h-4" /> Barcode Reader Simulator</span>
              <p className="text-gray-500">Pick a barcode to scan and query details from manufacturing database.</p>
              
              <div className="flex flex-wrap gap-2 pt-1">
                <button onClick={() => runBarcodeScan('soda')} className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-bold rounded">Soda Can</button>
                <button onClick={() => runBarcodeScan('cereal')} className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-bold rounded">Cereal Box</button>
                <button onClick={() => runBarcodeScan('milk')} className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-bold rounded">Milk Jug</button>
              </div>

              {barcodeResult && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-lg font-mono font-bold leading-tight mt-2 flex items-start gap-2">
                  <Volume2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{barcodeResult}</span>
                </div>
              )}
            </div>

            {/* OCR Label scanner */}
            <div className="p-4 border dark:border-gray-800 rounded-xl bg-gray-50/20 space-y-3 text-xs">
              <span className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1"><Type className="w-4 h-4" /> OCR Packaging Label Scanner</span>
              <p className="text-gray-500">Identify recycling stamps directly from packaging text marks (e.g. stamp codes).</p>
              
              <div className="flex flex-wrap gap-2 pt-1">
                <button onClick={() => runOCRScan('MATERIAL CODE: PETE 1 | ECO-STAMP APPROVED')} className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-bold rounded">Scan Bottle Label</button>
                <button onClick={() => runOCRScan('RECYCLING CLASSIFICATION: PAP 20 | DRY CORRUGATED')} className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-bold rounded">Scan Box Stamp</button>
              </div>

              {ocrTextResult && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-600 rounded-lg font-mono font-bold leading-tight mt-2 flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{ocrTextResult}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
