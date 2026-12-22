import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { signIn, resetPassword, resendConfirmation, signInDemo, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const errDesc = hashParams.get('error_description') || queryParams.get('error_description');
    if (errDesc) {
      if (errDesc.toLowerCase().includes('expired')) {
        setError('Your confirmation link has expired. Enter your email below and click "Resend confirmation email".');
        setNeedsConfirmation(true);
      } else {
        setError(errDesc);
      }
    } else if (hashParams.get('type') === 'signup' || queryParams.get('confirmed') === 'true') {
      setNotice('Email confirmed! You can now sign in with your credentials.');
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setNeedsConfirmation(false);
    setLoading(true);
    const res = await signIn(email, password);
    setLoading(false);
    if (res.error) {
      const lower = res.error.toLowerCase();
      if (lower.includes('email not confirmed')) {
        setNeedsConfirmation(true);
        setError('Your email is not confirmed yet. Please check your inbox or resend the confirmation email.');
      } else if (lower.includes('invalid login credentials')) {
        setError('Invalid email or password. Please double-check your credentials.');
      } else {
        setError(res.error);
      }
    } else {
      navigate('/');
    }
  }

  async function handleResendConfirmation() {
    if (!email) {
      setError('Enter your email address first to resend the confirmation email.');
      return;
    }
    setResending(true);
    setError('');
    setNotice('');
    const res = await resendConfirmation(email);
    setResending(false);
    if (res.error) {
      setError(res.error);
    } else {
      setNotice('Confirmation email sent! Please check your inbox and spam folder.');
      setNeedsConfirmation(false);
    }
  }

  async function handleForgotPassword() {
    if (!email) {
      setError('Enter your email address first to reset your password.');
      return;
    }
    setError('');
    const res = await resetPassword(email);
    if (res.error) {
      setError(res.error);
    } else {
      setNotice('Password reset instructions sent to your email.');
    }
  }

  function handleDemoLogin() {
    signInDemo();
    navigate('/');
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
          Coordinator Sign In
        </h1>
        <p className="text-sm text-[#464554] mb-6">
          Access the AI-powered timetable disruption & rescue workspace.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm space-y-2">
            <p>{error}</p>
            {needsConfirmation && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={resending}
                className="text-xs font-semibold underline text-[#93000A] hover:opacity-80 disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend confirmation email'}
              </button>
            )}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3 rounded-lg bg-[#DCFCE7] text-[#14532D] text-sm">{notice}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#464554]">
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-medium text-[#0051D5] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#2A14B4]/20 focus:border-[#2A14B4]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {isDemoMode && (
          <div className="mt-4 pt-4 border-t border-[#D5D9E4]">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full py-2.5 px-4 rounded-lg bg-[#EEF2FF] hover:bg-[#E3DFFF] text-[#2A14B4] font-semibold text-sm transition-colors"
            >
              Continue as Demo Coordinator
            </button>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[#464554]">
          New coordinator?{' '}
          <Link to="/signup" className="font-semibold text-[#2A14B4] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
