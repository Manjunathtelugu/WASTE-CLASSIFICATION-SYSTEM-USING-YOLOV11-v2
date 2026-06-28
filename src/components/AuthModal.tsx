import React, { useState } from 'react';
import { X, Mail, Lock, User, KeyRound } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any, token: string) => void;
}

type AuthTab = 'login' | 'register' | 'forgot' | 'otp';

export default function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (activeTab === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email_or_user: email || username, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        onSuccess(data.user, data.token);
        onClose();
      } else if (activeTab === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        setMessage(data.message);
        setActiveTab('login');
      } else if (activeTab === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
        setMessage(data.message);
        // Autocomplete OTP in demo
        if (data.otp_demo) {
          setOtp(data.otp_demo);
        }
        setActiveTab('otp');
      } else if (activeTab === 'otp') {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp, new_password: password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'OTP verification failed');
        setMessage(data.message);
        setActiveTab('login');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md p-8 glass-panel animate-glow">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-3xl font-extrabold text-center mb-6 text-emerald-600 dark:text-emerald-400">
          {activeTab === 'login' && 'Welcome Back'}
          {activeTab === 'register' && 'Create Account'}
          {activeTab === 'forgot' && 'Reset Password'}
          {activeTab === 'otp' && 'Verify OTP'}
        </h2>

        {error && (
          <div className="p-3 mb-4 text-sm text-red-600 bg-red-100 rounded-lg dark:bg-red-900/30 dark:text-red-400">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 mb-4 text-sm text-green-600 bg-green-100 rounded-lg dark:bg-green-900/30 dark:text-green-400">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'register' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-gray-500">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  required
                  placeholder="john_doe"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg glass-input text-sm"
                />
              </div>
            </div>
          )}

          {(activeTab === 'login' || activeTab === 'register' || activeTab === 'forgot' || activeTab === 'otp') && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-gray-500">
                {activeTab === 'login' ? 'Email or Username' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type={activeTab === 'login' ? 'text' : 'email'}
                  required
                  placeholder={activeTab === 'login' ? 'admin or email@example.com' : 'email@example.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg glass-input text-sm"
                  disabled={activeTab === 'otp'}
                />
              </div>
            </div>
          )}

          {activeTab === 'otp' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-gray-500">One-Time Password (OTP)</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg glass-input text-sm font-mono tracking-widest text-center"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1 text-center">We have autocompleted the OTP from console logs for this demonstration.</p>
            </div>
          )}

          {(activeTab === 'login' || activeTab === 'register' || activeTab === 'otp') && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-gray-500">
                {activeTab === 'otp' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg glass-input text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-6 font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 active:scale-[0.98] transition-all flex items-center justify-center"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                {activeTab === 'login' && 'Sign In'}
                {activeTab === 'register' && 'Sign Up'}
                {activeTab === 'forgot' && 'Send Reset Code'}
                {activeTab === 'otp' && 'Reset & Verify'}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-2 text-xs">
          {activeTab === 'login' && (
            <>
              <button onClick={() => { setActiveTab('forgot'); setError(''); setMessage(''); }} className="text-emerald-500 hover:underline">
                Forgot password?
              </button>
              <div className="text-gray-500">
                New to the platform?{' '}
                <button onClick={() => { setActiveTab('register'); setError(''); setMessage(''); }} className="text-emerald-500 font-bold hover:underline">
                  Create an account
                </button>
              </div>
            </>
          )}

          {activeTab === 'register' && (
            <div className="text-gray-500">
              Already have an account?{' '}
              <button onClick={() => { setActiveTab('login'); setError(''); setMessage(''); }} className="text-emerald-500 font-bold hover:underline">
                Login here
              </button>
            </div>
          )}

          {(activeTab === 'forgot' || activeTab === 'otp') && (
            <button onClick={() => { setActiveTab('login'); setError(''); setMessage(''); }} className="text-emerald-500 font-bold hover:underline">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
