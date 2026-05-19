import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, Apple, ChevronLeft, Ticket, Loader2, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';

export default function SignUpPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!name || !email || !password) {
      setError('All fields are required.');
      return;
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!agreedTerms) {
      setError('You must agree to the Terms and Privacy Policy.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/', { replace: true });
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-950 min-h-screen flex flex-col items-center relative overflow-hidden font-sans">
      {/* Background Decorative Elements */}
      <div className="fixed top-0 right-0 -z-10 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[150px] opacity-50"></div>
      <div className="fixed bottom-0 left-0 -z-10 w-[800px] h-[800px] bg-slate-900/40 rounded-full blur-[130px] opacity-30"></div>

      {/* Top Bar Navigation */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-0 w-full z-50 bg-slate-950/80 backdrop-blur-3xl border-b border-slate-900 flex items-center justify-between px-6 sm:px-10 h-24"
      >
        <Link to="/login" className="w-14 h-14 flex items-center justify-center rounded-2xl hover:bg-slate-900 border border-slate-900 transition-all active:scale-90 group text-slate-400 hover:text-white">
          <ChevronLeft className="h-7 w-7 group-hover:-translate-x-1 transition-transform" />
        </Link>
        <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate('/')}>
           <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-indigo-600/20">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="font-black text-white tracking-widest uppercase italic text-lg lg:text-xl">Tiketmu</span>
        </div>
        <div className="w-14"></div>
      </motion.header>

      <main className="flex-grow pt-40 pb-32 px-6 max-w-lg mx-auto w-full z-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-16 text-center"
        >
          <h2 className="text-4xl lg:text-6xl font-display font-black text-white tracking-tighter uppercase italic leading-none mb-6">Create <br/> <span className="text-indigo-600">Protocol</span></h2>
          <p className="text-slate-500 font-black text-[11px] uppercase tracking-[0.2em] italic opacity-70 leading-relaxed">System initialization: Unlock elite classifications and seamless strategic distribution nodes.</p>
        </motion.div>

        {error && (
          <motion.div 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="mb-10 p-6 bg-rose-600/5 border border-rose-600/20 rounded-[2rem] flex items-start gap-4"
          >
            <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-[11px] font-black text-rose-600 uppercase tracking-widest italic">{error}</p>
          </motion.div>
        )}

        <form className="space-y-8" onSubmit={handleSubmit}>
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] ml-2 italic opacity-60" htmlFor="full_name">Legal Construct Name</label>
            <div className="relative group">
              <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-indigo-600 transition-colors h-5 w-5" />
              <input 
                id="full_name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900 shadow-inner border border-slate-800 focus:border-indigo-600/50 rounded-[1.5rem] py-6 pl-16 pr-6 font-black text-[13px] tracking-tight transition-all focus:ring-2 focus:ring-indigo-600/10 text-white outline-none placeholder:text-slate-800" 
                placeholder="OPERATIVE FULL NAME" 
                type="text"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] ml-2 italic opacity-60" htmlFor="email">Digital Comm Port</label>
            <div className="relative group">
              <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-indigo-600 transition-colors h-5 w-5" />
              <input 
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900 shadow-inner border border-slate-800 focus:border-indigo-600/50 rounded-[1.5rem] py-6 pl-16 pr-6 font-black text-[13px] tracking-tight transition-all focus:ring-2 focus:ring-indigo-600/10 text-white outline-none placeholder:text-slate-800" 
                placeholder="NAME@PROTOCOL.COM" 
                type="email"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] ml-2 italic opacity-60" htmlFor="password">Authorization Cipher</label>
            <div className="relative group">
              <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-indigo-600 transition-colors h-5 w-5" />
              <input 
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 shadow-inner border border-slate-800 focus:border-indigo-600/50 rounded-[1.5rem] py-6 pl-16 pr-16 font-black text-[13px] tracking-tight transition-all focus:ring-2 focus:ring-indigo-600/10 text-white outline-none placeholder:text-slate-800" 
                placeholder="MIN. 8 SYMBOLS" 
                type={showPassword ? "text" : "password"}
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-700 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-4 px-2 pt-4">
             <div className="relative flex items-center shrink-0">
                <input 
                  id="terms" 
                  type="checkbox" 
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="peer w-6 h-6 rounded-lg bg-slate-900 border-2 border-slate-800 text-indigo-600 focus:ring-0 transition-all cursor-pointer appearance-none checked:bg-indigo-600 checked:border-indigo-600" 
                />
                <div className="absolute w-6 h-6 pointer-events-none hidden peer-checked:flex items-center justify-center text-white">
                   <ArrowRight className="w-3 h-3 -rotate-45" />
                </div>
             </div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.1em] italic leading-relaxed cursor-pointer opacity-70" htmlFor="terms">
              I acknowledge the <span className="text-white hover:underline">Strategic Treaty</span> and <span className="text-white hover:underline">Privacy Node Protocol</span>.
            </label>
          </div>

          <button 
            type="submit"
            disabled={isSubmitting || !name || !email.includes('@') || password.length < 8 || !agreedTerms}
            className="w-full bg-indigo-600 hover:bg-white text-white hover:text-slate-950 py-7 rounded-[1.8rem] font-black text-[12px] uppercase tracking-[0.5em] italic flex items-center justify-center gap-4 transition-all duration-500 active:scale-[0.98] shadow-[0_30px_60px_-15px_rgba(79,70,229,0.4)] mt-6"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin" />
                <span>INITIALIZING...</span>
              </>
            ) : (
              <>
                <span>INITIALIZE SYNC</span>
                <ArrowRight className="h-6 w-6" />
              </>
            )}
          </button>
        </form>

        <div className="relative my-16 py-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-900"></div>
          </div>
          <div className="relative flex justify-center text-[9px] font-black uppercase tracking-[0.5em] italic text-slate-800">
            <span className="bg-slate-950 px-8">VECTOR UPLINK</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <button className="flex items-center justify-center gap-4 h-16 bg-slate-900 border border-slate-800 rounded-[1.5rem] active:scale-95 transition-all shadow-sm hover:border-slate-700 group">
            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuBFomCCujSelVExahfGgd3kann1DcEQTgM0psYlMAJ3nWtx4kzfJN77JYivHdABdvTpijSUIWXVVs8h3D8wsCjqBduaTBsxSnv83UUT6qgHjNvLRURvC32410FgJyQjrUyTbrZzPHsYw_h16W3QA0jPOLPC47gNrqYZgeyfXsECNHqgAWKvOlNRO30dftXbpJhHo3_P2c9qsv3z74SZGKQaSLHvlhKLcNhkacGO2ifJEKaC9oLks2GxGPCSU6apsu7reNJfDyylUGIK" alt="Google" className="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity" />
            <span className="text-[10px] font-black text-slate-500 group-hover:text-white uppercase tracking-widest italic">Google</span>
          </button>
          <button className="flex items-center justify-center gap-4 h-16 bg-slate-900 border border-slate-800 rounded-[1.5rem] active:scale-95 transition-all shadow-sm hover:border-slate-700 group">
            <Apple className="h-5 w-5 text-slate-500 group-hover:text-white" />
            <span className="text-[10px] font-black text-slate-500 group-hover:text-white uppercase tracking-widest italic">Apple</span>
          </button>
        </div>

        <div className="mt-16 text-center">
          <p className="text-[11px] font-black text-slate-600 uppercase tracking-[0.1em] italic">
            Existing asset profile? 
            <Link to="/login" className="text-indigo-600 font-black ml-2 hover:text-white transition-colors">INITIATE UPLINK</Link>
          </p>
        </div>
      </main>

      <div className="fixed top-0 right-0 -z-10 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>
      <div className="fixed bottom-0 left-0 -z-10 w-80 h-80 bg-slate-100 rounded-full blur-[100px] opacity-30"></div>
    </div>
  );
}
