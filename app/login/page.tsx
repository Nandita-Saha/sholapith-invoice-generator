'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Feather,
  Eye,
  EyeOff,
  Lock,
  User,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Flower2,
  CheckCircle2,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      username,
      password,
      redirect: false,
    });

    if (result?.ok) {
      router.push('/');
      router.refresh();
    } else {
      setError('Invalid username or password. Please verify credentials.');
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8"
      style={{
        backgroundColor: '#17396B',
        backgroundImage: `
          radial-gradient(circle at 10% 20%, rgba(198, 161, 91, 0.15) 0%, transparent 40%),
          radial-gradient(circle at 90% 80%, rgba(198, 161, 91, 0.12) 0%, transparent 45%),
          linear-gradient(135deg, #10274a 0%, #17396B 50%, #0d1e38 100%)
        `,
      }}
    >
      {/* Decorative Sholapith Floral Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Subtle decorative circles with gold tint */}
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full border border-amber-500/10"
          style={{ background: 'radial-gradient(circle, rgba(198, 161, 91, 0.08) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full border border-amber-500/10"
          style={{ background: 'radial-gradient(circle, rgba(198, 161, 91, 0.06) 0%, transparent 70%)' }}
        />
      </div>

      {/* Main Container */}
      <div className="w-full max-w-4xl relative z-10 bg-white rounded-3xl shadow-2xl border border-amber-900/10 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px]">
        {/* LEFT COLUMN: Brand Story & Heritage Panel (5 Cols) */}
        <div
          className="md:col-span-5 p-8 sm:p-10 flex flex-col justify-between text-white relative overflow-hidden"
          style={{
            backgroundColor: '#17396B',
            backgroundImage: `
              radial-gradient(circle at top right, rgba(198,161,91,0.2) 0%, transparent 60%),
              linear-gradient(180deg, #17396B 0%, #0e2445 100%)
            `,
          }}
        >
          {/* Subtle Sholapith floral watermarks */}
          <div className="absolute top-4 right-4 opacity-10">
            <Flower2 className="w-36 h-36" style={{ color: '#C6A15B' }} />
          </div>
          <div className="absolute -bottom-10 -left-10 opacity-10">
            <Feather className="w-44 h-44" style={{ color: '#C6A15B' }} />
          </div>

          {/* Top Brand Header */}
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 mb-6 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" style={{ color: '#C6A15B' }} />
              <span className="text-xs font-medium tracking-wider uppercase text-amber-200">
                Bengal Handicraft Studio
              </span>
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg border border-amber-300/30"
                style={{ background: 'linear-gradient(135deg, #C6A15B 0%, #a4813f 100%)' }}
              >
                <Feather className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white leading-tight">
                  Nupur Invoice Studio
                </h1>
                <p className="text-xs text-amber-200/80 font-medium">
                  Billing & Studio Management
                </p>
              </div>
            </div>

            <div className="h-0.5 w-16 mb-6" style={{ background: '#C6A15B' }} />

            <h2 className="text-lg font-semibold text-white/95 leading-snug mb-3">
              Nupur Bagchi Saha <br />
              <span style={{ color: '#C6A15B' }}>(Sholapith Artist)</span>
            </h2>

            <p className="text-xs text-white/70 leading-relaxed">
              Exquisite handcrafted Bengali Sholapith art, bridal topors, mukuts, floral chalchitra, and heritage ornamental creations.
            </p>
          </div>

          {/* Highlights */}
          <div className="relative z-10 my-8 space-y-3">
            {[
              'Instant A4 GST/Non-GST Invoice Generation',
              'Product Library with Image Show/Hide',
              'Live Advance & Due Balance Tracking',
            ].map((feature, idx) => (
              <div key={idx} className="flex items-center gap-2.5 text-xs text-white/85">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: '#C6A15B' }} />
                <span>{feature}</span>
              </div>
            ))}
          </div>

          {/* Bottom Security Badge */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-white/60">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Authorized Owner Access Portal</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Sign In Form (7 Cols) */}
        <div
          className="md:col-span-7 p-8 sm:p-12 flex flex-col justify-center"
          style={{ backgroundColor: '#FCFAF6' }}
        >
          <div className="max-w-md w-full mx-auto">
            {/* Header */}
            <div className="mb-6">
              <span
                className="text-xs uppercase font-bold tracking-widest px-2.5 py-1 rounded-md mb-2 inline-block"
                style={{ backgroundColor: '#EBF0F8', color: '#17396B' }}
              >
                Owner Portal
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold" style={{ color: '#17396B' }}>
                Welcome Back
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Sign in to manage invoices, products, and studio settings.
              </p>
            </div>

            {/* Quick-Fill Credentials Helper Card */}
            <div
              className="mb-6 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              style={{ backgroundColor: '#F8F4EB', borderColor: '#E5DED0' }}
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Default Credentials
                </p>
                <p className="text-xs text-gray-600 mt-0.5 font-mono">
                  User: <span className="font-semibold text-gray-900 bg-white/70 px-1.5 py-0.5 rounded">admin</span> &nbsp;|&nbsp;
                  Pass: <span className="font-semibold text-gray-900 bg-white/70 px-1.5 py-0.5 rounded">admin123</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUsername('admin');
                  setPassword('admin123');
                  setError('');
                }}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all shadow-xs hover:opacity-90 active:scale-95 cursor-pointer whitespace-nowrap"
                style={{ background: '#C6A15B' }}
              >
                Auto-Fill
              </button>
            </div>

            {/* Error Notification */}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200/80 flex items-start gap-3 text-sm text-red-700 animate-in fade-in duration-200">
                <span className="text-base leading-none">⚠️</span>
                <div className="flex-1">
                  <p className="font-semibold text-xs uppercase tracking-wider text-red-800">Authentication Failed</p>
                  <p className="text-xs text-red-600 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="Enter owner username"
                    className="w-full pl-10 pr-4 py-3 bg-white rounded-xl border text-sm text-gray-900 placeholder:text-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all duration-150"
                    style={{ borderColor: '#E5DED0' }}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter owner password"
                    className="w-full pl-10 pr-11 py-3 bg-white rounded-xl border text-sm text-gray-900 placeholder:text-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all duration-150"
                    style={{ borderColor: '#E5DED0' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-6 rounded-xl font-semibold text-sm text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #17396B 0%, #10274a 100%)',
                  border: '1px solid rgba(198, 161, 91, 0.4)',
                }}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in securely...
                  </span>
                ) : (
                  <>
                    <span>Sign In to Studio</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            {/* Hint Box for Owner */}
            <div
              className="mt-8 p-3.5 rounded-xl border text-xs text-gray-500 flex items-center justify-between"
              style={{ backgroundColor: '#F3EFE6', borderColor: '#E8E0D0' }}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span>Protected by Owner Session Auth</span>
              </div>
              <span className="font-mono text-[11px] text-gray-400">v1.0 • Sholapith</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
