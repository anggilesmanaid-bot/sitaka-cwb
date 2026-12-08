import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  Sun,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { getMissingFirebaseEnvKeys, isFirebaseConfigured } from '../firebase';
import { CloudBackupMeta } from '../services/backupService';
import { ThemeMode } from '../types/cahayaGizi';
import { AuthSession, UserAccount } from '../utils/auth';
import { useConfirm } from './ConfirmDialog';
import { PengurusYayasan } from './PengurusYayasanPanel';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: () => void;
  onReset: () => void;
  adminAvatar: string;
  onAvatarChange: (avatar: string) => void;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  currentUser: AuthSession;
  accounts: UserAccount[];
  pengurusList?: PengurusYayasan[];
  onCreatePengurusAccount: (input: {
    username: string;
    password: string;
    displayName: string;
    jabatan?: string;
  }) => { ok: true } | { ok: false; error: string };
  onUpdateCredentials: (input: {
    accountId: string;
    newUsername: string;
    newPassword?: string;
    newDisplayName?: string;
  }) => { ok: true } | { ok: false; error: string };
  onResetAdminDefault: () => void;
  onToggleAccountActive: (accountId: string) => void;
  onDeleteAccount: (accountId: string) => void;
  onLogout: () => void;
  cloudBackupMeta?: CloudBackupMeta | null;
  cloudSyncStatus?: 'idle' | 'connecting' | 'saving' | 'synced' | 'error';
  cloudSyncError?: string;
  initialTab?: 'admin' | 'access' | 'theme' | 'data';
  onCloudBackup?: () => Promise<
    { ok: true; meta: CloudBackupMeta } | { ok: false; error: string }
  >;
  onCloudRestore?: () => Promise<
    { ok: true; meta: CloudBackupMeta | null } | { ok: false; error: string }
  >;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function SettingsModal({
  isOpen,
  onClose,
  onExport,
  onReset,
  adminAvatar,
  onAvatarChange,
  themeMode,
  onThemeChange,
  currentUser,
  accounts,
  pengurusList = [],
  onCreatePengurusAccount,
  onUpdateCredentials,
  onResetAdminDefault,
  onToggleAccountActive,
  onDeleteAccount,
  onLogout,
  cloudBackupMeta = null,
  cloudSyncStatus = 'idle',
  cloudSyncError,
  initialTab = 'admin',
  onCloudBackup,
  onCloudRestore,
  canEdit = true,
  canDelete = true,
}: SettingsModalProps) {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'admin' | 'access' | 'theme' | 'data'>('admin');
  const [cloudActionLoading, setCloudActionLoading] = useState<'backup' | 'restore' | null>(null);
  const [cloudFeedback, setCloudFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Admin info state
  const [adminName, setAdminName] = useState('Admin Wirabangsa');
  const [adminOrg, setAdminOrg] = useState('Yayasan Cahaya Wirabangsa');
  const [adminEmail, setAdminEmail] = useState('admin@cahayawirabangsa.id');
  const [adminPhone, setAdminPhone] = useState('081234567890');
  const [savedMsg, setSavedMsg] = useState('');

  // Credential update state
  const [selectedCredAccountId, setSelectedCredAccountId] = useState(currentUser.accountId);
  const [credUsername, setCredUsername] = useState(currentUser.username);
  const [credDisplayName, setCredDisplayName] = useState(currentUser.displayName);
  const [credNewPassword, setCredNewPassword] = useState('');
  const [credFeedback, setCredFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create pengurus account state
  const [selectedPengurusId, setSelectedPengurusId] = useState('');
  const [newPengurusName, setNewPengurusName] = useState('');
  const [newPengurusJabatan, setNewPengurusJabatan] = useState('Pengurus Yayasan');
  const [newPengurusUsername, setNewPengurusUsername] = useState('');
  const [newPengurusPassword, setNewPengurusPassword] = useState('');
  const [createFeedback, setCreateFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setSelectedCredAccountId(currentUser.accountId);
    setCredUsername(currentUser.username);
    setCredDisplayName(currentUser.displayName);
    setCredNewPassword('');
    setCredFeedback(null);
    setCreateFeedback(null);
    setCloudFeedback(null);
    setCloudActionLoading(null);
    setSavedMsg('');
  }, [isOpen, initialTab, currentUser]);

  useEffect(() => {
    const target = accounts.find((a) => a.id === selectedCredAccountId);
    if (target) {
      setCredUsername(target.username);
      setCredDisplayName(target.displayName);
      setCredNewPassword('');
    }
  }, [selectedCredAccountId, accounts]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canEdit) return;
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

  if (!isOpen) return null;

  const isAdmin = currentUser.role === 'admin';

  const handleSaveAdminProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('Pengaturan berhasil disimpan!');
    setTimeout(() => {
      setSavedMsg('');
      onClose();
    }, 750);
  };

  const handleUpdateCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onUpdateCredentials({
      accountId: selectedCredAccountId,
      newUsername: credUsername,
      newPassword: credNewPassword || undefined,
      newDisplayName: credDisplayName,
    });
    if (res.ok) {
      setCredNewPassword('');
      setCredFeedback({
        type: 'ok',
        text: 'Username dan/atau password berhasil diperbarui.',
      });
    } else {
      setCredFeedback({ type: 'err', text: res.error });
    }
  };

  const handleCreatePengurusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreatePengurusAccount({
      username: newPengurusUsername,
      password: newPengurusPassword,
      displayName: newPengurusName,
      jabatan: newPengurusJabatan,
    });
    if (res.ok) {
      setSelectedPengurusId('');
      setNewPengurusName('');
      setNewPengurusJabatan('Pengurus Yayasan');
      setNewPengurusUsername('');
      setNewPengurusPassword('');
      setCreateFeedback({
        type: 'ok',
        text: 'Akun pengurus berhasil dibuat dengan akses baca-saja (tidak bisa edit/hapus).',
      });
    } else {
      setCreateFeedback({ type: 'err', text: res.error });
    }
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D] disabled:opacity-65';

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
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Pengaturan SITAKA
              </h3>
              <p className="text-[11px] text-slate-500">
                Masuk sebagai {currentUser.displayName} ({isAdmin ? 'Admin' : 'Pengurus · Baca Saja'})
              </p>
            </div>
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
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 mt-4 pb-2.5">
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

        <div className="mt-5 space-y-5">
          {activeTab === 'admin' && (
            <form onSubmit={handleSaveAdminProfile} className="space-y-3.5">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Foto Profil Admin
                  </label>
                  {canEdit ? (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                      <span>Unggah Foto Baru</span>
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                  ) : (
                    <p className="text-[11px] text-amber-700 font-medium">
                      Mode lihat saja (hanya Admin yang dapat mengubah profil).
                    </p>
                  )}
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
                  disabled={!canEdit}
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
                  disabled={!canEdit}
                  className={inputCls}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Kontak
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    disabled={!canEdit}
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
                    disabled={!canEdit}
                    className={inputCls}
                    required
                  />
                </div>
              </div>
              {savedMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 text-center">
                  {savedMsg}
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
                {canEdit && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                  >
                    Simpan Pengaturan
                  </button>
                )}
              </div>
            </form>
          )}

          {activeTab === 'access' && (
            <div className="space-y-5">
              {/* Active Session Card */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    Sesi Aktif Saat Ini
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {currentUser.displayName}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500">
                      (@{currentUser.username})
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Hak Akses:{' '}
                    <span className="font-semibold text-[#15803D]">
                      {isAdmin
                        ? 'Admin Penuh (Lihat, Tambah, Edit, Hapus)'
                        : 'Pengurus Terbatas (Hanya Lihat — Tidak Bisa Edit & Hapus Data)'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar / Ganti Akun</span>
                </button>
              </div>

              {/* Change / Reset Username & Password */}
              <form
                onSubmit={handleUpdateCredentialsSubmit}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#15803D]" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Ubah / Reset Username &amp; Password
                    </h4>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Reset Akun Admin ke Default',
                          message:
                            'Kembalikan username dan password Admin ke default (admin / admin123)?',
                          confirmLabel: 'Reset ke Default',
                        });
                        if (ok) {
                          onResetAdminDefault();
                          setCredFeedback({
                            type: 'ok',
                            text: 'Akun Admin direset ke default: username "admin" / password "admin123".',
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-amber-50 text-[11px] font-semibold text-amber-700"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Default (admin / admin123)</span>
                    </button>
                  )}
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Pilih Akun yang Akan Diubah / Direset
                    </label>
                    <select
                      value={selectedCredAccountId}
                      onChange={(e) => setSelectedCredAccountId(e.target.value)}
                      className={inputCls}
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.displayName} (@{acc.username}) —{' '}
                          {acc.role === 'admin' ? 'Admin' : 'Pengurus'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Tampilan
                    </label>
                    <input
                      type="text"
                      value={credDisplayName}
                      onChange={(e) => setCredDisplayName(e.target.value)}
                      required
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Username Baru *
                    </label>
                    <input
                      type="text"
                      value={credUsername}
                      onChange={(e) => setCredUsername(e.target.value)}
                      required
                      minLength={3}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Password Baru (opsional)
                    </label>
                    <input
                      type="password"
                      value={credNewPassword}
                      onChange={(e) => setCredNewPassword(e.target.value)}
                      placeholder="Kosongkan jika tetap"
                      className={inputCls}
                    />
                  </div>
                </div>

                {credFeedback && (
                  <p
                    className={`text-xs font-semibold ${
                      credFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {credFeedback.text}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                  >
                    Simpan Username &amp; Password
                  </button>
                </div>
              </form>

              {/* Admin-Only: Create & Manage Pengurus Read-Only Accounts */}
              {isAdmin ? (
                <div className="space-y-3.5">
                  <form
                    onSubmit={handleCreatePengurusSubmit}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#15803D]" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Buat Akun Pengurus (Akses Terbatas)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Akun pengurus hanya dapat melihat dan memantau data; tombol edit dan hapus dinonaktifkan.
                        </p>
                      </div>
                    </div>

                    {pengurusList.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Isi Otomatis dari Data Pengurus Yayasan (Opsional)
                        </label>
                        <select
                          value={selectedPengurusId}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setSelectedPengurusId(pid);
                            const p = pengurusList.find((x) => x.id === pid);
                            if (p) {
                              setNewPengurusName(p.nama);
                              setNewPengurusJabatan(
                                p.subJabatan ? `${p.jabatan} · ${p.subJabatan}` : p.jabatan
                              );
                              const slug = p.nama
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, '')
                                .slice(0, 12);
                              setNewPengurusUsername(slug || 'pengurus');
                            }
                          }}
                          className={inputCls}
                        >
                          <option value="">-- Pilih pengurus atau ketik manual --</option>
                          {pengurusList.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nama} ({p.jabatan})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Nama Pengurus *
                        </label>
                        <input
                          type="text"
                          required
                          value={newPengurusName}
                          onChange={(e) => setNewPengurusName(e.target.value)}
                          placeholder="Nama pengurus yayasan"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Jabatan
                        </label>
                        <input
                          type="text"
                          value={newPengurusJabatan}
                          onChange={(e) => setNewPengurusJabatan(e.target.value)}
                          placeholder="Ketua / Sekretaris / Bendahara"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Username Login *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          value={newPengurusUsername}
                          onChange={(e) => setNewPengurusUsername(e.target.value)}
                          placeholder="min. 3 karakter"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Password Login *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={4}
                          value={newPengurusPassword}
                          onChange={(e) => setNewPengurusPassword(e.target.value)}
                          placeholder="min. 4 karakter"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    {createFeedback && (
                      <p
                        className={`text-xs font-semibold ${
                          createFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {createFeedback.text}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Buat Akun Pengurus</span>
                      </button>
                    </div>
                  </form>

                  {/* Account List */}
                  <div className="rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                      Daftar Akun Terdaftar ({accounts.length})
                    </div>
                    <div className="divide-y divide-slate-100">
                      {accounts.map((acc) => (
                        <div
                          key={acc.id}
                          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {acc.displayName}{' '}
                              <span className="font-mono text-[11px] text-slate-500">
                                (@{acc.username})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {acc.role === 'admin'
                                ? 'Admin · Akses Penuh'
                                : `${acc.jabatan || 'Pengurus'} · Tidak bisa edit/hapus`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {acc.role !== 'admin' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onToggleAccountActive(acc.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                                    acc.active
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                      : 'bg-slate-100 border-slate-200 text-slate-500'
                                  }`}
                                >
                                  {acc.active ? 'Aktif' : 'Non-Aktif'}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: 'Hapus Akun Pengurus',
                                      message: `Hapus akun login "${acc.username}"?`,
                                      confirmLabel: 'Hapus',
                                    });
                                    if (ok) onDeleteAccount(acc.id);
                                  }}
                                  aria-label={`Hapus akun ${acc.username}`}
                                  title={`Hapus akun ${acc.username}`}
                                  className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    Anda masuk sebagai akun <strong>Pengurus (Akses Terbatas)</strong>. Pengelolaan akun lain hanya dapat dilakukan oleh Administrator.
                  </p>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {activeTab === 'theme' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Pengaturan Tampilan &amp; Tema
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pilih mode tampilan yang langsung diterapkan ke seluruh halaman aplikasi.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => onThemeChange('mint')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'mint'
                      ? 'border-[#15803D] bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-[#15803D] text-white flex items-center justify-center mb-2">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900">Mode Default (Mint)</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Hijau lembut &amp; bersih</p>
                </button>

                <button
                  type="button"
                  onClick={() => onThemeChange('light')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'light'
                      ? 'border-[#15803D] bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center mb-2">
                    <Sun className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900">Mode Terang</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Latar putih bersih</p>
                </button>

                <button
                  type="button"
                  onClick={() => onThemeChange('dark')}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    themeMode === 'dark'
                      ? 'border-[#15803D] bg-slate-900 ring-2 ring-emerald-500/20 text-white'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center mb-2">
                    <Moon className="w-3.5 h-3.5" />
                  </div>
                  <p
                    className={`text-xs font-bold ${
                      themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Mode Gelap
                  </p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      themeMode === 'dark' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Nyaman untuk malam
                  </p>
                </button>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                >
                  Selesai
                </button>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Manajemen Data &amp; Pencadangan
              </h4>

              {/* Cloud Backup & Restore (Firebase Firestore) */}
              {isAdmin ? (
                <div className="p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-700/40 bg-emerald-50/45 dark:bg-emerald-950/25 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
                        <Cloud className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Backup &amp; Restore Cloud (Firebase Firestore)
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Sinkronisasi real-time &amp; auto-backup otomatis ke dokumen{' '}
                          <span className="font-mono font-semibold">backups/latest</span> tanpa
                          menghapus penyimpanan lokal.
                        </p>
                      </div>
                    </div>
                  </div>

                  {!isFirebaseConfigured() ? (
                    <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 flex items-start gap-2 text-[11px] text-amber-800">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <div>
                        <p className="font-semibold">Konfigurasi Firebase belum diisi</p>
                        <p className="mt-0.5 leading-relaxed">
                          Tambahkan variabel{' '}
                          <span className="font-mono">
                            {getMissingFirebaseEnvKeys().join(', ')}
                          </span>{' '}
                          di file <span className="font-mono">.env</span> atau Environment Variables
                          Vercel untuk mengaktifkan backup cloud.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/60 dark:bg-slate-900/40 border border-white/70 dark:border-white/10">
                      <span>
                        Backup terakhir:{' '}
                        <strong className="text-slate-900 tabular-nums">
                          {cloudBackupMeta?.updatedAtIso
                            ? new Date(cloudBackupMeta.updatedAtIso).toLocaleString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Belum pernah dibackup'}
                        </strong>
                        {cloudBackupMeta?.updatedBy ? ` · oleh ${cloudBackupMeta.updatedBy}` : ''}
                      </span>
                      <span
                        className={`font-semibold ${
                          cloudSyncStatus === 'error'
                            ? 'text-rose-600'
                            : cloudSyncStatus === 'saving'
                              ? 'text-amber-700'
                              : cloudSyncStatus === 'connecting'
                                ? 'text-slate-500'
                                : 'text-[#15803D]'
                        }`}
                      >
                        {cloudSyncStatus === 'saving'
                          ? 'Menyimpan ke Cloud...'
                          : cloudSyncStatus === 'error'
                            ? 'Gagal sinkronisasi'
                            : cloudSyncStatus === 'connecting'
                              ? 'Menghubungkan...'
                              : 'Tersinkronisasi (Real-time · Auto 3 dtk)'}
                      </span>
                    </div>
                  )}

                  {!cloudFeedback && cloudSyncStatus === 'error' && cloudSyncError && (
                    <div className="rounded-xl p-2.5 text-xs font-medium flex items-start gap-2 border bg-rose-50/80 border-rose-200 text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>Auto-backup gagal: {cloudSyncError}</span>
                    </div>
                  )}

                  {cloudFeedback && (
                    <div
                      className={`rounded-xl p-2.5 text-xs font-medium flex items-start gap-2 border ${
                        cloudFeedback.type === 'ok'
                          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50/80 border-rose-200 text-rose-700'
                      }`}
                    >
                      {cloudFeedback.type === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      )}
                      <span>{cloudFeedback.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={cloudActionLoading !== null || !onCloudBackup}
                      onClick={async () => {
                        if (!onCloudBackup) return;
                        setCloudFeedback(null);
                        setCloudActionLoading('backup');
                        try {
                          const res = await onCloudBackup();
                          if (res.ok) {
                            setCloudFeedback({
                              type: 'ok',
                              text: 'Seluruh data berhasil dibackup ke Firebase Cloud Firestore.',
                            });
                          } else {
                            setCloudFeedback({ type: 'err', text: res.error });
                          }
                        } finally {
                          setCloudActionLoading(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {cloudActionLoading === 'backup' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {cloudActionLoading === 'backup'
                          ? 'Menyimpan ke Cloud...'
                          : 'Backup ke Cloud'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={cloudActionLoading !== null || !onCloudRestore}
                      onClick={async () => {
                        if (!onCloudRestore) return;
                        const ok = await confirm({
                          title: 'Restore Data dari Cloud',
                          message:
                            'Pulihkan data dari Firebase Cloud Firestore (backups/latest)? Data lokal saat ini akan ditimpa dengan data terbaru dari cloud.',
                          confirmLabel: 'Restore Data',
                          cancelLabel: 'Batal',
                        });
                        if (!ok) return;

                        setCloudFeedback(null);
                        setCloudActionLoading('restore');
                        try {
                          const res = await onCloudRestore();
                          if (res.ok) {
                            setCloudFeedback({
                              type: 'ok',
                              text: 'Data berhasil dipulihkan dari Firebase Cloud Firestore.',
                            });
                          } else {
                            setCloudFeedback({ type: 'err', text: res.error });
                          }
                        } finally {
                          setCloudActionLoading(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-bar text-slate-800 hover:border-[#15803D] hover:text-[#15803D] text-xs font-semibold disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {cloudActionLoading === 'restore' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudDownload className="w-3.5 h-3.5 text-[#15803D]" />
                      )}
                      <span>
                        {cloudActionLoading === 'restore'
                          ? 'Memulihkan Data...'
                          : 'Restore dari Cloud'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs text-slate-600 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Fitur Backup &amp; Restore Cloud Firestore hanya tersedia untuk akun Admin /
                    Pengelola Yayasan.
                  </span>
                </div>
              )}

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-900">Ekspor Seluruh Data JSON</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Cadangkan seluruh database Dapur SPPG, Mitra, Relawan, Inventori, dan Keuangan.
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

              {canDelete && (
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
              )}

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
