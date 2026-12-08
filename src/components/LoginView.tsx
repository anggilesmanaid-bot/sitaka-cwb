import React, { useState } from 'react';
import { ArrowRight, ClipboardList, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { AuthSession, authenticateUser } from '../utils/auth';

interface LoginViewProps {
  onLoginSuccess: (session: AuthSession) => void;
  onOpenPublicRelawanForm: () => void;
}

export function LoginView({ onLoginSuccess, onOpenPublicRelawanForm }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const result = authenticateUser(username, password);
    if (result.ok) {
      onLoginSuccess(result.session);
    } else {
      setErrorMsg(result.error);
    }
  };

  return (
    <div className="min-h-screen aisle-canvas flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-4">
        <div className="aisle-card rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl overflow-hidden border border-emerald-200/80 bg-white flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg"
                alt="Logo Yayasan Cahaya Wirabangsa"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                SITAKA
              </h1>
              <p className="text-xs text-slate-500">
                Sistem Tata Kelola · Yayasan Cahaya Wirabangsa
              </p>
            </div>
          </div>

          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Masuk ke Panel Manajemen
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan akun Admin Yayasan atau akun Pengurus yang terdaftar.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors shadow-xs"
            >
              <span>Masuk ke Aplikasi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="rounded-xl bg-emerald-50/55 dark:bg-emerald-950/35 backdrop-blur-md border border-emerald-200/60 dark:border-emerald-700/35 p-3 flex items-start gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
            <div className="text-slate-600 leading-relaxed">
              <p className="font-semibold text-slate-800">Akses Default Admin</p>
              <p className="font-mono text-[11px] mt-0.5">
                Username: <strong className="text-[#15803D]">admin</strong> · Password:{' '}
                <strong className="text-[#15803D]">admin123</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Public Link Formulir Pendaftaran Relawan */}
        <div className="aisle-card rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">Pendaftaran Relawan &amp; SDM SPPG</p>
            <p className="text-[11px] text-slate-500">
              Isi formulir relawan langsung tanpa perlu login admin
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPublicRelawanForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/65 dark:bg-slate-800/65 backdrop-blur-md hover:bg-emerald-50/80 border border-white/70 dark:border-emerald-500/30 text-[#15803D] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Buka Formulir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
