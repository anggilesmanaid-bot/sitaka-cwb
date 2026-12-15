import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  ChefHat,
  Cloud,
  FileText,
  Loader2,
  Lock,
  Menu,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { LoginView } from './components/LoginView';
import {
  loadPengurusYayasan,
  PengurusYayasan,
  savePengurusYayasan,
} from './components/PengurusYayasanPanel';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { useConfirm } from './components/ConfirmDialog';
import { isFirebaseConfigured } from './firebase';
import {
  backupToFirebase,
  CloudBackupMeta,
  fetchCloudBackupMeta,
  getCachedCloudBackupMeta,
  restoreFromFirebase,
  subscribeToCloudBackup,
} from './services/backupService';
import { AdministrasiView } from './components/views/AdministrasiView';
import { AnggaranView } from './components/views/AnggaranView';
import { InventoriView } from './components/views/InventoriView';
import { InvestorView } from './components/views/InvestorView';
import { KelolaDapurView } from './components/views/KelolaDapurView';
import { PenerimaView } from './components/views/PenerimaView';
import { PublicRelawanFormPage, RelawanView } from './components/views/RelawanView';
import { RingkasanView } from './components/views/RingkasanView';
import { SekolahPosyanduView } from './components/views/SekolahPosyanduView';
import { StatistikDapurView } from './components/views/StatistikDapurView';
import {
  createInitialDatabase,
  DEFAULT_KATEGORI_DAPUR,
  DEFAULT_KATEGORI_YAYASAN,
} from './data/cahayaGiziSeed';
import {
  AdministrasiAgenda,
  AdministrasiDokumen,
  AdministrasiSubTab,
  AdministrasiSurat,
  AnggaranDapur,
  AppDatabase,
  DapurSppg,
  DompetYayasan,
  InventoriDapur,
  InventoriSubTab,
  InventoriYayasan,
  InvestorDapur,
  KelolaDapurSubTab,
  KeuanganSubTab,
  KeuanganYayasanSubView,
  LaporanPdf,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
  RelawanSdm,
  RouteId,
  SekolahPosyandu,
  ThemeMode,
  TransaksiKeuanganYayasan,
  UtangPengurus,
} from './types/cahayaGizi';
import {
  applyThemeMode,
  AuthSession,
  createPengurusAccount,
  deleteAccount,
  getCurrentSession,
  loadAccounts,
  loadThemeMode,
  logoutSession,
  resetAdminToDefault,
  saveThemeMode,
  setCurrentSession,
  toggleAccountActive,
  updateAccountCredentials,
  UserAccount,
} from './utils/auth';
import {
  computeDapurRingkasan,
  computeInvestorRingkasan,
  ensureSekolahSynced,
  generateId,
} from './utils/calculations';

const STORAGE_KEY = 'cahaya_gizi_wirabangsa_v1';

const ROUTE_TITLES: Record<RouteId, { crumb: string; title: string }> = {
  ringkasan: {
    crumb: 'Ringkasan',
    title: 'Selamat datang di SITAKA Yayasan',
  },
  kelolaDapur: {
    crumb: 'Kelola Dapur',
    title: 'Profil & Legalitas Dapur SPPG',
  },
  statistikDapur: {
    crumb: 'Statistik Dapur',
    title: 'Statistik & Kesiapan Dapur SPPG',
  },
  relawan: {
    crumb: 'Relawan & SDM',
    title: 'Relawan & SDM Dapur SPPG',
  },
  penerima: {
    crumb: 'Data Penerima Manfaat',
    title: 'Data Penerima Manfaat',
  },
  sekolahPosyandu: {
    crumb: 'Sekolah & Posyandu',
    title: 'Sekolah & Posyandu Tersinkron',
  },
  anggaranSppg: {
    crumb: 'Keuangan',
    title: 'Keuangan Yayasan & Dapur SPPG',
  },
  inventori: {
    crumb: 'Inventori',
    title: 'Inventori Yayasan & Dapur SPPG',
  },
  investor: {
    crumb: 'Mitra',
    title: 'Mitra & Bagi Hasil Sewa Dapur',
  },
  administrasi: {
    crumb: 'Administrasi',
    title: 'Administrasi Yayasan & Dapur SPPG',
  },
  laporanPdf: {
    crumb: 'Laporan',
    title: 'Laporan Bulanan & Arsip SPPG (PDF)',
  },
};

function normalizeDatabase(parsed?: Partial<AppDatabase> | null): AppDatabase {
  const fallback = createInitialDatabase();
  if (!parsed || !Array.isArray(parsed.dapur)) {
    return fallback;
  }
  return {
    dapur: parsed.dapur,
    sekolahPosyandu: parsed.sekolahPosyandu || fallback.sekolahPosyandu,
    penerima: parsed.penerima || fallback.penerima,
    relawan: parsed.relawan || fallback.relawan,
    anggaran: parsed.anggaran || fallback.anggaran,
    investor: parsed.investor || fallback.investor,
    laporanPdf: parsed.laporanPdf || fallback.laporanPdf,
    porsiHarian: parsed.porsiHarian || fallback.porsiHarian,
    periodeSewa: parsed.periodeSewa || fallback.periodeSewa,
    maintenance: parsed.maintenance || fallback.maintenance,
    keuanganYayasan: parsed.keuanganYayasan || fallback.keuanganYayasan,
    dompetYayasan: parsed.dompetYayasan || fallback.dompetYayasan,
    utangPengurus: parsed.utangPengurus || fallback.utangPengurus,
    inventoriYayasan: parsed.inventoriYayasan || fallback.inventoriYayasan,
    inventoriDapur: parsed.inventoriDapur || fallback.inventoriDapur,
    kategoriInventoriYayasan:
      parsed.kategoriInventoriYayasan && parsed.kategoriInventoriYayasan.length > 0
        ? parsed.kategoriInventoriYayasan
        : fallback.kategoriInventoriYayasan,
    kategoriInventoriDapur:
      parsed.kategoriInventoriDapur && parsed.kategoriInventoriDapur.length > 0
        ? parsed.kategoriInventoriDapur
        : fallback.kategoriInventoriDapur,
    administrasiSurat: parsed.administrasiSurat || fallback.administrasiSurat,
    administrasiDokumen: parsed.administrasiDokumen || fallback.administrasiDokumen,
    administrasiAgenda: parsed.administrasiAgenda || fallback.administrasiAgenda,
  };
}

function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      if (parsed && Array.isArray(parsed.dapur)) {
        const migratedFlag = localStorage.getItem('cahaya_gizi_sewa_2000_v1');
        let dapurList = parsed.dapur;
        if (!migratedFlag) {
          dapurList = parsed.dapur.map((d) => ({
            ...d,
            Tarif_Sewa_Per_Penerima: 2000,
          }));
          localStorage.setItem('cahaya_gizi_sewa_2000_v1', '1');
        }
        return normalizeDatabase({ ...parsed, dapur: dapurList });
      }
    }
  } catch {
    // Fallback to initial seed database
  }
  return createInitialDatabase();
}

function isPublicRelawanQuery(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('form') === 'relawan';
}

interface SearchHit {
  id: string;
  label: string;
  meta: string;
  route: RouteId;
  badge: string;
  kelolaDapurSub?: KelolaDapurSubTab;
  inventoriSub?: InventoriSubTab;
  administrasiSub?: AdministrasiSubTab;
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(loadDatabase);
  const [currentUser, setCurrentUser] = useState<AuthSession | null>(getCurrentSession);
  const [accounts, setAccounts] = useState<UserAccount[]>(loadAccounts);
  const [themeMode, setThemeMode] = useState<ThemeMode>(loadThemeMode);
  const [publicRelawanMode, setPublicRelawanMode] = useState<boolean>(isPublicRelawanQuery);

  const [activeRoute, setActiveRoute] = useState<RouteId>('ringkasan');
  const [kelolaDapurSubTab, setKelolaDapurSubTab] = useState<KelolaDapurSubTab>('profil');
  const [keuanganSubTab, setKeuanganSubTab] = useState<KeuanganSubTab>('yayasan');
  const [yayasanSubView, setYayasanSubView] = useState<KeuanganYayasanSubView>('beranda');
  const [inventoriSubTab, setInventoriSubTab] = useState<InventoriSubTab>('yayasan');
  const [administrasiSubTab, setAdministrasiSubTab] = useState<AdministrasiSubTab>('surat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [syncSpinning, setSyncSpinning] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'admin' | 'access' | 'theme' | 'data'>('admin');
  const [adminAvatar, setAdminAvatar] = useState<string>('');
  const [cloudBackupMeta, setCloudBackupMeta] = useState<CloudBackupMeta | null>(
    getCachedCloudBackupMeta
  );
  const [cloudSyncState, setCloudSyncState] = useState<{
    status: 'idle' | 'connecting' | 'saving' | 'synced' | 'error';
    error?: string;
  }>(() => ({ status: isFirebaseConfigured() ? 'connecting' : 'idle' }));
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Refs for 3-second debounced auto-backup & real-time loop prevention
  const latestDbRef = useRef<AppDatabase>(db);
  const latestUserRef = useRef<AuthSession | null>(currentUser);
  const isInitialDbMountRef = useRef(true);
  const skipAutoBackupForDbRef = useRef<AppDatabase | null>(null);
  const isApplyingCloudRef = useRef(false);
  const hasReceivedInitialSnapshotRef = useRef(false);
  const autoBackupTimerRef = useRef<number | null>(null);
  const autoBackupInFlightRef = useRef(false);
  const autoBackupQueuedRef = useRef(false);

  latestDbRef.current = db;
  latestUserRef.current = currentUser;

  // Modal states
  const [dapurModal, setDapurModal] = useState<{ open: boolean; editing: DapurSppg | null }>({
    open: false,
    editing: null,
  });
  const [penerimaModal, setPenerimaModal] = useState<{
    open: boolean;
    editing: PenerimaManfaat | null;
  }>({
    open: false,
    editing: null,
  });
  const [sekolahModal, setSekolahModal] = useState<{
    open: boolean;
    editing: SekolahPosyandu | null;
  }>({
    open: false,
    editing: null,
  });
  const [anggaranModal, setAnggaranModal] = useState<{
    open: boolean;
    editing: AnggaranDapur | null;
  }>({
    open: false,
    editing: null,
  });
  const [relawanModal, setRelawanModal] = useState<{
    open: boolean;
    editing: RelawanSdm | null;
  }>({
    open: false,
    editing: null,
  });

  useEffect(() => {
    applyThemeMode(themeMode);
    saveThemeMode(themeMode);
  }, [themeMode]);

  const runAutoCloudBackup = useCallback(async () => {
    if (!isFirebaseConfigured()) return;
    if (autoBackupInFlightRef.current) {
      autoBackupQueuedRef.current = true;
      return;
    }

    autoBackupInFlightRef.current = true;
    setCloudSyncState({ status: 'saving' });

    try {
      const meta = await backupToFirebase(latestDbRef.current, {
        updatedBy: latestUserRef.current?.displayName || 'Auto-Sync',
        pengurus: loadPengurusYayasan(),
      });
      setCloudBackupMeta(meta);
      setCloudSyncState({ status: 'synced' });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal sinkronisasi otomatis ke Cloud Firestore.';
      setCloudSyncState({ status: 'error', error: message });
    } finally {
      autoBackupInFlightRef.current = false;
      if (autoBackupQueuedRef.current) {
        autoBackupQueuedRef.current = false;
        void runAutoCloudBackup();
      }
    }
  }, []);

  const scheduleAutoCloudBackup = useCallback(() => {
    if (!isFirebaseConfigured()) return;
    if (isApplyingCloudRef.current) return;
    if (autoBackupTimerRef.current !== null) {
      window.clearTimeout(autoBackupTimerRef.current);
    }
    setCloudSyncState({ status: 'saving' });
    autoBackupTimerRef.current = window.setTimeout(() => {
      autoBackupTimerRef.current = null;
      void runAutoCloudBackup();
    }, 3000);
  }, [runAutoCloudBackup]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }

    if (isInitialDbMountRef.current) {
      isInitialDbMountRef.current = false;
      return;
    }

    if (db === skipAutoBackupForDbRef.current || isApplyingCloudRef.current) {
      skipAutoBackupForDbRef.current = null;
      isApplyingCloudRef.current = false;
      return;
    }

    scheduleAutoCloudBackup();
  }, [db, scheduleAutoCloudBackup]);

  useEffect(() => {
    const handlePengurusUpdated = () => {
      if (isApplyingCloudRef.current) return;
      scheduleAutoCloudBackup();
    };
    window.addEventListener('sitaka-pengurus-updated', handlePengurusUpdated);
    return () => {
      window.removeEventListener('sitaka-pengurus-updated', handlePengurusUpdated);
    };
  }, [scheduleAutoCloudBackup]);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;

    const unsubscribe = subscribeToCloudBackup(
      (event) => {
        const isFirst = !hasReceivedInitialSnapshotRef.current;
        hasReceivedInitialSnapshotRef.current = true;

        if (event.meta) {
          setCloudBackupMeta(event.meta);
        }

        if (!event.exists) {
          if (autoBackupTimerRef.current === null && !autoBackupInFlightRef.current) {
            setCloudSyncState({ status: 'synced' });
          }
          return;
        }

        if (event.isFromSelf) {
          if (autoBackupTimerRef.current === null && !autoBackupInFlightRef.current) {
            setCloudSyncState({ status: 'synced' });
          }
          return;
        }

        if (event.data) {
          if (autoBackupTimerRef.current !== null) {
            window.clearTimeout(autoBackupTimerRef.current);
            autoBackupTimerRef.current = null;
          }

          const normalized = normalizeDatabase(event.data);
          const hasDbChanges =
            JSON.stringify(latestDbRef.current) !== JSON.stringify(normalized);

          if (hasDbChanges) {
            isApplyingCloudRef.current = true;
            skipAutoBackupForDbRef.current = normalized;
            setDb(normalized);
            if (!isFirst) {
              setToastMsg('Data diperbarui real-time dari Cloud');
            }
          }

          if (Array.isArray(event.pengurus)) {
            const incomingPengurus = event.pengurus as PengurusYayasan[];
            const currentPengurus = loadPengurusYayasan();
            if (JSON.stringify(currentPengurus) !== JSON.stringify(incomingPengurus)) {
              savePengurusYayasan(incomingPengurus, { silent: true });
            }
          }
        }

        if (autoBackupTimerRef.current === null && !autoBackupInFlightRef.current) {
          setCloudSyncState({ status: 'synced' });
        }
      },
      (err) => {
        setCloudSyncState({ status: 'error', error: err.message });
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (autoBackupTimerRef.current !== null) {
        window.clearTimeout(autoBackupTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    if (!settingsOpen || currentUser?.role !== 'admin') return;
    let active = true;
    fetchCloudBackupMeta().then((meta) => {
      if (active && meta) {
        setCloudBackupMeta(meta);
      }
    });
    return () => {
      active = false;
    };
  }, [settingsOpen, currentUser?.role]);

  const canEdit = currentUser?.role === 'admin';
  const canDelete = currentUser?.role === 'admin';

  const dapurComputed = useMemo(() => computeDapurRingkasan(db), [db]);
  const investorComputed = useMemo(
    () => computeInvestorRingkasan(db, dapurComputed),
    [db, dapurComputed]
  );

  // Global search results across all domain entities
  const searchHits = useMemo<SearchHit[]>(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    for (const d of db.dapur) {
      if (
        d.Nama_Dapur.toLowerCase().includes(q) ||
        d.Kode_SPPG.toLowerCase().includes(q) ||
        d.Kepala_SPPG.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `d-${d.ID}`,
          label: d.Nama_Dapur,
          meta: `${d.Kode_SPPG} · Kepala: ${d.Kepala_SPPG}`,
          route: 'kelolaDapur',
          badge: 'Dapur SPPG',
        });
      }
    }

    for (const r of db.relawan) {
      if (
        r.Nama_Lengkap.toLowerCase().includes(q) ||
        r.NIK.toLowerCase().includes(q) ||
        r.Peran_Struktur.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `r-${r.ID}`,
          label: r.Nama_Lengkap,
          meta: `${r.Peran_Struktur} · ${r.Dapur_SPPG}`,
          route: 'kelolaDapur',
          badge: 'Relawan & SDM',
          kelolaDapurSub: 'relawan',
        });
      }
    }

    // Sub menu Data Penerima dibekukan sementara; fokus pencarian diarahkan ke Sekolah & Posyandu

    for (const s of db.sekolahPosyandu) {
      if (s.Nama_Lembaga.toLowerCase().includes(q) || s.Wilayah.toLowerCase().includes(q)) {
        hits.push({
          id: `s-${s.ID}`,
          label: s.Nama_Lembaga,
          meta: `${s.Jenis_Lembaga} · ${s.Dapur_SPPG}`,
          route: 'kelolaDapur',
          badge: s.Jenis_Lembaga,
          kelolaDapurSub: 'sekolah',
        });
      }
    }

    for (const iy of db.inventoriYayasan || []) {
      if (iy.Nama_Barang.toLowerCase().includes(q) || iy.Kode_Barang.toLowerCase().includes(q)) {
        hits.push({
          id: `iy-${iy.ID}`,
          label: iy.Nama_Barang,
          meta: `${iy.Kode_Barang} · ${iy.Lokasi}`,
          route: 'inventori',
          badge: 'Inv. Yayasan',
          inventoriSub: 'yayasan',
        });
      }
    }

    for (const idp of db.inventoriDapur || []) {
      if (idp.Nama_Barang.toLowerCase().includes(q) || idp.Kode_Barang.toLowerCase().includes(q)) {
        hits.push({
          id: `idp-${idp.ID}`,
          label: idp.Nama_Barang,
          meta: `${idp.Kode_Barang} · ${idp.Dapur_SPPG}`,
          route: 'inventori',
          badge: 'Inv. Dapur',
          inventoriSub: 'dapur',
        });
      }
    }

    for (const inv of db.investor) {
      if (inv.Nama.toLowerCase().includes(q) || inv.Dapur_SPPG.toLowerCase().includes(q)) {
        hits.push({
          id: `i-${inv.ID}`,
          label: inv.Nama,
          meta: `${inv.Persentase_Bagian}% · ${inv.Dapur_SPPG}`,
          route: 'investor',
          badge: 'Mitra',
        });
      }
    }

    for (const srt of db.administrasiSurat || []) {
      if (
        srt.Nomor_Surat.toLowerCase().includes(q) ||
        srt.Perihal.toLowerCase().includes(q) ||
        srt.Instansi_Pihak.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `srt-${srt.ID}`,
          label: srt.Perihal,
          meta: `${srt.Nomor_Surat} · ${srt.Instansi_Pihak}`,
          route: 'administrasi',
          badge: srt.Jenis,
          administrasiSub: 'surat',
        });
      }
    }

    for (const dok of db.administrasiDokumen || []) {
      if (
        dok.Nomor_Dokumen.toLowerCase().includes(q) ||
        dok.Nama_Dokumen.toLowerCase().includes(q) ||
        dok.Instansi_Penerbit.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `dok-${dok.ID}`,
          label: dok.Nama_Dokumen,
          meta: `${dok.Nomor_Dokumen} · ${dok.Kategori}`,
          route: 'administrasi',
          badge: 'Legalitas',
          administrasiSub: 'dokumen',
        });
      }
    }

    for (const agd of db.administrasiAgenda || []) {
      if (
        agd.Judul_Kegiatan.toLowerCase().includes(q) ||
        agd.Lokasi.toLowerCase().includes(q) ||
        agd.Pemimpin_Rapat.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `agd-${agd.ID}`,
          label: agd.Judul_Kegiatan,
          meta: `${agd.Tanggal} · ${agd.Lokasi}`,
          route: 'administrasi',
          badge: 'Agenda',
          administrasiSub: 'agenda',
        });
      }
    }

    return hits.slice(0, 8);
  }, [globalSearch, db]);

  // Save & Delete handlers with RBAC enforcement
  const handleSaveDapur = (record: Omit<DapurSppg, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      if (record.ID) {
        const old = prev.dapur.find((d) => d.ID === record.ID);
        const oldName = old?.Nama_Dapur;
        const newName = record.Nama_Dapur;
        const updatedDapur = prev.dapur.map((d) =>
          d.ID === record.ID ? { ...d, ...record, ID: record.ID! } : d
        );

        if (oldName && oldName !== newName) {
          return {
            ...prev,
            dapur: updatedDapur,
            sekolahPosyandu: prev.sekolahPosyandu.map((s) =>
              s.Dapur_SPPG === oldName ? { ...s, Dapur_SPPG: newName } : s
            ),
            penerima: prev.penerima.map((p) =>
              p.Dapur_SPPG === oldName ? { ...p, Dapur_SPPG: newName } : p
            ),
            relawan: prev.relawan.map((r) =>
              r.Dapur_SPPG === oldName ? { ...r, Dapur_SPPG: newName } : r
            ),
            anggaran: prev.anggaran.map((a) =>
              a.Dapur_SPPG === oldName ? { ...a, Dapur_SPPG: newName } : a
            ),
            investor: prev.investor.map((i) =>
              i.Dapur_SPPG === oldName ? { ...i, Dapur_SPPG: newName } : i
            ),
            laporanPdf: prev.laporanPdf.map((l) =>
              l.Dapur_SPPG === oldName ? { ...l, Dapur_SPPG: newName } : l
            ),
            porsiHarian: prev.porsiHarian.map((ph) =>
              ph.Dapur_SPPG === oldName ? { ...ph, Dapur_SPPG: newName } : ph
            ),
            periodeSewa: (prev.periodeSewa || []).map((ps) =>
              ps.Dapur_SPPG === oldName ? { ...ps, Dapur_SPPG: newName } : ps
            ),
            maintenance: (prev.maintenance || []).map((m) =>
              m.Dapur_SPPG === oldName ? { ...m, Dapur_SPPG: newName } : m
            ),
            inventoriDapur: (prev.inventoriDapur || []).map((id) =>
              id.Dapur_SPPG === oldName ? { ...id, Dapur_SPPG: newName } : id
            ),
          };
        }

        return { ...prev, dapur: updatedDapur };
      }

      const newDapur: DapurSppg = {
        ...record,
        ID: generateId('DPR'),
      };
      return { ...prev, dapur: [...prev.dapur, newDapur] };
    });

    setDapurModal({ open: false, editing: null });
    notify('Data Dapur SPPG tersimpan');
  };

  const handleDeleteDapur = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      dapur: prev.dapur.filter((d) => d.ID !== id),
    }));
    notify('Dapur SPPG dihapus');
  };

  const handleSaveRelawan = (
    record: Omit<RelawanSdm, 'ID' | 'Masuk_Biaya_Operasional'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    const masukBiayaOperasional: 'Ya' | 'Tidak' =
      record.Peran_Struktur === 'Relawan' ? 'Ya' : 'Tidak';

    setDb((prev) => {
      if (record.ID) {
        return {
          ...prev,
          relawan: prev.relawan.map((r) =>
            r.ID === record.ID
              ? {
                  ...r,
                  ...record,
                  ID: record.ID!,
                  Masuk_Biaya_Operasional: masukBiayaOperasional,
                }
              : r
          ),
        };
      }

      const created: RelawanSdm = {
        ...record,
        ID: generateId('SDM'),
        Masuk_Biaya_Operasional: masukBiayaOperasional,
      };
      return { ...prev, relawan: [created, ...prev.relawan] };
    });

    setRelawanModal({ open: false, editing: null });
    notify('Data Relawan & SDM tersimpan');
  };

  const handleDeleteRelawan = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      relawan: prev.relawan.filter((r) => r.ID !== id),
    }));
    notify('Data Relawan & SDM dihapus');
  };

  const handleSavePenerima = (record: Omit<PenerimaManfaat, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const syncedSekolah = ensureSekolahSynced(
        prev.sekolahPosyandu,
        record.Sekolah_Posyandu,
        record.Kategori,
        record.Wilayah,
        record.Dapur_SPPG
      );

      if (record.ID) {
        return {
          ...prev,
          sekolahPosyandu: syncedSekolah,
          penerima: prev.penerima.map((p) =>
            p.ID === record.ID ? { ...p, ...record, ID: record.ID! } : p
          ),
        };
      }

      const created: PenerimaManfaat = {
        ...record,
        ID: generateId('PM'),
      };
      return {
        ...prev,
        sekolahPosyandu: syncedSekolah,
        penerima: [created, ...prev.penerima],
      };
    });

    setPenerimaModal({ open: false, editing: null });
    notify('Data Penerima Manfaat tersimpan & tersinkron');
  };

  const handleImportPenerima = (records: Array<Omit<PenerimaManfaat, 'ID'>>) => {
    if (records.length === 0) return;
    setDb((prev) => {
      let syncedSekolah = [...prev.sekolahPosyandu];
      const imported: PenerimaManfaat[] = records.map((rec, idx) => {
        syncedSekolah = ensureSekolahSynced(
          syncedSekolah,
          rec.Sekolah_Posyandu,
          rec.Kategori,
          rec.Wilayah,
          rec.Dapur_SPPG
        );
        return {
          ...rec,
          ID: `${generateId('PM')}-${idx}`,
        };
      });
      return {
        ...prev,
        sekolahPosyandu: syncedSekolah,
        penerima: [...imported, ...prev.penerima],
      };
    });
    notify(`${records.length} data penerima manfaat berhasil diimpor & tersinkron`);
  };

  const handleDeletePenerima = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      penerima: prev.penerima.filter((p) => p.ID !== id),
    }));
    notify('Data Penerima Manfaat dihapus');
  };

  const handleSaveSekolah = (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const { _Old_Nama_Lembaga, ...cleanRecord } = record;
      if (cleanRecord.ID) {
        const updatedSekolah = prev.sekolahPosyandu.map((s) =>
          s.ID === cleanRecord.ID ? { ...s, ...cleanRecord, ID: cleanRecord.ID! } : s
        );

        const updatedPenerima =
          _Old_Nama_Lembaga && _Old_Nama_Lembaga !== cleanRecord.Nama_Lembaga
            ? prev.penerima.map((p) =>
                p.Sekolah_Posyandu === _Old_Nama_Lembaga
                  ? {
                      ...p,
                      Sekolah_Posyandu: cleanRecord.Nama_Lembaga,
                      Dapur_SPPG: cleanRecord.Dapur_SPPG,
                    }
                  : p
              )
            : prev.penerima;

        return {
          ...prev,
          sekolahPosyandu: updatedSekolah,
          penerima: updatedPenerima,
        };
      }

      const created: SekolahPosyandu = {
        ...cleanRecord,
        ID: generateId('LBG'),
      };
      return {
        ...prev,
        sekolahPosyandu: [created, ...prev.sekolahPosyandu],
      };
    });

    setSekolahModal({ open: false, editing: null });
    notify('Data Sekolah / Posyandu tersimpan');
  };

  const handleDeleteSekolah = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      sekolahPosyandu: prev.sekolahPosyandu.filter((s) => s.ID !== id),
    }));
    notify('Data Sekolah / Posyandu dihapus');
  };

  const handleSaveAnggaran = (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      if (record.ID) {
        return {
          ...prev,
          anggaran: prev.anggaran.map((a) =>
            a.ID === record.ID ? { ...a, ...record, ID: record.ID! } : a
          ),
        };
      }
      const created: AnggaranDapur = {
        ...record,
        ID: generateId('ANG'),
      };
      return { ...prev, anggaran: [created, ...prev.anggaran] };
    });

    setAnggaranModal({ open: false, editing: null });
    notify('Data Keuangan Dapur SPPG tersimpan');
  };

  const handleDeleteAnggaran = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      anggaran: prev.anggaran.filter((a) => a.ID !== id),
    }));
    notify('Data Anggaran dihapus');
  };

  const handleSaveKeuanganYayasan = (
    record: Omit<TransaksiKeuanganYayasan, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existing = prev.keuanganYayasan || [];
      if (record.ID) {
        return {
          ...prev,
          keuanganYayasan: existing.map((t) =>
            t.ID === record.ID ? { ...t, ...record, ID: record.ID! } : t
          ),
        };
      }
      const created: TransaksiKeuanganYayasan = {
        ...record,
        ID: generateId('KY'),
      };
      return { ...prev, keuanganYayasan: [created, ...existing] };
    });
    notify('Transaksi Keuangan Yayasan tersimpan');
  };

  const handleDeleteKeuanganYayasan = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      keuanganYayasan: (prev.keuanganYayasan || []).filter((t) => t.ID !== id),
    }));
    notify('Transaksi Keuangan Yayasan dihapus');
  };

  const handleSaveDompet = (record: Omit<DompetYayasan, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existing = prev.dompetYayasan || [];
      if (record.ID) {
        return {
          ...prev,
          dompetYayasan: existing.map((d) =>
            d.ID === record.ID ? { ...d, ...record, ID: record.ID! } : d
          ),
        };
      }
      const created: DompetYayasan = {
        ...record,
        ID: generateId('DMP'),
      };
      return { ...prev, dompetYayasan: [created, ...existing] };
    });
    notify('Data Dompet Yayasan tersimpan');
  };

  const handleDeleteDompet = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      dompetYayasan: (prev.dompetYayasan || []).filter((d) => d.ID !== id),
    }));
    notify('Dompet Yayasan dihapus');
  };

  const handleSaveUtangPengurus = (
    record: Omit<UtangPengurus, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existing = prev.utangPengurus || [];
      if (record.ID) {
        return {
          ...prev,
          utangPengurus: existing.map((u) =>
            u.ID === record.ID ? { ...u, ...record, ID: record.ID! } : u
          ),
        };
      }
      const created: UtangPengurus = {
        ...record,
        ID: generateId('UTP'),
      };
      return { ...prev, utangPengurus: [created, ...existing] };
    });
    notify('Catatan Utang Pengurus tersimpan');
  };

  const handleDeleteUtangPengurus = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      utangPengurus: (prev.utangPengurus || []).filter((u) => u.ID !== id),
    }));
    notify('Catatan Utang Pengurus dihapus');
  };

  const handleSaveInventoriYayasan = (
    record: Omit<InventoriYayasan, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existing = prev.inventoriYayasan || [];
      if (record.ID) {
        return {
          ...prev,
          inventoriYayasan: existing.map((item) =>
            item.ID === record.ID ? { ...item, ...record, ID: record.ID! } : item
          ),
        };
      }
      const created: InventoriYayasan = {
        ...record,
        ID: generateId('INVY'),
      };
      return { ...prev, inventoriYayasan: [created, ...existing] };
    });
    notify('Inventori Yayasan tersimpan & tersinkron ke Aset Fisik');
  };

  const handleDeleteInventoriYayasan = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      inventoriYayasan: (prev.inventoriYayasan || []).filter((i) => i.ID !== id),
    }));
    notify('Item Inventori Yayasan dihapus');
  };

  const handleSaveInventoriDapur = (
    record: Omit<InventoriDapur, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existing = prev.inventoriDapur || [];
      if (record.ID) {
        return {
          ...prev,
          inventoriDapur: existing.map((item) =>
            item.ID === record.ID ? { ...item, ...record, ID: record.ID! } : item
          ),
        };
      }
      const created: InventoriDapur = {
        ...record,
        ID: generateId('INVD'),
      };
      return { ...prev, inventoriDapur: [created, ...existing] };
    });
    notify('Inventori Dapur SPPG tersimpan');
  };

  const handleDeleteInventoriDapur = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      inventoriDapur: (prev.inventoriDapur || []).filter((i) => i.ID !== id),
    }));
    notify('Item Inventori Dapur dihapus');
  };

  const handleUpdateKategoriYayasan = (
    nextCategories: string[],
    renameFromTo?: { from: string; to: string }
  ) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengedit kategori');
      return;
    }
    setDb((prev) => ({
      ...prev,
      kategoriInventoriYayasan: nextCategories,
      inventoriYayasan: renameFromTo
        ? (prev.inventoriYayasan || []).map((item) =>
            item.Kategori === renameFromTo.from ? { ...item, Kategori: renameFromTo.to } : item
          )
        : prev.inventoriYayasan,
    }));
    notify('Kategori inventori yayasan diperbarui');
  };

  const handleBatchAssignKategoriYayasan = (updates: Record<string, string>) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengedit kategori barang');
      return;
    }
    setDb((prev) => ({
      ...prev,
      inventoriYayasan: (prev.inventoriYayasan || []).map((item) =>
        updates[item.ID] ? { ...item, Kategori: updates[item.ID] } : item
      ),
    }));
    notify('Pengkategorian aset yayasan diperbarui');
  };

  const handleUpdateKategoriDapur = (
    nextCategories: string[],
    renameFromTo?: { from: string; to: string }
  ) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengedit kategori');
      return;
    }
    setDb((prev) => ({
      ...prev,
      kategoriInventoriDapur: nextCategories,
      inventoriDapur: renameFromTo
        ? (prev.inventoriDapur || []).map((item) =>
            item.Kategori === renameFromTo.from ? { ...item, Kategori: renameFromTo.to } : item
          )
        : prev.inventoriDapur,
    }));
    notify('Kategori inventori dapur diperbarui');
  };

  const handleBatchAssignKategoriDapur = (updates: Record<string, string>) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengedit kategori barang');
      return;
    }
    setDb((prev) => ({
      ...prev,
      inventoriDapur: (prev.inventoriDapur || []).map((item) =>
        updates[item.ID] ? { ...item, Kategori: updates[item.ID] } : item
      ),
    }));
    notify('Pengkategorian barang dapur diperbarui');
  };

  const handleSaveInvestor = (record: Omit<InvestorDapur, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      if (record.ID) {
        return {
          ...prev,
          investor: prev.investor.map((i) =>
            i.ID === record.ID ? { ...i, ...record, ID: record.ID! } : i
          ),
        };
      }
      const created: InvestorDapur = {
        ...record,
        ID: generateId('INV'),
      };
      return { ...prev, investor: [created, ...prev.investor] };
    });
    notify('Data Mitra tersimpan');
  };

  const handleDeleteInvestor = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      investor: prev.investor.filter((i) => i.ID !== id),
    }));
    notify('Data Mitra dihapus');
  };

  const handleUploadPdf = (record: Omit<LaporanPdf, 'ID'>) => {
    setDb((prev) => ({
      ...prev,
      laporanPdf: [{ ...record, ID: generateId('PDF') }, ...prev.laporanPdf],
    }));
    notify('Laporan PDF berhasil diunggah');
  };

  const handleDeletePdf = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      laporanPdf: prev.laporanPdf.filter((l) => l.ID !== id),
    }));
    notify('Laporan PDF dihapus');
  };

  const handleSavePorsiHarian = (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const existingIdx = prev.porsiHarian.findIndex(
        (p) =>
          (record.ID && p.ID === record.ID) ||
          (p.Tanggal === record.Tanggal && p.Dapur_SPPG === record.Dapur_SPPG)
      );

      if (existingIdx !== -1) {
        if (!canEdit) {
          notify('Akses pengurus tidak dapat mengedit data');
          return prev;
        }
        const updated = [...prev.porsiHarian];
        updated[existingIdx] = {
          ...updated[existingIdx],
          ...record,
          ID: updated[existingIdx].ID,
        };
        return { ...prev, porsiHarian: updated };
      }

      const created: PorsiHarian = {
        ...record,
        ID: generateId('PRS'),
      };
      return { ...prev, porsiHarian: [created, ...prev.porsiHarian] };
    });
    notify('Data penerima manfaat & porsi harian tersimpan');
  };

  const handleDeletePorsiHarian = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      porsiHarian: prev.porsiHarian.filter((p) => p.ID !== id),
    }));
    notify('Data penerima manfaat harian dihapus');
  };

  const handleSavePeriodeSewa = (
    record: Omit<PeriodeSewaDapur, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const list = prev.periodeSewa || [];
      const existingIdx = list.findIndex(
        (p) =>
          (record.ID && p.ID === record.ID) ||
          (p.Periode === record.Periode && p.Dapur_SPPG === record.Dapur_SPPG)
      );
      if (existingIdx !== -1) {
        if (!canEdit) return prev;
        const updated = [...list];
        updated[existingIdx] = {
          ...updated[existingIdx],
          ...record,
          ID: updated[existingIdx].ID,
        };
        return { ...prev, periodeSewa: updated };
      }
      const created: PeriodeSewaDapur = {
        ...record,
        ID: generateId('PSW'),
      };
      return { ...prev, periodeSewa: [created, ...list] };
    });
    notify('Data sewa & maintenance periode tersimpan');
  };

  const handleDeletePeriodeSewa = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      periodeSewa: (prev.periodeSewa || []).filter((p) => p.ID !== id),
    }));
    notify('Data periode sewa dihapus');
  };

  const handleSaveMaintenance = (
    record: Omit<MaintenanceDapur, 'ID'> & { ID?: string }
  ) => {
    if (record.ID && !canEdit) {
      notify('Akses pengurus tidak dapat mengedit data');
      return;
    }
    setDb((prev) => {
      const list = prev.maintenance || [];
      if (record.ID) {
        return {
          ...prev,
          maintenance: list.map((m) =>
            m.ID === record.ID ? { ...m, ...record, ID: record.ID! } : m
          ),
        };
      }
      const created: MaintenanceDapur = {
        ...record,
        ID: generateId('MNT'),
      };
      return { ...prev, maintenance: [created, ...list] };
    });
    notify('Data maintenance dapur tersimpan');
  };

  const handleDeleteMaintenance = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus data');
      return;
    }
    setDb((prev) => ({
      ...prev,
      maintenance: (prev.maintenance || []).filter((m) => m.ID !== id),
    }));
    notify('Data maintenance dapur dihapus');
  };

  const handleSaveSurat = (record: Omit<AdministrasiSurat, 'ID'> & { ID?: string }) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengubah arsip surat');
      return;
    }
    setDb((prev) => {
      const existing = prev.administrasiSurat || [];
      if (record.ID) {
        return {
          ...prev,
          administrasiSurat: existing.map((s) =>
            s.ID === record.ID ? { ...s, ...record, ID: record.ID! } : s
          ),
        };
      }
      const created: AdministrasiSurat = {
        ...record,
        ID: generateId('SRT'),
      };
      return { ...prev, administrasiSurat: [created, ...existing] };
    });
    notify('Arsip surat administrasi tersimpan');
  };

  const handleDeleteSurat = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus arsip surat');
      return;
    }
    setDb((prev) => ({
      ...prev,
      administrasiSurat: (prev.administrasiSurat || []).filter((s) => s.ID !== id),
    }));
    notify('Arsip surat dihapus');
  };

  const handleSaveDokumen = (record: Omit<AdministrasiDokumen, 'ID'> & { ID?: string }) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengubah dokumen legalitas');
      return;
    }
    setDb((prev) => {
      const existing = prev.administrasiDokumen || [];
      if (record.ID) {
        return {
          ...prev,
          administrasiDokumen: existing.map((d) =>
            d.ID === record.ID ? { ...d, ...record, ID: record.ID! } : d
          ),
        };
      }
      const created: AdministrasiDokumen = {
        ...record,
        ID: generateId('DOK'),
      };
      return { ...prev, administrasiDokumen: [created, ...existing] };
    });
    notify('Dokumen legalitas & perizinan tersimpan');
  };

  const handleDeleteDokumen = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus dokumen legalitas');
      return;
    }
    setDb((prev) => ({
      ...prev,
      administrasiDokumen: (prev.administrasiDokumen || []).filter((d) => d.ID !== id),
    }));
    notify('Dokumen legalitas dihapus');
  };

  const handleSaveAgenda = (record: Omit<AdministrasiAgenda, 'ID'> & { ID?: string }) => {
    if (!canEdit) {
      notify('Akses pengurus tidak dapat mengubah agenda & notulensi');
      return;
    }
    setDb((prev) => {
      const existing = prev.administrasiAgenda || [];
      if (record.ID) {
        return {
          ...prev,
          administrasiAgenda: existing.map((a) =>
            a.ID === record.ID ? { ...a, ...record, ID: record.ID! } : a
          ),
        };
      }
      const created: AdministrasiAgenda = {
        ...record,
        ID: generateId('AGD'),
      };
      return { ...prev, administrasiAgenda: [created, ...existing] };
    });
    notify('Agenda & notulensi rapat tersimpan');
  };

  const handleDeleteAgenda = (id: string) => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat menghapus agenda & notulensi');
      return;
    }
    setDb((prev) => ({
      ...prev,
      administrasiAgenda: (prev.administrasiAgenda || []).filter((a) => a.ID !== id),
    }));
    notify('Agenda & notulensi dihapus');
  };

  const handleSync = () => {
    setSyncSpinning(true);
    const reloaded = loadDatabase();
    isApplyingCloudRef.current = true;
    skipAutoBackupForDbRef.current = reloaded;
    setDb(reloaded);
    window.setTimeout(() => {
      setSyncSpinning(false);
      notify('Data tersinkronisasi');
    }, 350);
  };

  const handleExportDatabase = () => {
    const json = JSON.stringify(db, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cahaya_gizi_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Backup database JSON berhasil diunduh');
  };

  const confirm = useConfirm();

  const handleResetDatabase = async () => {
    if (!canDelete) {
      notify('Akses pengurus tidak dapat mereset database');
      return;
    }
    const ok = await confirm({
      title: 'Reset Data Aplikasi',
      message: 'Kembalikan seluruh data ke data awal Yayasan Cahaya Wirabangsa?',
      confirmLabel: 'Reset Data',
    });
    if (!ok) return;
    setDb(createInitialDatabase());
    notify('Data dikembalikan ke setelan awal');
  };

  const handleCloudBackup = async (): Promise<
    { ok: true; meta: CloudBackupMeta } | { ok: false; error: string }
  > => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Hanya akun Admin yang dapat melakukan backup ke Cloud.' };
    }
    if (autoBackupTimerRef.current !== null) {
      window.clearTimeout(autoBackupTimerRef.current);
      autoBackupTimerRef.current = null;
    }
    setCloudSyncState({ status: 'saving' });
    try {
      const meta = await backupToFirebase(db, {
        updatedBy: currentUser.displayName,
        pengurus: loadPengurusYayasan(),
      });
      setCloudBackupMeta(meta);
      setCloudSyncState({ status: 'synced' });
      notify('Data berhasil dibackup ke Firebase Cloud Firestore');
      return { ok: true, meta };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan backup ke Firebase Cloud Firestore.';
      setCloudSyncState({ status: 'error', error: message });
      notify(message);
      return { ok: false, error: message };
    }
  };

  const handleCloudRestore = async (): Promise<
    { ok: true; meta: CloudBackupMeta | null } | { ok: false; error: string }
  > => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Hanya akun Admin yang dapat memulihkan data dari Cloud.' };
    }
    if (autoBackupTimerRef.current !== null) {
      window.clearTimeout(autoBackupTimerRef.current);
      autoBackupTimerRef.current = null;
    }
    try {
      const result = await restoreFromFirebase();
      const normalized = normalizeDatabase(result.data);
      isApplyingCloudRef.current = true;
      skipAutoBackupForDbRef.current = normalized;
      setDb(normalized);

      if (Array.isArray(result.pengurus)) {
        savePengurusYayasan(result.pengurus as PengurusYayasan[], { silent: true });
      }

      const nextMeta: CloudBackupMeta | null = result.updatedAtIso
        ? { updatedAtIso: result.updatedAtIso, updatedBy: result.updatedBy }
        : null;
      if (nextMeta) {
        setCloudBackupMeta(nextMeta);
      }
      setCloudSyncState({ status: 'synced' });

      notify('Data berhasil dipulihkan dari Firebase Cloud Firestore');
      return { ok: true, meta: nextMeta };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memulihkan data dari Firebase Cloud Firestore.';
      setCloudSyncState({ status: 'error', error: message });
      notify(message);
      return { ok: false, error: message };
    }
  };

  const handleLogout = () => {
    logoutSession();
    setCurrentUser(null);
    setSettingsOpen(false);
    notify('Anda telah keluar dari sistem');
  };

  const exitPublicFormMode = () => {
    setPublicRelawanMode(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('form');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  // Public Volunteer Registration Form Mode (?form=relawan or clicked from login/relawan)
  if (publicRelawanMode) {
    return (
      <PublicRelawanFormPage
        onBackToApp={exitPublicFormMode}
        onSyncedSubmit={(newRelawan) => {
          setDb((prev) => ({
            ...prev,
            relawan: [newRelawan, ...prev.relawan.filter((r) => r.ID !== newRelawan.ID)],
          }));
          notify(`Pendaftaran ${newRelawan.Nama_Lengkap} tersinkron ke Relawan & SDM`);
        }}
      />
    );
  }

  // Login Gate when unauthenticated
  if (!currentUser) {
    return (
      <LoginView
        onLoginSuccess={(session) => {
          setCurrentUser(session);
          setAccounts(loadAccounts());
          notify(`Selamat datang, ${session.displayName}`);
        }}
        onOpenPublicRelawanForm={() => setPublicRelawanMode(true)}
      />
    );
  }

  const headerMeta =
    activeRoute === 'kelolaDapur'
      ? kelolaDapurSubTab === 'statistik'
        ? {
            crumb: 'Kelola Dapur · Statistik Dapur',
            title: 'Statistik & Kesiapan Dapur SPPG',
          }
        : kelolaDapurSubTab === 'relawan'
          ? {
              crumb: 'Kelola Dapur · Relawan & SDM',
              title: 'Relawan & SDM Dapur SPPG',
            }
          : kelolaDapurSubTab === 'penerima'
            ? {
                crumb: 'Kelola Dapur · Data Penerima',
                title: 'Data Penerima Manfaat',
              }
            : kelolaDapurSubTab === 'sekolah'
              ? {
                  crumb: 'Kelola Dapur · Sekolah & Posyandu',
                  title: 'Sekolah & Posyandu Tersinkron',
                }
              : {
                  crumb: 'Kelola Dapur · Profil & Operasional',
                  title: 'Profil & Legalitas Dapur SPPG',
                }
      : activeRoute === 'anggaranSppg'
        ? keuanganSubTab === 'yayasan'
          ? {
              crumb: 'Keuangan · Keuangan Yayasan',
              title: 'Keuangan Yayasan Cahaya Wirabangsa',
            }
          : keuanganSubTab === 'dapur'
            ? {
                crumb: 'Keuangan · Keuangan Dapur SPPG',
                title: 'Keuangan & Anggaran Dapur SPPG',
              }
            : {
                crumb: 'Keuangan · Laporan',
                title: 'Laporan Bulanan & Arsip SPPG (PDF)',
              }
        : activeRoute === 'inventori'
          ? inventoriSubTab === 'yayasan'
            ? {
                crumb: 'Inventori · Inventori Yayasan',
                title: 'Inventori Aset Yayasan Cahaya Wirabangsa',
              }
            : {
                crumb: 'Inventori · Inventori Dapur',
                title: 'Inventori & Perlengkapan Dapur SPPG',
              }
          : activeRoute === 'administrasi'
            ? administrasiSubTab === 'surat'
              ? {
                  crumb: 'Administrasi · Surat Menyurat',
                  title: 'Administrasi Surat Masuk & Keluar',
                }
              : administrasiSubTab === 'dokumen'
                ? {
                    crumb: 'Administrasi · Legalitas & Dokumen',
                    title: 'Arsip Legalitas, SK & Perizinan SPPG',
                  }
                : {
                    crumb: 'Administrasi · Agenda & Notulensi',
                    title: 'Agenda Kegiatan & Notulensi Rapat',
                  }
            : ROUTE_TITLES[activeRoute];

  const userInitials =
    currentUser.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'CW';

  return (
    <div className="min-h-screen aisle-canvas text-slate-900 flex">
      <Sidebar
        activeRoute={activeRoute}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectRoute={(route) => setActiveRoute(route)}
        onExportDatabase={handleExportDatabase}
        onResetDatabase={handleResetDatabase}
        onOpenSettings={() => {
          setSettingsInitialTab('admin');
          setSettingsOpen(true);
        }}
        adminAvatar={adminAvatar}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 lg:py-6 flex flex-col">
        <div className="w-full max-w-[1280px] mx-auto flex-1 flex flex-col">
          {/* 2-Tier Top Header */}
          <header className="space-y-4 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka navigasi"
                  className="lg:hidden p-2.5 rounded-xl liquid-glass-bar text-slate-700 shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <div className="min-w-0">
                  {activeRoute !== 'ringkasan' && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
                      Yayasan Cahaya Wirabangsa ·{' '}
                      <span className="text-[#15803D]">{headerMeta.crumb}</span>
                    </p>
                  )}
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                    {activeRoute === 'ringkasan'
                      ? `Selamat datang, ${currentUser.displayName}`
                      : headerMeta.title}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {isFirebaseConfigured() && cloudSyncState.status !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsInitialTab('data');
                      setSettingsOpen(true);
                    }}
                    title={
                      cloudSyncState.status === 'error'
                        ? cloudSyncState.error || 'Gagal sinkronisasi ke Cloud Firestore'
                        : cloudSyncState.status === 'saving'
                          ? 'Menyimpan perubahan ke Cloud Firestore...'
                          : cloudSyncState.status === 'connecting'
                            ? 'Menghubungkan ke Cloud Firestore...'
                            : 'Data tersinkronisasi real-time dengan Cloud Firestore'
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl liquid-glass-bar text-[11px] font-medium transition-colors whitespace-nowrap ${
                      cloudSyncState.status === 'error'
                        ? 'text-rose-600 border-rose-200/80'
                        : cloudSyncState.status === 'synced'
                          ? 'text-[#15803D]'
                          : 'text-slate-600'
                    }`}
                  >
                    {cloudSyncState.status === 'saving' && (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-[#15803D]" />
                        <span>Menyimpan ke Cloud...</span>
                      </>
                    )}
                    {cloudSyncState.status === 'connecting' && (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-slate-500" />
                        <span className="hidden sm:inline">Menghubungkan...</span>
                      </>
                    )}
                    {cloudSyncState.status === 'synced' && (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
                        <span>Tersinkronisasi</span>
                      </>
                    )}
                    {cloudSyncState.status === 'error' && (
                      <>
                        <AlertCircle className="w-3 h-3 text-rose-600" />
                        <span>Gagal sinkronisasi</span>
                      </>
                    )}
                  </button>
                )}

                {!isFirebaseConfigured() && currentUser.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsInitialTab('data');
                      setSettingsOpen(true);
                    }}
                    title="Konfigurasi Firebase Cloud Firestore di .env atau Vercel untuk auto-backup"
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl liquid-glass-bar text-[11px] font-medium text-slate-500 hover:text-[#15803D] transition-colors whitespace-nowrap"
                  >
                    <Cloud className="w-3 h-3" />
                    <span>Cloud belum diatur</span>
                  </button>
                )}

                {currentUser.role === 'pengurus' && (
                  <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                    <Lock className="w-3 h-3" />
                    <span>Akses Pengurus · Tidak Bisa Edit/Hapus</span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSync}
                  title="Sinkronkan Data"
                  aria-label="Sinkronkan Data"
                  className="relative w-10 h-10 rounded-xl liquid-glass-bar text-slate-600 hover:text-[#15803D] flex items-center justify-center transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${syncSpinning ? 'animate-spin' : ''}`} />
                  <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsInitialTab('admin');
                    setSettingsOpen(true);
                  }}
                  title={`${currentUser.displayName} · Pengaturan`}
                  className="hidden sm:flex w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-[#15803D] to-emerald-400 text-white text-xs font-bold items-center justify-center shadow-xs border-2 border-white"
                >
                  {adminAvatar && currentUser.role === 'admin' ? (
                    <img src={adminAvatar} alt={currentUser.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                </button>
              </div>
            </div>

            {/* Tier 2: Full-width Search Bar */}
            <div className="relative">
              <div className="flex items-center gap-2.5 liquid-glass-bar rounded-xl px-3.5 py-2.5 focus-within:border-[#15803D] focus-within:ring-2 focus-within:ring-emerald-500/15 transition-all">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={globalSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => {
                    setGlobalSearch(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Cari dapur SPPG, relawan, penerima manfaat, inventori, administrasi..."
                  aria-label="Pencarian cepat lintas data"
                  className="w-full bg-transparent text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                {globalSearch ? (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch('')}
                    aria-label="Hapus pencarian"
                    className="p-0.5 rounded text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-white/50 dark:bg-slate-800/60 border border-white/60 dark:border-white/10 text-slate-500 font-mono text-[11px] font-medium shrink-0">
                    ⌘K
                  </kbd>
                )}
              </div>

              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 liquid-glass-popover rounded-2xl overflow-hidden">
                  {searchHits.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-slate-500">
                      Tidak ditemukan hasil untuk &ldquo;{globalSearch}&rdquo;.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                      {searchHits.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          onMouseDown={() => {
                            if (hit.kelolaDapurSub) setKelolaDapurSubTab(hit.kelolaDapurSub);
                            if (hit.inventoriSub) setInventoriSubTab(hit.inventoriSub);
                            if (hit.administrasiSub) setAdministrasiSubTab(hit.administrasiSub);
                            setActiveRoute(hit.route);
                            setGlobalSearch('');
                            setSearchFocused(false);
                          }}
                          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {hit.label}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{hit.meta}</p>
                          </div>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#15803D] shrink-0">
                            {hit.badge}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Active View */}
          <div className="flex-1 min-w-0">
            {activeRoute === 'ringkasan' && (
              <RingkasanView
                dapurList={dapurComputed}
                penerimaList={db.penerima}
                sekolahList={db.sekolahPosyandu}
                relawanList={db.relawan}
                anggaranList={db.anggaran}
                investorList={investorComputed}
                porsiHarianList={db.porsiHarian}
                onSavePorsiHarian={handleSavePorsiHarian}
                onNavigate={(route) => {
                  if (route === 'statistikDapur') {
                    setKelolaDapurSubTab('statistik');
                    setActiveRoute('kelolaDapur');
                    return;
                  }
                  if (route === 'relawan') {
                    setKelolaDapurSubTab('relawan');
                    setActiveRoute('kelolaDapur');
                    return;
                  }
                  if (route === 'penerima' || route === 'sekolahPosyandu') {
                    setKelolaDapurSubTab('sekolah');
                    setActiveRoute('kelolaDapur');
                    return;
                  }
                  if (route === 'laporanPdf') {
                    setKeuanganSubTab('laporan');
                    setActiveRoute('anggaranSppg');
                    return;
                  }
                  if (route === 'anggaranSppg') setKeuanganSubTab('dapur');
                  setActiveRoute(route);
                }}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            )}

            {activeRoute === 'kelolaDapur' && (
              <div className="space-y-6">
                {/* Sub-Menu Switcher Bar untuk Kelola Dapur */}
                <div className="glass-panel rounded-2xl p-2 flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Sub menu Kelola Dapur"
                    className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={kelolaDapurSubTab === 'profil'}
                      onClick={() => setKelolaDapurSubTab('profil')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        kelolaDapurSubTab === 'profil'
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      <span>Profil Dapur</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={kelolaDapurSubTab === 'statistik'}
                      onClick={() => setKelolaDapurSubTab('statistik')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        kelolaDapurSubTab === 'statistik'
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Statistik Dapur</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={kelolaDapurSubTab === 'relawan'}
                      onClick={() => setKelolaDapurSubTab('relawan')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        kelolaDapurSubTab === 'relawan'
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Relawan &amp; SDM</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      disabled
                      aria-selected={false}
                      aria-disabled="true"
                      title="Sub menu Data Penerima dibekukan sementara"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap bg-slate-100/70 text-slate-400 opacity-60 cursor-not-allowed select-none"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Data Penerima</span>
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200/80 text-slate-500">
                        Beku
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={kelolaDapurSubTab === 'sekolah'}
                      onClick={() => setKelolaDapurSubTab('sekolah')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        kelolaDapurSubTab === 'sekolah'
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Sekolah &amp; Posyandu</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={kelolaDapurSubTab === 'legalitas'}
                      onClick={() => setKelolaDapurSubTab('legalitas')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        kelolaDapurSubTab === 'legalitas'
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Legalitas &amp; Dokumen</span>
                    </button>
                  </div>
                </div>

                {(kelolaDapurSubTab === 'profil' || kelolaDapurSubTab === 'legalitas') && (
                  <KelolaDapurView
                    kelolaDapurSubTab={kelolaDapurSubTab}
                    dapurList={dapurComputed}
                    relawanList={db.relawan}
                    sekolahList={db.sekolahPosyandu}
                    investorList={investorComputed}
                    porsiHarianList={db.porsiHarian}
                    maintenanceList={db.maintenance || []}
                    modalOpen={dapurModal.open}
                    editingDapur={dapurModal.editing}
                    onOpenCreate={() => setDapurModal({ open: true, editing: null })}
                    onOpenEdit={(d) => setDapurModal({ open: true, editing: d })}
                    onCloseModal={() => setDapurModal({ open: false, editing: null })}
                    onSaveDapur={handleSaveDapur}
                    onDeleteDapur={handleDeleteDapur}
                    onSavePorsiHarian={handleSavePorsiHarian}
                    onDeletePorsiHarian={handleDeletePorsiHarian}
                    onSaveMaintenance={handleSaveMaintenance}
                    onDeleteMaintenance={handleDeleteMaintenance}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                )}

                {kelolaDapurSubTab === 'statistik' && (
                  <StatistikDapurView
                    dapurList={dapurComputed}
                    relawanList={db.relawan}
                    penerimaList={db.penerima}
                    sekolahList={db.sekolahPosyandu}
                  />
                )}

                {kelolaDapurSubTab === 'relawan' && (
                  <RelawanView
                    relawanList={db.relawan}
                    dapurList={dapurComputed}
                    modalOpen={relawanModal.open}
                    editingItem={relawanModal.editing}
                    onOpenCreate={() => setRelawanModal({ open: true, editing: null })}
                    onOpenEdit={(item) => setRelawanModal({ open: true, editing: item })}
                    onCloseModal={() => setRelawanModal({ open: false, editing: null })}
                    onSaveRelawan={handleSaveRelawan}
                    onDeleteRelawan={handleDeleteRelawan}
                    onOpenPublicForm={() => setPublicRelawanMode(true)}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                )}

                {kelolaDapurSubTab === 'penerima' && (
                  <PenerimaView
                    penerimaList={db.penerima}
                    sekolahList={db.sekolahPosyandu}
                    dapurList={dapurComputed}
                    modalOpen={penerimaModal.open}
                    editingItem={penerimaModal.editing}
                    onOpenCreate={() => setPenerimaModal({ open: true, editing: null })}
                    onOpenEdit={(item) => setPenerimaModal({ open: true, editing: item })}
                    onCloseModal={() => setPenerimaModal({ open: false, editing: null })}
                    onSavePenerima={handleSavePenerima}
                    onImportPenerima={handleImportPenerima}
                    onDeletePenerima={handleDeletePenerima}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                )}

                {kelolaDapurSubTab === 'sekolah' && (
                  <SekolahPosyanduView
                    sekolahList={db.sekolahPosyandu}
                    penerimaList={db.penerima}
                    dapurList={dapurComputed}
                    modalOpen={sekolahModal.open}
                    editingItem={sekolahModal.editing}
                    onOpenCreate={() => setSekolahModal({ open: true, editing: null })}
                    onOpenEdit={(item) => setSekolahModal({ open: true, editing: item })}
                    onCloseModal={() => setSekolahModal({ open: false, editing: null })}
                    onSaveSekolah={handleSaveSekolah}
                    onDeleteSekolah={handleDeleteSekolah}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                )}
              </div>
            )}

            {activeRoute === 'anggaranSppg' && (
              <AnggaranView
                activeSubTab={keuanganSubTab}
                onChangeSubTab={setKeuanganSubTab}
                yayasanSubView={yayasanSubView}
                onChangeYayasanSubView={setYayasanSubView}
                anggaranList={db.anggaran}
                keuanganYayasanList={db.keuanganYayasan || []}
                dompetList={db.dompetYayasan || []}
                utangPengurusList={db.utangPengurus || []}
                inventoriYayasanList={db.inventoriYayasan || []}
                dapurList={dapurComputed}
                maintenanceList={db.maintenance || []}
                laporanList={db.laporanPdf}
                penerimaList={db.penerima}
                sekolahList={db.sekolahPosyandu}
                relawanList={db.relawan}
                investorList={investorComputed}
                porsiHarianList={db.porsiHarian}
                periodeSewaList={db.periodeSewa || []}
                modalOpen={anggaranModal.open}
                editingItem={anggaranModal.editing}
                onOpenCreate={() => setAnggaranModal({ open: true, editing: null })}
                onOpenEdit={(item) => setAnggaranModal({ open: true, editing: item })}
                onCloseModal={() => setAnggaranModal({ open: false, editing: null })}
                onSaveAnggaran={handleSaveAnggaran}
                onDeleteAnggaran={handleDeleteAnggaran}
                onSaveKeuanganYayasan={handleSaveKeuanganYayasan}
                onDeleteKeuanganYayasan={handleDeleteKeuanganYayasan}
                onSaveDompet={handleSaveDompet}
                onDeleteDompet={handleDeleteDompet}
                onSaveUtangPengurus={handleSaveUtangPengurus}
                onDeleteUtangPengurus={handleDeleteUtangPengurus}
                onUploadPdf={handleUploadPdf}
                onDeletePdf={handleDeletePdf}
                onNotify={notify}
                onNavigateInventori={() => {
                  setInventoriSubTab('yayasan');
                  setActiveRoute('inventori');
                }}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            )}

            {activeRoute === 'inventori' && (
              <InventoriView
                activeSubTab={inventoriSubTab}
                onChangeSubTab={setInventoriSubTab}
                inventoriYayasanList={db.inventoriYayasan || []}
                inventoriDapurList={db.inventoriDapur || []}
                kategoriYayasanList={db.kategoriInventoriYayasan || DEFAULT_KATEGORI_YAYASAN}
                kategoriDapurList={db.kategoriInventoriDapur || DEFAULT_KATEGORI_DAPUR}
                dapurList={dapurComputed}
                onSaveInventoriYayasan={handleSaveInventoriYayasan}
                onDeleteInventoriYayasan={handleDeleteInventoriYayasan}
                onSaveInventoriDapur={handleSaveInventoriDapur}
                onDeleteInventoriDapur={handleDeleteInventoriDapur}
                onUpdateKategoriYayasan={handleUpdateKategoriYayasan}
                onBatchAssignKategoriYayasan={handleBatchAssignKategoriYayasan}
                onUpdateKategoriDapur={handleUpdateKategoriDapur}
                onBatchAssignKategoriDapur={handleBatchAssignKategoriDapur}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            )}

            {activeRoute === 'investor' && (
              <InvestorView
                investorList={investorComputed}
                dapurList={dapurComputed}
                periodeSewaList={db.periodeSewa || []}
                porsiHarianList={db.porsiHarian}
                maintenanceList={db.maintenance || []}
                penerimaList={db.penerima}
                onSaveInvestor={handleSaveInvestor}
                onDeleteInvestor={handleDeleteInvestor}
                onSavePeriodeSewa={handleSavePeriodeSewa}
                onDeletePeriodeSewa={handleDeletePeriodeSewa}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            )}

            {activeRoute === 'administrasi' && (
              <AdministrasiView
                activeSubTab={administrasiSubTab}
                onChangeSubTab={setAdministrasiSubTab}
                suratList={db.administrasiSurat || []}
                dokumenList={db.administrasiDokumen || []}
                agendaList={db.administrasiAgenda || []}
                dapurList={dapurComputed}
                onSaveSurat={handleSaveSurat}
                onDeleteSurat={handleDeleteSurat}
                onSaveDokumen={handleSaveDokumen}
                onDeleteDokumen={handleDeleteDokumen}
                onSaveAgenda={handleSaveAgenda}
                onDeleteAgenda={handleDeleteAgenda}
                onNotify={notify}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            )}
          </div>
        </div>
      </main>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900/85 dark:bg-slate-800/90 backdrop-blur-xl border border-white/15 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_14px_32px_-8px_rgba(0,0,0,0.45)]"
        >
          {toastMsg}
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onExport={handleExportDatabase}
        onReset={handleResetDatabase}
        adminAvatar={adminAvatar}
        onAvatarChange={setAdminAvatar}
        themeMode={themeMode}
        onThemeChange={(mode) => {
          setThemeMode(mode);
          notify(
            mode === 'dark'
              ? 'Tema Mode Gelap aktif'
              : mode === 'light'
                ? 'Tema Mode Terang aktif'
                : 'Tema Default (Mint) aktif'
          );
        }}
        currentUser={currentUser}
        accounts={accounts}
        pengurusList={loadPengurusYayasan()}
        onCreatePengurusAccount={(input) => {
          const res = createPengurusAccount(input);
          if (res.ok) {
            setAccounts(res.accounts);
            notify(`Akun pengurus "${input.username}" dibuat`);
            return { ok: true };
          }
          return { ok: false, error: res.error };
        }}
        onUpdateCredentials={(input) => {
          const res = updateAccountCredentials(input);
          if (res.ok) {
            setAccounts(res.accounts);
            if (currentUser && res.updated.id === currentUser.accountId) {
              const nextSession: AuthSession = {
                ...currentUser,
                username: res.updated.username,
                displayName: res.updated.displayName,
              };
              setCurrentSession(nextSession);
              setCurrentUser(nextSession);
            }
            notify('Username / password berhasil diperbarui');
            return { ok: true };
          }
          return { ok: false, error: res.error };
        }}
        onResetAdminDefault={() => {
          const next = resetAdminToDefault();
          setAccounts(next);
          if (currentUser && currentUser.role === 'admin') {
            const adminAcc = next.find((a) => a.role === 'admin');
            if (adminAcc) {
              const nextSession: AuthSession = {
                ...currentUser,
                username: adminAcc.username,
                displayName: adminAcc.displayName,
              };
              setCurrentSession(nextSession);
              setCurrentUser(nextSession);
            }
          }
          notify('Akun Admin direset ke default (admin / admin123)');
        }}
        onToggleAccountActive={(id) => {
          const next = toggleAccountActive(id);
          setAccounts(next);
          notify('Status akun pengurus diperbarui');
        }}
        onDeleteAccount={(id) => {
          const next = deleteAccount(id);
          setAccounts(next);
          notify('Akun pengurus dihapus');
        }}
        onLogout={handleLogout}
        cloudBackupMeta={cloudBackupMeta}
        cloudSyncStatus={cloudSyncState.status}
        cloudSyncError={cloudSyncState.error}
        initialTab={settingsInitialTab}
        onCloudBackup={handleCloudBackup}
        onCloudRestore={handleCloudRestore}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    </div>
  );
}
