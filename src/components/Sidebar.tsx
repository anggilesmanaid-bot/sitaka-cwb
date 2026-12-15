import {
  ChefHat,
  ClipboardList,
  Home,
  Landmark,
  LogOut,
  Package,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { RouteId } from '../types/cahayaGizi';
import { AuthSession } from '../utils/auth';

interface SidebarProps {
  activeRoute: RouteId;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectRoute: (route: RouteId) => void;
  onExportDatabase: () => void;
  onResetDatabase: () => void;
  onOpenSettings: () => void;
  adminAvatar?: string;
  currentUser: AuthSession;
  onLogout: () => void;
}

interface NavItem {
  id: RouteId;
  label: string;
  icon: typeof Home;
}

export function Sidebar({
  activeRoute,
  mobileOpen,
  onCloseMobile,
  onSelectRoute,
  onOpenSettings,
  adminAvatar,
  currentUser,
  onLogout,
}: SidebarProps) {
  const handleNav = (route: RouteId) => {
    onSelectRoute(route);
    onCloseMobile();
  };

  const navItems: NavItem[] = [
    { id: 'ringkasan', label: 'Beranda', icon: Home },
    { id: 'kelolaDapur', label: 'Kelola Dapur', icon: ChefHat },
    { id: 'administrasi', label: 'Administrasi', icon: ClipboardList },
    { id: 'anggaranSppg', label: 'Keuangan', icon: Wallet },
    { id: 'inventori', label: 'Inventori', icon: Package },
    { id: 'investor', label: 'Mitra', icon: Landmark },
  ];

  const initials = currentUser.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('') || 'CW';

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs z-30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi utama"
        className={`w-64 lg:w-[244px] shrink-0 liquid-glass-rail flex flex-col justify-between fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 transition-transform duration-200 overflow-y-auto column-scroll ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Lockup */}
          <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleNav('ringkasan')}
              className="flex items-center gap-2.5 min-w-0 text-left focus:outline-none"
            >
              <div className="w-8 h-8 rounded-xl overflow-hidden border border-emerald-100 shadow-[0_2px_8px_-2px_rgba(21,128,61,0.18)] flex items-center justify-center shrink-0 bg-white">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg"
                  alt="Cahaya Wirabangsa Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <span className="font-display font-bold text-slate-900 text-[15px] tracking-tight truncate block leading-tight">
                  SITAKA
                </span>
                <span className="text-[10px] text-slate-500 font-medium truncate block leading-tight mt-0.5">
                  Yayasan Cahaya Wirabangsa
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="px-3.5 pb-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#15803D] text-white font-semibold shadow-[0_6px_16px_-6px_rgba(21,128,61,0.48)]'
                      : 'text-slate-600 hover:bg-white/75 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Card, Settings & Logout */}
        <div className="p-3.5 space-y-2.5">
          <div className="w-full glass-panel rounded-2xl p-2.5 flex items-center justify-between gap-2 text-left">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left focus:outline-none group"
            >
              <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-[#15803D] to-emerald-400 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {adminAvatar && currentUser.role === 'admin' ? (
                  <img src={adminAvatar} alt={currentUser.displayName} className="w-full h-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-slate-900 group-hover:text-[#15803D] transition-colors truncate leading-tight">
                  {currentUser.displayName}
                </p>
                <p className="text-[10.5px] text-slate-500 truncate leading-tight mt-0.5">
                  {currentUser.role === 'admin' ? 'Admin' : 'Pengurus · Baca Saja'}
                </p>
              </div>
            </button>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Pengaturan Sistem"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-emerald-50 hover:text-[#15803D] transition-colors"
                title="Pengaturan Sistem"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Keluar Sistem"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                title="Keluar Sistem"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
