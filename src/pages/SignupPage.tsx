import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const res = await signUp(email, password, fullName);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.needsEmailConfirmation) {
      setNotice('Account created! Please check your email and click the confirmation link before signing in.');
    } else {
      navigate('/');
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F9FF] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#D5D9E4] shadow-sm p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#2A14B4] flex items-center justify-center text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-display font-semibold text-xl text-[#0B1C30]">ClassRescue</span>
        </div>

        <h1 className="font-display text-2xl font-semibold text-[#0B1C30] mb-1">
          Create Coordinator Account
        </h1>
        <p className="text-sm text-[#464554] mb-6">
          Set up your department timetable coordination workspace.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">{error}</div>
        )}
        {notice && (
          <div className="mb-4 p-3 rounded-lg bg-[#DCFCE7] text-[#14532D] text-sm">{notice}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#464554] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#777586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. A. Sharma"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#2A14B4]/20 focus:border-[#2A14B4]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#464554] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#777586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coordinator@college.edu"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#2A14B4]/20 focus:border-[#2A14B4]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#464554] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#2A14B4]/20 focus:border-[#2A14B4]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <span>{loading ? 'Creating account...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#464554]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#2A14B4] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
