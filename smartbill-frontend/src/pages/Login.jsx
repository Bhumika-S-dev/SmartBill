import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  ShoppingBag,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  Receipt,
  BarChart3,
  Boxes,
  Sun,
  Moon,
  UserPlus,
  LogIn,
} from 'lucide-react';

function getPasswordStrength(pw) {
  if (!pw) return { label: '', color: 'bg-neutral-200', width: 'w-0' };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', color: 'bg-rose-500', width: 'w-1/3' };
  if (score <= 2) return { label: 'Fair', color: 'bg-amber-500', width: 'w-2/3' };
  return { label: 'Strong', color: 'bg-emerald-500', width: 'w-full' };
}

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@smartbill.com');
  const [password, setPassword] = useState('admin123');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    if (nextMode === 'register') {
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
    } else {
      setEmail('admin@smartbill.com');
      setPassword('admin123');
    }
  };

  const handleDemoSelect = (demoEmail, demoPass) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters)');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await login(email.trim(), password, rememberMe);
        toast.success(`Welcome back, ${res.user?.name || 'User'}!`);
      } else {
        const res = await register(name.trim(), email.trim(), password, rememberMe);
        toast.success(`Account created! Signed in as ${res.user?.name}.`);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div className="flex min-h-screen bg-[#F8F8F8] dark:bg-[#0B0B0B] font-sans transition-colors">
      {/* Left Brand Showcase Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[54%] relative flex-col justify-between bg-[#111111] text-white p-12 overflow-hidden border-r border-neutral-800">
        {/* Subtle Architectural Grid Pattern */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-black shadow-lg">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight">SmartBill Pro</h1>
            <p className="text-[11px] text-neutral-400 font-medium uppercase tracking-widest">
              Enterprise Retail POS
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-neutral-200 mb-4">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              GST Compliant • Spring Boot + MongoDB
            </span>
            <h2 className="text-4xl font-black tracking-tight leading-[1.15]">
              Precision retail billing, inventory &amp; profit analytics.
            </h2>
            <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
              Built for modern Indian retail stores. Manage 180+ catalog SKUs, calculate CGST/SGST &amp; IGST
              automatically, print A4 PDFs or 80mm thermal receipts, and audit stock movements in real time.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <Receipt className="h-5 w-5 text-emerald-400 mb-2" />
              <p className="text-xs font-bold">Dual Invoices</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">A4 PDF &amp; 80mm POS thermal prints</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <Boxes className="h-5 w-5 text-blue-400 mb-2" />
              <p className="text-xs font-bold">Live Stock Audit</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">Atomic deductions &amp; low-stock alerts</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <BarChart3 className="h-5 w-5 text-amber-400 mb-2" />
              <p className="text-xs font-bold">Profit Insights</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">COGS margin &amp; sales velocity</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-neutral-500 border-t border-neutral-800 pt-6">
          <span>Currency: INR (₹) • Intra &amp; Inter-State GST</span>
          <span>Secured with BCrypt &amp; JWT</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8 relative">
        {/* Theme toggle top-right */}
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute top-5 right-5 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shadow-sm"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="text-center mb-6 lg:hidden">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black mb-3 shadow-md">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-[#111111] dark:text-white">SmartBill Pro</h1>
            <p className="mt-1 text-xs text-[#737373] dark:text-neutral-400">
              Shopping Bill Generator &amp; Retail Inventory System
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-7 sm:p-8 shadow-xl">
            {/* Mode Switcher Tabs: Sign In / Create Account */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#111111] text-[#111111] dark:text-white shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#111111] text-[#111111] dark:text-white shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">
                {mode === 'login' ? 'Welcome back' : 'Create a POS staff account'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {mode === 'login'
                  ? 'Sign in with your administrator or cashier credentials'
                  : 'Register a new Cashier account to start billing immediately'}
              </p>
            </div>

            {/* Quick Demo Fill (Login mode only) */}
            {mode === 'login' && (
              <div className="mb-5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 p-3 border border-neutral-200 dark:border-neutral-700/60">
                <p className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 mb-2 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Quick Demo Credentials:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDemoSelect('admin@smartbill.com', 'admin123')}
                    className={`px-2.5 py-2 rounded-lg text-left border transition-all ${
                      email === 'admin@smartbill.com'
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-black border-transparent shadow-sm'
                        : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <span className="block text-[11px] font-bold">Admin (Full Access)</span>
                    <span className="block text-[10px] opacity-75 font-mono">admin123</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoSelect('cashier@smartbill.com', 'cashier123')}
                    className={`px-2.5 py-2 rounded-lg text-left border transition-all ${
                      email === 'cashier@smartbill.com'
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-black border-transparent shadow-sm'
                        : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <span className="block text-[11px] font-bold">Cashier (POS Staff)</span>
                    <span className="block text-[10px] opacity-75 font-mono">cashier123</span>
                  </button>
                </div>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 p-3 text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-400">
                      <User className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="e.g., Bhumika S"
                      className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 py-2.5 pl-9 pr-3 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 outline-none focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@smartbill.com"
                    className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 py-2.5 pl-9 pr-3 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 outline-none focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Password *
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 py-2.5 pl-9 pr-10 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 outline-none focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {mode === 'register' && password && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                      <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                    </div>
                    <span className="text-[10px] font-semibold text-neutral-500">{strength.label}</span>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-400">
                        <Lock className="h-4 w-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        placeholder="Re-enter password"
                        className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 py-2.5 pl-9 pr-3 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 outline-none focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 px-3 py-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                    Role assigned: <strong className="text-neutral-900 dark:text-white">CASHIER (POS Staff)</strong>.
                    Administrators can manage additional staff roles in Settings.
                  </div>
                </>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-neutral-600 dark:text-neutral-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                  />
                  <span>Remember me</span>
                </label>
                <span className="text-[11px] text-neutral-400">JWT Auth</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] dark:bg-white py-2.5 text-xs font-bold text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all shadow-md disabled:opacity-50 mt-2"
              >
                <span>
                  {loading
                    ? mode === 'login'
                      ? 'Authenticating...'
                      : 'Creating Account...'
                    : mode === 'login'
                    ? 'Sign In to SmartBill Pro'
                    : 'Create Account & Sign In'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-[11px] text-neutral-400 dark:text-neutral-600">
            SmartBill Pro Retail POS System • Java Spring Boot &amp; MongoDB
          </p>
        </div>
      </div>
    </div>
  );
}
