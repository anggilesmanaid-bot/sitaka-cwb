import React, { useState } from 'react';
import { X, Settings as SettingsIcon, User, Shield, Moon, Sun, Download, RotateCcw, Check } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: () => void;
  onReset: () => void;
  adminAvatar: string;
  onAvatarChange: (avatar: string) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  onExport,
  onReset,
  adminAvatar,
  onAvatarChange,
}: SettingsModalProps) {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'admin' | 'access' | 'theme' | 'data'>('admin');

  // Admin info state (persisted or local)
  const [adminName, setAdminName] = useState('Admin Wirabangsa');
  const [adminOrg, setAdminOrg] = useState('Yayasan Cahaya Wirabangsa');
  const [adminEmail, setAdminEmail] = useState('admin@cahayawirabangsa.id');
  const [adminPhone, setAdminPhone] = useState('081234567890');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvt) => {
        if (uploadEvt.target?.result) {
          onAvatarChange(uploadEvt.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Access control state
  const [role, setRole] = useState('Super Admin Yayasan');
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [auditLogEnabled, setAuditLogEnabled] = useState(true);

  // Theme state
  const [themeMode, setThemeMode] = useState<'mint' | 'light' | 'dark'>('mint');

  const [savedMsg, setSavedMsg] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(true);
    setTimeout(() => {
      setSavedMsg(false);
      onClose();
    }, 800);
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center">
              <SettingsIcon className="w-4 h-4" />
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Pengaturan SITAKA
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 mt-4 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'admin'
                ? 'bg-[#15803D] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Informasi Admin</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('access')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'access'
                ? 'bg-[#15803D] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Akses Sistem</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'theme'
                ? 'bg-[#15803D] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Tema Tampilan</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('data')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'data'
                ? 'bg-[#15803D] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Data &amp; Backup</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {activeTab === 'admin' && (
            <div className="space-y-3.5">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Profil &amp; Identitas Administrator
              </h4>
              <div className="flex items-center gap-4 py-2">
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-emerald-100 text-[#15803D] font-bold text-lg flex items-center justify-center border-2 border-emerald-200 shadow-sm shrink-0">
                  {adminAvatar ? (
                    <img src={adminAvatar} alt="Admin Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>CW</span>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Foto Profil Admin</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                    <span>Unggah Foto Baru</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                  <p className="text-[10px] text-slate-400 mt-1">Format PNG, JPG atau WebP (Maks 2MB)</p>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Administrator
                </label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Yayasan / Unit
                </label>
                <input
                  type="text"
                  value={adminOrg}
                  onChange={(e) => setAdminOrg(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Kontak
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
            </div>
          )}

          {activeTab === 'access' && (
            <div className="space-y-3.5">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Manajemen Akses &amp; Keamanan Sistem
              </h4>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran Akses (Role) Saat Ini
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputCls}
                >
                  <option value="Super Admin Yayasan">Super Admin Yayasan</option>
                  <option value="Operator Dapur SPPG">Operator Dapur SPPG</option>
                  <option value="Auditor Keuangan">Auditor Keuangan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Batas Waktu Sesi (Timeout)
                </label>
                <select
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(e.target.value)}
                  className={inputCls}
                >
                  <option value="30">30 Menit</option>
                  <option value="60">1 Jam</option>
                  <option value="240">4 Jam</option>
                  <option value="0">Tidak Pernah Logout Otomatis</option>
                </select>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Log Audit Aktivitas Sesi</p>
                  <p className="text-[11px] text-slate-500">Merekam perubahan data penting oleh admin</p>
                </div>
                <input
                  type="checkbox"
                  checked={auditLogEnabled}
                  onChange={(e) => setAuditLogEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#15803D]"
                />
              </div>
            </div>
          )}

          {activeTab === 'theme' && (
            <div className="space-y-3.5">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Pengaturan Tampilan &amp; Tema
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setThemeMode('mint')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'mint'
                      ? 'border-[#15803D] bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-[#15803D] text-white flex items-center justify-center mb-2">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900">Mint Aisle (Default)</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Hijau lembut &amp; bersih</p>
                </button>

                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'light'
                      ? 'border-[#15803D] bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center mb-2">
                    <Sun className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900">Terang Standar</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Latar putih bersih</p>
                </button>

                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'dark'
                      ? 'border-[#15803D] bg-slate-900 ring-2 ring-emerald-500/20 text-white'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center mb-2">
                    <Moon className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Mode Gelap</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Nyaman untuk malam</p>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Manajemen Data &amp; Pencadangan
              </h4>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-900">Ekspor Seluruh Data JSON</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Cadangkan seluruh database Dapur SPPG, Mitra, Relawan, dan Anggaran.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExport}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  Unduh Backup
                </button>
              </div>

              <div className="p-4 bg-rose-50/50 rounded-2xl border border-rose-200 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-rose-900">Reset Data ke Semula</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    Mengembalikan data ke set awal seed Yayasan Cahaya Wirabangsa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Reset Data ke Semula',
                      message: 'Reset seluruh data ke kondisi awal?',
                      confirmLabel: 'Reset Data',
                    });
                    if (ok) {
                      onReset();
                      onClose();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shrink-0 shadow-xs"
                >
                  Reset Data
                </button>
              </div>
            </div>
          )}

          {savedMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 text-center">
              Pengaturan berhasil disimpan!
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Tutup
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
