import React, { useState, useEffect } from 'react';
import { Home, Compass, BarChart3, ShieldAlert, LogIn, LogOut, Sun, Moon, Database, HelpCircle, History, Info, Trash2, Cpu, User } from 'lucide-react';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import ImageUploader from './components/ImageUploader';
import WebcamDetector from './components/WebcamDetector';
import VideoDetector from './components/VideoDetector';
import BatchDetector from './components/BatchDetector';
import DashboardAnalytics from './components/DashboardAnalytics';
import AdminPanel from './components/AdminPanel';
import AdvancedFeatures from './components/AdvancedFeatures';
import SmartRecyclingCard from './components/SmartRecyclingCard';

type MainView = 'landing' | 'dashboard' | 'analytics' | 'admin' | 'profile';
type ClassifierMode = 'single' | 'webcam' | 'video' | 'batch';

export default function App() {
  // Theme State
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  // Auth State
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token');
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Router State
  const [currentView, setCurrentView] = useState<MainView>('landing');
  const [classifierMode, setClassifierMode] = useState<ClassifierMode>('single');

  // Classification Results States
  const [activeResult, setActiveResult] = useState<any>(null);
  const [activeGPSLocator, setActiveGPSLocator] = useState(false);

  // System Stats Telemetry State
  const [dashboardStats, setDashboardStats] = useState<any>(null);

  // Sync Theme Class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Fetch Dashboard Stats and History
  const fetchStats = async () => {
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/history', { headers });
      if (res.ok) {
        const data = await res.json();
        setDashboardStats(data);
      }
    } catch (e) {
      console.error("Error fetching stats:", e);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token, activeResult]);

  const handleAuthSuccess = (authUser: any, authToken: string) => {
    setUser(authUser);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(authUser));
    localStorage.setItem('token', authToken);
    fetchStats();
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setCurrentView('landing');
    setDashboardStats(null);
    setActiveResult(null);
  };

  const triggerMockClassification = (category: string, confidence: number, metadata: any, imageUrl: string = '') => {
    setActiveResult({
      category,
      confidence,
      metadata,
      imageUrl: imageUrl || '/uploads/mock_waste.png'
    });
  };

  const deleteHistoryRecord = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this scan from history?")) return;
    try {
      const res = await fetch(`/api/history/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchStats();
        if (activeResult && activeResult.id === id) {
          setActiveResult(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient text-gray-800 dark:text-gray-100">
      
      {/* Sidebar Navbar */}
      <aside className="w-full md:w-64 shrink-0 bg-white/70 dark:bg-gray-900/60 border-b md:border-b-0 md:border-r border-gray-100 dark:border-gray-800 backdrop-blur-md flex flex-col justify-between py-6 px-4 z-40">
        <div className="space-y-8">
          {/* Logo Brand */}
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black text-xl animate-float">
              W
            </div>
            <div>
              <span className="font-extrabold text-sm block tracking-wider uppercase text-emerald-600 dark:text-emerald-400">GreenAI</span>
              <span className="text-[10px] text-gray-500 font-bold block uppercase tracking-widest">YOLO11 Waste Audits</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <button
              onClick={() => setCurrentView('landing')}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-3 ${
                currentView === 'landing'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Home className="w-4 h-4" />
              Main Hub Home
            </button>

            <button
              onClick={() => setCurrentView('dashboard')}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-3 ${
                currentView === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Compass className="w-4 h-4 animate-float" />
              Classifier Diagnostics
            </button>

            <button
              onClick={() => setCurrentView('analytics')}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-3 ${
                currentView === 'analytics'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics Dashboard
            </button>

            {user?.is_admin && (
              <button
                onClick={() => setCurrentView('admin')}
                className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-3 ${
                  currentView === 'admin'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                Admin Panel Center
              </button>
            )}
          </nav>
        </div>

        {/* User profile / System config */}
        <div className="space-y-4 pt-6 border-t dark:border-gray-800">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">UI Theme</span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
            </button>
          </div>

          <div className="px-1.5">
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                    {user.username[0].toUpperCase()}
                  </div>
                  <div className="text-left leading-none">
                    <span className="font-bold text-xs block truncate max-w-[120px]">{user.username}</span>
                    <span className="text-[9px] text-gray-500 uppercase font-black tracking-widest">{user.is_admin ? 'Admin' : 'User'}</span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-xs font-bold flex items-center justify-center gap-2 border border-red-500/20 active:scale-95 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md shadow-emerald-500/20"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In / Join
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 overflow-y-auto">
        {currentView === 'landing' && (
          <LandingPage
            onLaunch={() => setCurrentView('dashboard')}
            onOpenAuth={() => setAuthModalOpen(true)}
            user={user}
          />
        )}

        {currentView === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            {/* Header Title */}
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Classification Workspace</span>
              <h1 className="text-4xl font-extrabold tracking-tight mt-1">YOLO11 Diagnostics Engine</h1>
            </div>

            {/* Mode Selectors */}
            <div className="flex bg-gray-100 dark:bg-gray-900/60 p-1.5 rounded-xl border dark:border-gray-800 max-w-md">
              <button onClick={() => setClassifierMode('single')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${classifierMode === 'single' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>Image Upload</button>
              <button onClick={() => setClassifierMode('webcam')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${classifierMode === 'webcam' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>Webcam Feed</button>
              <button onClick={() => setClassifierMode('video')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${classifierMode === 'video' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>Video Scan</button>
              <button onClick={() => setClassifierMode('batch')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${classifierMode === 'batch' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>Batch Mode</button>
            </div>

            {/* Classification Modules Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
              <div className="space-y-6">
                {classifierMode === 'single' && (
                  <ImageUploader
                    authToken={token}
                    onClassification={(res) => setActiveResult(res)}
                  />
                )}
                
                {classifierMode === 'webcam' && (
                  <WebcamDetector
                    authToken={token}
                    onDetectionResult={(cat, conf, meta, img) => triggerMockClassification(cat, conf, meta, img)}
                  />
                )}

                {classifierMode === 'video' && (
                  <VideoDetector
                    onDetectionResult={(cat, conf, meta, img) => triggerMockClassification(cat, conf, meta, img)}
                  />
                )}

                {classifierMode === 'batch' && (
                  <BatchDetector
                    authToken={token}
                    onViewDetails={(cat, conf, meta, img) => triggerMockClassification(cat, conf, meta, img)}
                  />
                )}

                {/* Advanced Telemetry Panel */}
                <AdvancedFeatures
                  onTriggerClassification={(cat, conf, meta) => triggerMockClassification(cat, conf, meta)}
                  activeGPSLocator={activeGPSLocator}
                  setActiveGPSLocator={setActiveGPSLocator}
                />
              </div>

              {/* Sidebar result card and details */}
              <div className="space-y-6">
                {activeResult ? (
                  <SmartRecyclingCard
                    category={activeResult.category}
                    confidence={activeResult.confidence}
                    metadata={activeResult.metadata}
                    onLocateBin={() => {
                      setActiveGPSLocator(true);
                      // Scroll to advanced features widget
                    }}
                  />
                ) : (
                  <div className="glass-panel p-12 text-center text-gray-500 space-y-4">
                    <Cpu className="w-16 h-16 text-gray-300 dark:text-gray-700 mx-auto animate-float" />
                    <div>
                      <h3 className="font-bold text-lg text-gray-700 dark:text-gray-300">Awaiting YOLO Diagnostic</h3>
                      <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">Upload an image, snap a webcam frames capture, or simulate a barcode scan to query instructions.</p>
                    </div>
                  </div>
                )}

                {/* History list for current logged-in user / guest */}
                {dashboardStats && dashboardStats.history && (
                  <div className="glass-panel p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                      <History className="w-4.5 h-4.5 text-emerald-500" />
                      Audited History Logs
                    </h3>

                    <div className="divide-y dark:divide-gray-800 max-h-[280px] overflow-y-auto pr-2 space-y-3">
                      {dashboardStats.history.map((h: any) => (
                        <div key={h.id} className="flex items-center justify-between pt-3 first:pt-0 gap-4">
                          <div className="flex items-center gap-3">
                            {h.image_path ? (
                              <img src={`/uploads/${h.image_path}`} alt="" className="w-10 h-10 object-cover rounded-lg border dark:border-gray-800" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-400">AI</div>
                            )}
                            <div className="text-left">
                              <span className="font-bold text-xs block">{h.category}</span>
                              <span className="text-[10px] text-gray-500 block">Conf: {h.confidence}% | Saved {h.carbon_saved}kg CO2</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => deleteHistoryRecord(h.id)}
                              className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded transition-colors"
                              title="Delete Scan Log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {dashboardStats.history.length === 0 && (
                        <div className="text-center py-10 text-gray-500 text-xs">No classification logs found. Scan something to populate history logs.</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {currentView === 'analytics' && (
          <div className="space-y-8 animate-fade-in">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Diagnostic Analytics</span>
              <h1 className="text-4xl font-extrabold tracking-tight mt-1">System Metrics & Dashboard</h1>
            </div>
            <DashboardAnalytics stats={dashboardStats} />
          </div>
        )}

        {currentView === 'admin' && user?.is_admin && (
          <div className="space-y-8 animate-fade-in">
            <AdminPanel authToken={token} />
          </div>
        )}
      </main>

      {/* Auth overlay modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}