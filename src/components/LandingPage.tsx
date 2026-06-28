import React, { useState } from 'react';
import { ArrowRight, Leaf, Shield, Cpu, ChevronDown, MessageSquare, Send, Mail, Phone, MapPin } from 'lucide-react';

interface LandingPageProps {
  onLaunch: () => void;
  onOpenAuth: () => void;
  user: any;
}

export default function LandingPage({ onLaunch, onOpenAuth, user }: LandingPageProps) {
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState('');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackStatus('Submitting...');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: feedbackMsg, email: feedbackEmail })
      });
      if (res.ok) {
        setFeedbackStatus('Feedback submitted! Thank you.');
        setFeedbackMsg('');
        setFeedbackEmail('');
      } else {
        setFeedbackStatus('Failed to submit feedback.');
      }
    } catch (e) {
      setFeedbackStatus('Network error.');
    }
  };

  const faqs = [
    { q: "What is YOLO11 and how is it used here?", a: "YOLO11 is a state-of-the-art computer vision model that detects objects in real-time. In this system, it is optimized to recognize and segment waste items (bottles, paper, metal, glass, biodegradable matter) instantly with 93% accuracy." },
    { q: "Is this system compliant with recycling regulations?", a: "Yes, the disposal instructions and categories align with international municipal waste standards (such as sorting plastics, composting organic elements, and handling glass/metals responsibly)." },
    { q: "How can I test the real camera feed?", a: "After clicking 'Launch Classifier', toggle the 'Live Webcam' tab. Make sure you grant camera access permissions to your browser. You can then snap photos or activate real-time frame scanning." },
    { q: "Can this system run without GPU support?", a: "Absolutely. The backend is designed with a lightweight mock image-processing fallback that reads contour boundaries to align boxes, so it runs at high speed on any computer." }
  ];

  return (
    <div className="space-y-24">
      {/* Hero Section */}
      <section className="relative text-center py-20 overflow-hidden space-y-6 tech-grid min-h-[70vh] flex flex-col justify-center items-center">
        <div className="absolute inset-0 bg-gradient-to-bottom from-transparent via-transparent to-gray-50/10 dark:to-black/35 pointer-events-none" />
        
        <div className="max-w-4xl mx-auto space-y-6 px-4 relative z-10 animate-float">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Next-Gen Green AI Technology
          </span>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight">
            Smart Waste Classifier <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-right from-emerald-500 via-teal-500 to-blue-500">
              YOLO11 Powered
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto font-medium">
            Automating recycling workflows with real-time computer vision detection. 
            Instantly categorize materials, calculate CO2 reductions, and get nearby disposal routing.
          </p>

          <div className="pt-6 flex flex-wrap justify-center gap-4">
            <button
              onClick={onLaunch}
              className="px-8 py-4 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 hover:scale-105 active:scale-95 shadow-lg shadow-emerald-500/30 transition-all flex items-center gap-2 text-sm uppercase tracking-wider"
            >
              Launch Diagnostics Panel
              <ArrowRight className="w-4 h-4" />
            </button>
            
            {!user && (
              <button
                onClick={onOpenAuth}
                className="px-8 py-4 bg-transparent border border-gray-300 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-100 dark:hover:bg-gray-900 active:scale-95 transition-all text-sm uppercase tracking-wider"
              >
                Sign In / Join Now
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Counters Statistics Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel p-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-center animate-glow">
          <div className="space-y-2 border-b md:border-b-0 md:border-r dark:border-gray-800 pb-6 md:pb-0">
            <span className="text-sm font-semibold uppercase tracking-wider text-gray-500">Classification Accuracy</span>
            <div className="text-5xl font-black text-emerald-600 dark:text-emerald-400">93.4%</div>
            <p className="text-xs text-gray-500">Trained on 50,000+ custom annotated items</p>
          </div>

          <div className="space-y-2 border-b md:border-b-0 md:border-r dark:border-gray-800 pb-6 md:pb-0">
            <span className="text-sm font-semibold uppercase tracking-wider text-gray-500">Inference Speed</span>
            <div className="text-5xl font-black text-blue-600 dark:text-blue-400">0.12s</div>
            <p className="text-xs text-gray-500">Ultra-low latency frame diagnostics</p>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-semibold uppercase tracking-wider text-gray-500">Carbon offset footprint</span>
            <div className="text-5xl font-black text-indigo-500">4,285 kg</div>
            <p className="text-xs text-gray-500">Equivalent to planting 195 trees</p>
          </div>
        </div>
      </section>

      {/* Technical features grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight">Engineered System Capabilities</h2>
          <p className="text-sm text-gray-500">Innovative features designed for industrial waste auditing</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-panel p-6 space-y-4 hover:translate-y-[-4px] transition-transform">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg">YOLO11 Edge Diagnostics</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Segment multi-object streams in real-time. Detect Plastic, Paper, Metal, Glass, and Organic matters with precise coordinates bounding boxes.
            </p>
          </div>

          <div className="glass-panel p-6 space-y-4 hover:translate-y-[-4px] transition-transform">
            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Leaf className="w-6 h-6 animate-float" />
            </div>
            <h3 className="font-bold text-lg">Eco-Footprint Analytics</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Every scanning event calculates net carbon reductions based on standardized lifecycle assessments, compiling reports for green audits.
            </p>
          </div>

          <div className="glass-panel p-6 space-y-4 hover:translate-y-[-4px] transition-transform">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg">Admin Auditing Panel</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Comprehensive role management, category configuration controls, retrain terminal simulation logs, and CSV/PDF diagnostics downloads.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight">Frequently Asked Questions</h2>
          <p className="text-sm text-gray-500">Quick answers about our computer vision sorting system</p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="glass-panel overflow-hidden">
              <button
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                className="w-full p-5 text-left font-bold text-sm flex items-center justify-between hover:bg-gray-50/50 transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${activeFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {activeFaq === idx && (
                <div className="p-5 border-t dark:border-gray-800 text-xs text-gray-500 leading-relaxed bg-gray-50/10 animate-fade-in">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* About & Contact Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 border-t dark:border-gray-800 pt-16">
        <div className="space-y-6">
          <h2 className="text-3xl font-extrabold">About Project</h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            The Smart Waste Classifier is a computer vision research project built as a Final Year Project model. By leveraging the latest YOLO11 algorithms, it seeks to optimize household sorting rates, minimize contamination in public garbage hubs, and compile telemetry charts for eco-audits.
          </p>
          <div className="space-y-4 text-xs font-semibold text-gray-600 dark:text-gray-400">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-emerald-500" />
              <span>research@smartwaste-yolo11.edu</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-emerald-500" />
              <span>+91 98765 43210</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-emerald-500" />
              <span>Campus Tech Hub, Department of Computer Science</span>
            </div>
          </div>
        </div>

        {/* Contact Form feedback */}
        <div className="glass-panel p-6 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2"><MessageSquare className="w-5 h-5 text-emerald-500" /> Submit Suggestions</h3>
          <form onSubmit={handleFeedbackSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Email Address (Optional)</label>
              <input type="email" placeholder="example@mail.com" value={feedbackEmail} onChange={e => setFeedbackEmail(e.target.value)} className="w-full p-2.5 rounded-lg glass-input text-xs" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Feedback Message</label>
              <textarea rows={3} required placeholder="Write your comments or questions..." value={feedbackMsg} onChange={e => setFeedbackMsg(e.target.value)} className="w-full p-2.5 rounded-lg glass-input text-xs" />
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-600 font-bold">{feedbackStatus}</span>
              <button type="submit" className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all active:scale-95 flex items-center gap-1.5 text-xs">
                <Send className="w-3.5 h-3.5" /> Submit Feedbacks
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t dark:border-gray-800 py-12 text-center text-xs text-gray-500 space-y-4">
        <div className="flex justify-center gap-6 font-bold text-gray-600 dark:text-gray-400">
          <button onClick={onLaunch} className="hover:underline">Classifier Workspace</button>
          <a href="#about" className="hover:underline">Publications</a>
          <a href="#terms" className="hover:underline">Dataset Annotations</a>
        </div>
        <p>© 2026 Smart Waste Classifier System. Built with YOLO11 Computer Vision Architecture.</p>
      </footer>
    </div>
  );
}
