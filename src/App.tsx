import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, RefreshCw, Search, X } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { AnggaranView } from './components/views/AnggaranView';
import { InvestorView } from './components/views/InvestorView';
import { KelolaDapurView } from './components/views/KelolaDapurView';
import { LaporanPdfView } from './components/views/LaporanPdfView';
import { PenerimaView } from './components/views/PenerimaView';
import { RelawanView } from './components/views/RelawanView';
import { RingkasanView } from './components/views/RingkasanView';
import { SekolahPosyanduView } from './components/views/SekolahPosyanduView';
import { StatistikDapurView } from './components/views/StatistikDapurView';
import { SettingsModal } from './components/SettingsModal';
import { useConfirm } from './components/ConfirmDialog';
import { createInitialDatabase } from './data/cahayaGiziSeed';
import {
  AnggaranDapur,
  AppDatabase,
  DapurSppg,
  InvestorDapur,
  KeuanganSubTab,
  LaporanPdf,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
  RelawanSdm,
  RouteId,
  SekolahPosyandu,
  TransaksiKeuanganYayasan,
} from './types/cahayaGizi';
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
    title: 'Selamat datang, Admin Yayasan',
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
  investor: {
    crumb: 'Mitra',
    title: 'Mitra & Bagi Hasil Sewa Dapur',
  },
  laporanPdf: {
    crumb: 'Laporan',
    title: 'Laporan Bulanan & Arsip SPPG (PDF)',
  },
};

function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      if (parsed && Array.isArray(parsed.dapur)) {
        const fallback = createInitialDatabase();
        const migratedFlag = localStorage.getItem('cahaya_gizi_sewa_2000_v1');
        let dapurList = parsed.dapur;
        if (!migratedFlag) {
          dapurList = parsed.dapur.map((d) => ({
            ...d,
            Tarif_Sewa_Per_Penerima: 2000,
          }));
          localStorage.setItem('cahaya_gizi_sewa_2000_v1', '1');
        }
        return {
          dapur: dapurList,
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
        };
      }
    }
  } catch {
    // Fallback to initial seed database
  }
  return createInitialDatabase();
}

interface SearchHit {
  id: string;
  label: string;
  meta: string;
  route: RouteId;
  badge: string;
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(loadDatabase);
  const [activeRoute, setActiveRoute] = useState<RouteId>('ringkasan');
  const [keuanganSubTab, setKeuanganSubTab] = useState<KeuanganSubTab>('yayasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [syncSpinning, setSyncSpinning] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminAvatar, setAdminAvatar] = useState<string>('');
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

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
          route: 'relawan',
          badge: 'Relawan & SDM',
        });
      }
    }

    for (const p of db.penerima) {
      if (
        p.Nama_Penerima.toLowerCase().includes(q) ||
        p.NIK_NIS.toLowerCase().includes(q) ||
        p.Sekolah_Posyandu.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `p-${p.ID}`,
          label: p.Nama_Penerima,
          meta: `${p.Kategori} · ${p.Sekolah_Posyandu}`,
          route: 'penerima',
          badge: 'Penerima',
        });
      }
    }

    for (const s of db.sekolahPosyandu) {
      if (s.Nama_Lembaga.toLowerCase().includes(q) || s.Wilayah.toLowerCase().includes(q)) {
        hits.push({
          id: `s-${s.ID}`,
          label: s.Nama_Lembaga,
          meta: `${s.Jenis_Lembaga} · ${s.Dapur_SPPG}`,
          route: 'sekolahPosyandu',
          badge: s.Jenis_Lembaga,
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
          badge: 'Investor',
        });
      }
    }

    return hits.slice(0, 8);
  }, [globalSearch, db]);

  // Save & Delete handlers
  const handleSaveDapur = (record: Omit<DapurSppg, 'ID'> & { ID?: string }) => {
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
    setDb((prev) => ({
      ...prev,
      dapur: prev.dapur.filter((d) => d.ID !== id),
    }));
    notify('Dapur SPPG dihapus');
  };

  const handleSaveRelawan = (
    record: Omit<RelawanSdm, 'ID' | 'Masuk_Biaya_Operasional'> & { ID?: string }
  ) => {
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
    setDb((prev) => ({
      ...prev,
      relawan: prev.relawan.filter((r) => r.ID !== id),
    }));
    notify('Data Relawan & SDM dihapus');
  };

  const handleSavePenerima = (record: Omit<PenerimaManfaat, 'ID'> & { ID?: string }) => {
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

  const handleDeletePenerima = (id: string) => {
    setDb((prev) => ({
      ...prev,
      penerima: prev.penerima.filter((p) => p.ID !== id),
    }));
    notify('Data Penerima Manfaat dihapus');
  };

  const handleSaveSekolah = (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => {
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
    setDb((prev) => ({
      ...prev,
      sekolahPosyandu: prev.sekolahPosyandu.filter((s) => s.ID !== id),
    }));
    notify('Data Sekolah / Posyandu dihapus');
  };

  const handleSaveAnggaran = (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => {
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
    setDb((prev) => ({
      ...prev,
      anggaran: prev.anggaran.filter((a) => a.ID !== id),
    }));
    notify('Data Anggaran dihapus');
  };

  const handleSaveKeuanganYayasan = (
    record: Omit<TransaksiKeuanganYayasan, 'ID'> & { ID?: string }
  ) => {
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
    setDb((prev) => ({
      ...prev,
      keuanganYayasan: (prev.keuanganYayasan || []).filter((t) => t.ID !== id),
    }));
    notify('Transaksi Keuangan Yayasan dihapus');
  };

  const handleSaveInvestor = (record: Omit<InvestorDapur, 'ID'> & { ID?: string }) => {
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
    setDb((prev) => ({
      ...prev,
      laporanPdf: prev.laporanPdf.filter((l) => l.ID !== id),
    }));
    notify('Laporan PDF dihapus');
  };

  const handleSavePorsiHarian = (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => {
    setDb((prev) => {
      const existingIdx = prev.porsiHarian.findIndex(
        (p) =>
          (record.ID && p.ID === record.ID) ||
          (p.Tanggal === record.Tanggal && p.Dapur_SPPG === record.Dapur_SPPG)
      );

      if (existingIdx !== -1) {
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
    setDb((prev) => ({
      ...prev,
      porsiHarian: prev.porsiHarian.filter((p) => p.ID !== id),
    }));
    notify('Data penerima manfaat harian dihapus');
  };

  const handleSavePeriodeSewa = (
    record: Omit<PeriodeSewaDapur, 'ID'> & { ID?: string }
  ) => {
    setDb((prev) => {
      const list = prev.periodeSewa || [];
      const existingIdx = list.findIndex(
        (p) =>
          (record.ID && p.ID === record.ID) ||
          (p.Periode === record.Periode && p.Dapur_SPPG === record.Dapur_SPPG)
      );
      if (existingIdx !== -1) {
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
    setDb((prev) => ({
      ...prev,
      periodeSewa: (prev.periodeSewa || []).filter((p) => p.ID !== id),
    }));
    notify('Data periode sewa dihapus');
  };

  const handleSaveMaintenance = (
    record: Omit<MaintenanceDapur, 'ID'> & { ID?: string }
  ) => {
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
    setDb((prev) => ({
      ...prev,
      maintenance: (prev.maintenance || []).filter((m) => m.ID !== id),
    }));
    notify('Data maintenance dapur dihapus');
  };

  const handleSync = () => {
    setSyncSpinning(true);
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
    const ok = await confirm({
      title: 'Reset Data Aplikasi',
      message: 'Kembalikan seluruh data ke data awal Yayasan Cahaya Wirabangsa?',
      confirmLabel: 'Reset Data',
    });
    if (!ok) return;
    setDb(createInitialDatabase());
    notify('Data dikembalikan ke setelan awal');
  };

  const headerMeta =
    activeRoute === 'anggaranSppg'
      ? keuanganSubTab === 'yayasan'
        ? {
            crumb: 'Keuangan · Keuangan Yayasan',
            title: 'Keuangan Yayasan Cahaya Wirabangsa',
          }
        : {
            crumb: 'Keuangan · Keuangan Dapur SPPG',
            title: 'Keuangan & Anggaran Dapur SPPG',
          }
      : ROUTE_TITLES[activeRoute];

  return (
    <div className="min-h-screen aisle-canvas text-slate-900 flex">
      <Sidebar
        activeRoute={activeRoute}
        keuanganSubTab={keuanganSubTab}
        pdfCount={db.laporanPdf.length}
        penerimaCount={db.penerima.length}
        dapurList={dapurComputed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectRoute={(route) => setActiveRoute(route)}
        onSelectKeuanganSubTab={(sub) => setKeuanganSubTab(sub)}
        onExportDatabase={handleExportDatabase}
        onResetDatabase={handleResetDatabase}
        onOpenSettings={() => setSettingsOpen(true)}
        adminAvatar={adminAvatar}
      />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 lg:py-6 flex flex-col">
        <div className="w-full max-w-[1280px] mx-auto flex-1 flex flex-col">
          {/* 2-Tier Top Header matching reference */}
          <header className="space-y-4 mb-6">
            {/* Tier 1: Greeting / Page Title + Action Cluster */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka navigasi"
                  className="lg:hidden p-2.5 rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs shrink-0"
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
                    {headerMeta.title}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSync}
                  title="Sinkronkan Data"
                  aria-label="Sinkronkan Data"
                  className="relative w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-600 hover:text-[#15803D] shadow-[0_2px_10px_-4px_rgba(6,78,59,0.08)] flex items-center justify-center transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${syncSpinning ? 'animate-spin' : ''}`} />
                  <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                </button>

                <div
                  title="Admin Yayasan Cahaya Wirabangsa"
                  className="hidden sm:flex w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-[#15803D] to-emerald-400 text-white text-xs font-bold items-center justify-center shadow-xs border-2 border-white"
                >
                  {adminAvatar ? (
                    <img src={adminAvatar} alt="Admin" className="w-full h-full object-cover" />
                  ) : (
                    <span>CW</span>
                  )}
                </div>
              </div>
            </div>

            {/* Tier 2: Full-width White Search Bar with ⌘K badge */}
            <div className="relative">
              <div className="flex items-center gap-2.5 bg-white rounded-xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(6,78,59,0.05)] px-3.5 py-2.5 focus-within:border-[#15803D] focus-within:ring-2 focus-within:ring-emerald-500/10 transition-all">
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
                  placeholder="Cari dapur SPPG, relawan, penerima manfaat, sekolah..."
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
                  <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-mono text-[11px] font-medium shrink-0">
                    ⌘K
                  </kbd>
                )}
              </div>

              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white rounded-2xl border border-slate-200/85 shadow-xl overflow-hidden">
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
                  if (route === 'anggaranSppg') setKeuanganSubTab('dapur');
                  setActiveRoute(route);
                }}
              />
            )}

            {activeRoute === 'kelolaDapur' && (
              <KelolaDapurView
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
              />
            )}

            {activeRoute === 'statistikDapur' && (
              <StatistikDapurView
                dapurList={dapurComputed}
                relawanList={db.relawan}
                penerimaList={db.penerima}
              />
            )}

            {activeRoute === 'relawan' && (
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
              />
            )}

            {activeRoute === 'penerima' && (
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
                onDeletePenerima={handleDeletePenerima}
              />
            )}

            {activeRoute === 'sekolahPosyandu' && (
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
              />
            )}

            {activeRoute === 'anggaranSppg' && (
              <AnggaranView
                activeSubTab={keuanganSubTab}
                onChangeSubTab={setKeuanganSubTab}
                anggaranList={db.anggaran}
                keuanganYayasanList={db.keuanganYayasan || []}
                dapurList={dapurComputed}
                maintenanceList={db.maintenance || []}
                modalOpen={anggaranModal.open}
                editingItem={anggaranModal.editing}
                onOpenCreate={() => setAnggaranModal({ open: true, editing: null })}
                onOpenEdit={(item) => setAnggaranModal({ open: true, editing: item })}
                onCloseModal={() => setAnggaranModal({ open: false, editing: null })}
                onSaveAnggaran={handleSaveAnggaran}
                onDeleteAnggaran={handleDeleteAnggaran}
                onSaveKeuanganYayasan={handleSaveKeuanganYayasan}
                onDeleteKeuanganYayasan={handleDeleteKeuanganYayasan}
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
              />
            )}

            {activeRoute === 'laporanPdf' && (
              <LaporanPdfView
                laporanList={db.laporanPdf}
                dapurList={dapurComputed}
                penerimaList={db.penerima}
                relawanList={db.relawan}
                anggaranList={db.anggaran}
                investorList={investorComputed}
                porsiHarianList={db.porsiHarian}
                maintenanceList={db.maintenance || []}
                periodeSewaList={db.periodeSewa || []}
                onUploadPdf={handleUploadPdf}
                onDeletePdf={handleDeletePdf}
                onNotify={notify}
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
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg"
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
      />
    </div>
  );
}
