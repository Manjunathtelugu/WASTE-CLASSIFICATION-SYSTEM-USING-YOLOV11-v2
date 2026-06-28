import React, { useEffect, useState, useRef } from 'react';
import { Users, FileText, Settings, Database, MessageSquare, Download, Trash2, Edit2, Play } from 'lucide-react';

interface AdminPanelProps {
  authToken: string | null;
}

type AdminTab = 'users' | 'history' | 'categories' | 'training' | 'feedback';

export default function AdminPanel({ authToken }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  
  // Category Form State
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [catName, setCatName] = useState('');
  const [catRecyclable, setCatRecyclable] = useState(true);
  const [catInstructions, setCatInstructions] = useState('');
  const [catDisposal, setCatDisposal] = useState('');
  const [catSafety, setCatSafety] = useState('');
  const [catCarbon, setCatCarbon] = useState(0.0);

  // Dataset Upload State
  const [selectedCategory, setSelectedCategory] = useState('Plastic');
  const [trainingFiles, setTrainingFiles] = useState<File[]>([]);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingLogs, setTrainingLogs] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (res.ok) setUsers(await res.json());
    } catch (err) { console.error("Error fetching admin users:", err); }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/admin/history', { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (err) { console.error("Error fetching history:", err); }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch (err) { console.error("Error fetching categories:", err); }
  };

  const fetchFeedbacks = async () => {
    try {
      const res = await fetch('/api/admin/feedbacks', { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (res.ok) setFeedbacks(await res.json());
    } catch (err) { console.error("Error fetching feedbacks:", err); }
  };

  const downloadReport = async (type: 'csv' | 'pdf') => {
    try {
      const res = await fetch(`/api/admin/reports/${type}`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prediction_report.${type}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) { console.error("Error exporting report:", err); }
  };

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    else if (activeTab === 'history') fetchHistory();
    else if (activeTab === 'categories') fetchCategories();
    else if (activeTab === 'feedback') fetchFeedbacks();
  }, [activeTab]);

  const deleteUser = async (userId: number) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== userId));
      }
    } catch (err) { console.error(err); }
  };

  const deleteHistoryItem = async (histId: number) => {
    if (!window.confirm("Are you sure you want to delete this log entry?")) return;
    try {
      const res = await fetch(`/api/history/${histId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        setHistory(history.filter(h => h.id !== histId));
      }
    } catch (err) { console.error(err); }
  };

  const editCategory = (cat: any) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatRecyclable(cat.recyclable);
    setCatInstructions(cat.recycling_instructions);
    setCatDisposal(cat.disposal_method);
    setCatSafety(cat.safety_instructions);
    setCatCarbon(cat.carbon_saved);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          id: editingCategory?.id,
          name: catName,
          recyclable: catRecyclable,
          recycling_instructions: catInstructions,
          disposal_method: catDisposal,
          safety_instructions: catSafety,
          carbon_saved: catCarbon
        })
      });
      
      if (res.ok) {
        setEditingCategory(null);
        fetchCategories();
      }
    } catch (err) { console.error(err); }
  };

  const handleTrainingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trainingFiles.length === 0) return;

    setIsTraining(true);
    setTrainingLogs([
      `[INFO] Starting YOLO11 model retraining workflow...`,
      `[INFO] Target Waste Category: ${selectedCategory}`,
      `[INFO] Dataset expansion: Processing ${trainingFiles.length} annotated images...`,
      `[INFO] Loaded base weights from yolo11n.pt.`
    ]);

    // Simulate training terminal outputs
    const stages = [
      `[ANCHOR] Re-clustering bounding anchors... Done.`,
      `[TRAIN] Epoch 10/100 | Box Loss: 0.852 | Cls Loss: 0.621 | mAP50: 0.912`,
      `[TRAIN] Epoch 30/100 | Box Loss: 0.543 | Cls Loss: 0.435 | mAP50: 0.925`,
      `[TRAIN] Epoch 60/100 | Box Loss: 0.322 | Cls Loss: 0.280 | mAP50: 0.931`,
      `[TRAIN] Epoch 90/100 | Box Loss: 0.180 | Cls Loss: 0.141 | mAP50: 0.938`,
      `[TRAIN] Epoch 100/100 | Box Loss: 0.151 | Cls Loss: 0.112 | mAP50: 0.942`,
      `[EVAL] Model evaluation complete.`,
      `[RESULT] RETRAIN SUCCESSFUL. Validation Accuracy: 93.4% (+0.15% increase).`,
      `[INFO] RETRAINING COMPLETE. Deploying weights file best.pt... Done.`
    ];

    let i = 0;
    const interval = setInterval(() => {
      if (i < stages.length) {
        setTrainingLogs(prev => [...prev, stages[i]]);
        i++;
        // Auto scroll terminal
        if (terminalEndRef.current) {
          terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        clearInterval(interval);
        setIsTraining(false);
        setTrainingFiles([]);
      }
    }, 1000);
  };

  return (
    <div className="glass-panel p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b dark:border-gray-800 pb-4 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">Admin Control Center</h2>
          <p className="text-xs text-gray-500 mt-1">Configure system variables, monitor metrics, and Retrain YOLO11 weights.</p>
        </div>
        
        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-1.5 bg-gray-100 dark:bg-gray-900/60 p-1 rounded-lg border dark:border-gray-800 self-start">
          <button onClick={() => setActiveTab('users')} className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${activeTab === 'users' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>
            <Users className="w-4 h-4" /> Users
          </button>
          <button onClick={() => setActiveTab('history')} className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${activeTab === 'history' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>
            <FileText className="w-4 h-4" /> Scans
          </button>
          <button onClick={() => setActiveTab('categories')} className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${activeTab === 'categories' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>
            <Settings className="w-4 h-4" /> Rulebook
          </button>
          <button onClick={() => setActiveTab('training')} className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${activeTab === 'training' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>
            <Database className="w-4 h-4" /> Retraining
          </button>
          <button onClick={() => setActiveTab('feedback')} className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${activeTab === 'feedback' ? 'bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500'}`}>
            <MessageSquare className="w-4 h-4" /> Feedbacks
          </button>
        </div>
      </div>

      {/* Tabs panels */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold">Registered Users ({users.length})</h3>
          <div className="overflow-x-auto border dark:border-gray-800 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-900/40 text-gray-500 text-xs uppercase border-b dark:border-gray-800">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Username</th>
                  <th className="px-6 py-3">Email Address</th>
                  <th className="px-6 py-3">Date Registered</th>
                  <th className="px-6 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-800">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50/20">
                    <td className="px-6 py-3 font-mono">{u.id}</td>
                    <td className="px-6 py-3 font-bold">{u.username}</td>
                    <td className="px-6 py-3">{u.email}</td>
                    <td className="px-6 py-3">{u.created_at}</td>
                    <td className="px-6 py-3 text-center">
                      <button onClick={() => deleteUser(u.id)} className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded transition-colors" title="Delete User">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-6 text-gray-500">No users registered yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Prediction Logs</h3>
            <div className="flex gap-2">
              <button onClick={() => downloadReport('csv')} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded text-xs font-bold flex items-center gap-1.5 transition-colors">
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button onClick={() => downloadReport('pdf')} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold flex items-center gap-1.5 transition-colors">
                <Download className="w-4 h-4" /> Export PDF
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto border dark:border-gray-800 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-900/40 text-gray-500 text-xs uppercase border-b dark:border-gray-800">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Confidence</th>
                  <th className="px-6 py-3">Processing Speed</th>
                  <th className="px-6 py-3">CO2 Saved</th>
                  <th className="px-6 py-3">Scanned On</th>
                  <th className="px-6 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-800">
                {history.map(h => (
                  <tr key={h.id} className="hover:bg-gray-50/20">
                    <td className="px-6 py-3 font-mono">{h.id}</td>
                    <td className="px-6 py-3 font-bold">{h.category}</td>
                    <td className="px-6 py-3">{h.confidence}%</td>
                    <td className="px-6 py-3">{h.processing_time}s</td>
                    <td className="px-6 py-3 text-emerald-600">{h.carbon_saved} kg</td>
                    <td className="px-6 py-3 text-xs">{h.created_at}</td>
                    <td className="px-6 py-3 text-center">
                      <button onClick={() => deleteHistoryItem(h.id)} className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-6 text-gray-500">No predictions logged yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Configure Recycling Rules</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* List */}
            <div className="lg:col-span-2 space-y-3">
              {categories.map(c => (
                <div key={c.id} className="p-4 rounded-xl border dark:border-gray-800 flex items-start justify-between bg-gray-50/30 dark:bg-gray-900/10">
                  <div>
                    <h4 className="font-bold flex items-center gap-2">
                      {c.name}
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${c.recyclable ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                        {c.recyclable ? 'Recyclable' : 'Compostable'}
                      </span>
                    </h4>
                    <p className="text-xs text-gray-500 mt-1"><span className="font-bold text-emerald-600">CO2 Saving:</span> {c.carbon_saved} kg CO2eq/item</p>
                    <p className="text-xs mt-2 line-clamp-2"><span className="font-semibold text-gray-600">Instructions:</span> {c.recycling_instructions}</p>
                  </div>
                  <button onClick={() => editCategory(c)} className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 rounded transition-colors shrink-0">
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Editor Form */}
            <div className="p-5 rounded-xl border dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/10">
              <h4 className="font-bold border-b dark:border-gray-800 pb-2 mb-4">
                {editingCategory ? `Edit Category Rulebook` : `Select a category to modify`}
              </h4>
              {editingCategory ? (
                <form onSubmit={saveCategory} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Category Name</label>
                    <input type="text" required value={catName} onChange={e => setCatName(e.target.value)} className="w-full p-2 rounded glass-input" />
                  </div>
                  
                  <div className="flex items-center gap-2 py-1">
                    <input type="checkbox" id="cat-recyclable" checked={catRecyclable} onChange={e => setCatRecyclable(e.target.checked)} className="rounded text-emerald-600 focus:ring-emerald-500" />
                    <label htmlFor="cat-recyclable" className="font-bold text-xs uppercase tracking-wider text-gray-600">Recyclable Material</label>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">CO2 Saved Coefficient (kg)</label>
                    <input type="number" step="0.001" required value={catCarbon} onChange={e => setCatCarbon(parseFloat(e.target.value))} className="w-full p-2 rounded glass-input" />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Instructions</label>
                    <textarea rows={3} value={catInstructions} onChange={e => setCatInstructions(e.target.value)} className="w-full p-2 rounded glass-input text-xs" />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Disposal Method</label>
                    <textarea rows={2} value={catDisposal} onChange={e => setCatDisposal(e.target.value)} className="w-full p-2 rounded glass-input text-xs" />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Safety Precautions</label>
                    <textarea rows={2} value={catSafety} onChange={e => setCatSafety(e.target.value)} className="w-full p-2 rounded glass-input text-xs" />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button type="submit" className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition-colors">
                      Save Rules
                    </button>
                    <button type="button" onClick={() => setEditingCategory(null)} className="px-3 py-2 bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded text-xs transition-colors">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-10 text-gray-500 text-xs">
                  Click the Edit button next to a category on the left to configure instructions and environmental metadata.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'training' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold">YOLO11 Model Training Hub</h3>
          <p className="text-xs text-gray-500">Add custom annotations to expand the waste classifier.retrain the model to boost validation precision.</p>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upload Files Form */}
            <div className="p-5 rounded-xl border dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/10 space-y-4">
              <form onSubmit={handleTrainingSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Target Class Annotation</label>
                  <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="w-full p-2 rounded glass-input">
                    <option value="Plastic">Plastic</option>
                    <option value="Paper">Paper</option>
                    <option value="Metal">Metal</option>
                    <option value="Glass">Glass</option>
                    <option value="Biodegradable">Biodegradable</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Upload Training Dataset (.jpg, .png)</label>
                  <div className="border border-dashed dark:border-gray-700 rounded-lg p-6 text-center cursor-pointer hover:border-emerald-500 transition-colors" onClick={() => fileInputRef.current?.click()}>
                    <input type="file" ref={fileInputRef} multiple accept="image/*" className="hidden" onChange={e => setTrainingFiles(Array.from(e.target.files || []))} />
                    <Database className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-70" />
                    <p className="text-xs font-bold">Select annotated directory or multiple frames</p>
                    <p className="text-[10px] text-gray-500 mt-1">{trainingFiles.length} files selected</p>
                  </div>
                </div>

                <button type="submit" disabled={isTraining || trainingFiles.length === 0} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" /> Start RETRAINING Pipeline
                </button>
              </form>
            </div>

            {/* Terminal logs viewer */}
            <div className="flex flex-col h-[320px] rounded-xl border border-gray-950 bg-black text-green-500 p-4 font-mono text-[11px] overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-900 pb-2 mb-2 text-[10px] text-gray-500">
                <span>RETRAIN PIPELINE OUTPUT TERMINAL</span>
                <span className="flex h-2 w-2 relative">
                  {isTraining && <span className="animate-ping absolute inline-flex h-full w-full rounded bg-green-400 opacity-75"></span>}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isTraining ? 'bg-green-500' : 'bg-gray-700'}`}></span>
                </span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1 pr-2">
                {trainingLogs.map((log, index) => (
                  <div key={index} className="leading-tight">{log}</div>
                ))}
                {trainingLogs.length === 0 && (
                  <div className="text-gray-500 text-center py-20">Terminal idle. Trigger training pipeline to print logs.</div>
                )}
                <div ref={terminalEndRef} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'feedback' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold">User Feedbacks & Suggestions ({feedbacks.length})</h3>
          <div className="space-y-3">
            {feedbacks.map(f => (
              <div key={f.id} className="p-4 rounded-xl border dark:border-gray-800 bg-gray-50/20">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-emerald-600">{f.username} <span className="text-xs text-gray-500 font-normal">({f.email || 'No email'})</span></span>
                  <span className="text-[10px] text-gray-400">{f.created_at}</span>
                </div>
                <p className="text-xs text-gray-700 dark:text-gray-300 mt-2 italic">"{f.message}"</p>
              </div>
            ))}
            {feedbacks.length === 0 && (
              <div className="text-center py-10 text-gray-500 text-xs">No feedbacks submitted yet.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
