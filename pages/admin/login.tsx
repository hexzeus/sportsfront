import { useState } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { Lock, User, AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { isAdmin } from '../../lib/api';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured) { setError('Supabase is not configured for this deployment yet.'); return; }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) { setError('Invalid email or password.'); return; }
    try {
      if (!(await isAdmin())) {
        await supabase.auth.signOut();
        setError('This account is not authorized for the admin panel.');
        return;
      }
      router.push('/admin');
    } catch {
      setError('Admin access is not configured yet. Complete the Supabase setup instructions.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-dark-blue to-slate-900 text-gray-200 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-dark-blue/10 to-slate-900/20 pointer-events-none" />
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-5" />
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-br from-black to-slate-900 text-gray-200 shadow-2xl rounded-lg p-8 md:p-10 max-w-md w-full relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-gray-500 to-slate-400 uppercase">Admin Login</h1>
          <p className="text-gray-400 mt-4">Sign in with the admin account.</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-blue-400 mb-2">Email</label>
            <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-blue-700 bg-zinc-800 rounded-lg" autoComplete="username" required /></div>
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-400 mb-2">Password</label>
            <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-blue-700 bg-zinc-800 rounded-lg" autoComplete="current-password" required /></div>
          </div>
          {error && <p className="text-red-400 text-center flex items-center justify-center"><AlertTriangle className="mr-2" size={18} />{error}</p>}
          <motion.button type="submit" className="w-full py-3 bg-gradient-to-r from-blue-600 to-slate-600 text-white font-bold rounded-lg">Login</motion.button>
        </form>
      </motion.div>
    </div>
  );
}
