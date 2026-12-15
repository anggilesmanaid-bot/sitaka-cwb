import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChefHat,
  Download,
  Eye,
  FileText,
  Handshake,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';
import {
  AnggaranDapur,
  DapurComputed,
  InvestorComputed,
  PenerimaManfaat,
  PorsiHarian,
  RelawanSdm,
  RouteId,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { formatRupiah, getSekolahPorsiCounts } from '../../utils/calculations';
import {
  DEFAULT_LEGALITAS_ITEMS,
  formatFileSizeLabel,
  LegalitasDocumentPreviewModal,
  LegalitasItem,
  LegalitasYayasanPanel,
  loadLegalitasItems,
  saveLegalitasItems,
} from '../LegalitasYayasanPanel';
import { PengurusYayasanPanel } from '../PengurusYayasanPanel';
import { WilayahIndonesiaSelects } from '../WilayahIndonesiaSelects';

interface RingkasanViewProps {
  dapurList: DapurComputed[];
  penerimaList: PenerimaManfaat[];
  sekolahList: SekolahPosyandu[];
  relawanList: RelawanSdm[];
  anggaranList: AnggaranDapur[];
  investorList: InvestorComputed[];
  porsiHarianList: PorsiHarian[];
  openPorsiModalTrigger?: number;
  onSavePorsiHarian: (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => void;
  onNavigate: (route: RouteId) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getPastDates(days: number, anchorIso: string): string[] {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const base = y && m && d ? new Date(y, m - 1, d) : new Date();
  const res: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    res.push(`${yy}-${mm}-${dd}`);
  }
  return res;
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

function formatWeekdayShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'short',
  });
}

interface ChartPoint {
  x: number;
  y: number;
}

function buildSmoothSvgPath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

const CHANNEL_STYLE: Record<string, { dot: string; bar: string }> = {
  'Bahan Baku': { dot: 'bg-[#15803D]', bar: 'bg-[#15803D]' },
  Operasional: { dot: 'bg-[#10B981]', bar: 'bg-[#10B981]' },
  'Sewa Bangunan': { dot: 'bg-[#6EE7B7]', bar: 'bg-[#6EE7B7]' },
};

const CATEGORY_DOTS = [
  'bg-[#15803D]',
  'bg-[#10B981]',
  'bg-[#34D399]',
  'bg-teal-500',
  'bg-amber-500',
];

interface FoundationProfile {
  idYayasan: string;
  namaYayasan: string;
  subjudul: string;
  ketuaYayasan: string;
  legalitas: string;
  alamat: string;
  kotaProvinsi: string;
  email: string;
  telepon: string;
  deskripsi: string;
}

const FOUNDATION_PROFILE_STORAGE_KEY = 'sitaka_profil_yayasan_v1';

const DEFAULT_FOUNDATION_PROFILE: FoundationProfile = {
  idYayasan: 'YYS-CW-001',
  namaYayasan: 'Yayasan Cahaya Wirabangsa',
  subjudul: 'Penyelenggara Satuan Pelayanan Pemenuhan Gizi (SPPG)',
  ketuaYayasan: 'R. Rizal Alam Arsyad, S.H.',
  legalitas: 'Mitra Program Makan Bergizi Gratis (MBG)',
  alamat: 'Jl. Inpres No. 28 Desa Limbangan Tengah, Kec. Bl. Limbangan',
  kotaProvinsi: 'Kabupaten Garut, Jawa Barat 44186',
  email: 'wirabangsacahaya@gmail.com',
  telepon: '0852-2083-5798',
  deskripsi:
    'Lembaga nirlaba pengelola unit dapur SPPG yang menyelenggarakan pemenuhan gizi terstandar bagi peserta didik, balita, ibu hamil, dan ibu menyusui melalui tata kelola operasional, relawan, dan kemitraan yang akuntabel.',
};

function loadFoundationProfile(): FoundationProfile {
  try {
    const raw = localStorage.getItem(FOUNDATION_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FoundationProfile>;
      if (parsed && typeof parsed.namaYayasan === 'string') {
        return { ...DEFAULT_FOUNDATION_PROFILE, ...parsed };
      }
    }
  } catch {
    // Fallback to default foundation profile
  }
  return DEFAULT_FOUNDATION_PROFILE;
}

export function RingkasanView({
  dapurList,
  penerimaList,
  sekolahList,
  relawanList,
  anggaranList,
  investorList,
  porsiHarianList,
  openPorsiModalTrigger = 0,
  onSavePorsiHarian,
  onNavigate,
  canEdit = true,
  canDelete = true,
}: RingkasanViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [chartTab, setChartTab] = useState<'7Hari' | 'Sasaran' | 'Dapur'>('7Hari');
  const [profilYayasan, setProfilYayasan] = useState<FoundationProfile>(loadFoundationProfile);
  const [legalitasItems, setLegalitasItems] = useState<LegalitasItem[]>(loadLegalitasItems);
  const [profilModalOpen, setProfilModalOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [porsiModal, setPorsiModal] = useState<{
    open: boolean;
    dapurName: string;
    record: PorsiHarian | null;
  }>({
    open: false,
    dapurName: dapurList[0]?.Nama_Dapur || '',
    record: null,
  });

  const handleSaveLegalitas = (nextItems: LegalitasItem[]) => {
    setLegalitasItems(nextItems);
    saveLegalitasItems(nextItems);
  };

  const handleRefreshLegalitas = () => {
    setLegalitasItems(loadLegalitasItems());
  };

  const handleSaveFoundationProfile = (
    nextProfile: FoundationProfile,
    nextLegalitas: LegalitasItem[]
  ) => {
    setProfilYayasan(nextProfile);
    try {
      localStorage.setItem(FOUNDATION_PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      // Ignore storage quota errors
    }
    handleSaveLegalitas(nextLegalitas);
    setProfilModalOpen(false);
  };

  useEffect(() => {
    if (openPorsiModalTrigger === 0) return;
    const defaultDapur = dapurList[0]?.Nama_Dapur || '';
    const existing =
      porsiHarianList.find(
        (p) => p.Tanggal === selectedDate && p.Dapur_SPPG === defaultDapur
      ) || null;
    setPorsiModal({
      open: true,
      dapurName: defaultDapur,
      record: existing,
    });
  }, [openPorsiModalTrigger, dapurList, porsiHarianList, selectedDate]);

  const totalSewa = dapurList.reduce((s, d) => s + d.Pendapatan_Sewa_Yayasan, 0);
  const totalBiayaOpYayasan = dapurList.reduce((s, d) => s + d.Biaya_Operasional_Yayasan, 0);
  const labaBersihSewa = totalSewa - totalBiayaOpYayasan;
  const labaMarginPct = totalSewa > 0 ? Math.round((labaBersihSewa / totalSewa) * 100) : 0;

  const operatingCount = dapurList.filter((d) => d.Status === 'Beroperasi').length;

  const uniqueMitraCount = useMemo(
    () =>
      new Set(
        investorList
          .map((i) => (i.NIK || i.Nama).trim().toLowerCase())
          .filter(Boolean)
      ).size,
    [investorList]
  );
  const activeMitraCount = useMemo(
    () => investorList.filter((i) => i.Status === 'Aktif').length,
    [investorList]
  );
  const totalInvestasiMitra = useMemo(
    () => investorList.reduce((s, i) => s + (Number(i.Nilai_Investasi) || 0), 0),
    [investorList]
  );

  // Daily portion rows mapped per Dapur SPPG for the selectedDate
  const porsiPerDapur = useMemo(() => {
    return dapurList.map((d) => {
      const entry = porsiHarianList.find(
        (p) => p.Tanggal === selectedDate && p.Dapur_SPPG === d.Nama_Dapur
      );
      return {
        dapur: d,
        entry: entry || null,
        target: entry ? entry.Target_Porsi : d.Jumlah_Penerima,
        tersalurkan: entry ? entry.Porsi_Tersalurkan : 0,
        cadangan: entry ? entry.Porsi_Cadangan : 0,
        menu: entry ? entry.Menu_Harian : '',
      };
    });
  }, [dapurList, porsiHarianList, selectedDate]);

  const totalTargetHari = porsiPerDapur.reduce((s, row) => s + row.target, 0);
  const totalTersalurkanHari = porsiPerDapur.reduce((s, row) => s + row.tersalurkan, 0);
  const totalCadanganHari = porsiPerDapur.reduce((s, row) => s + row.cadangan, 0);
  const capaianHariPct =
    totalTargetHari > 0
      ? Math.min(100, Math.round((totalTersalurkanHari / totalTargetHari) * 100))
      : 0;

  // 7-day trend ending on selectedDate
  const trendDays = useMemo(() => getPastDates(7, selectedDate), [selectedDate]);
  const trendData = useMemo(() => {
    return trendDays.map((tgl) => {
      const entries = porsiHarianList.filter((p) => p.Tanggal === tgl);
      const total = entries.reduce((s, e) => s + (Number(e.Porsi_Tersalurkan) || 0), 0);
      const target = entries.reduce((s, e) => s + (Number(e.Target_Porsi) || 0), 0);
      return {
        tanggal: tgl,
        label: formatShortDate(tgl),
        weekday: formatWeekdayShort(tgl),
        total,
        target,
      };
    });
  }, [trendDays, porsiHarianList]);

  const total7Hari = trendData.reduce((s, d) => s + d.total, 0);
  const maxTrend = Math.max(1, ...trendData.map((t) => t.total));

  // SVG Spline geometry (viewBox 640 x 190)
  const svgW = 640;
  const svgH = 190;
  const padX = 28;
  const padTop = 22;
  const padBottom = 20;
  const chartPoints = useMemo<ChartPoint[]>(() => {
    const usableW = svgW - padX * 2;
    const usableH = svgH - padTop - padBottom;
    return trendData.map((d, idx) => {
      const x =
        trendData.length > 1 ? padX + (idx / (trendData.length - 1)) * usableW : svgW / 2;
      const ratio = maxTrend > 0 ? d.total / maxTrend : 0;
      const y = padTop + (1 - ratio) * usableH;
      return { x, y };
    });
  }, [trendData, maxTrend]);

  const linePath = useMemo(() => buildSmoothSvgPath(chartPoints), [chartPoints]);
  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${svgH} L ${first.x.toFixed(1)} ${svgH} Z`;
  }, [linePath, chartPoints]);

  // Beneficiary category & portion breakdown (Sekolah/Posyandu + legacy Penerima fallback)
  const activePenerima = useMemo(
    () => penerimaList.filter((p) => p.Status !== 'Non-Aktif'),
    [penerimaList]
  );

  const sekolahPorsiSummary = useMemo(
    () => getSekolahPorsiCounts(sekolahList, penerimaList),
    [sekolahList, penerimaList]
  );

  const hasSchoolPortionInputs = useMemo(
    () =>
      sekolahList.some(
        (s) => s.Penerima_Porsi_Kecil !== undefined || s.Penerima_Porsi_Besar !== undefined
      ),
    [sekolahList]
  );

  const kategoriEntries = useMemo(() => {
    if (hasSchoolPortionInputs) {
      const entries: [string, number][] = [];
      if (sekolahPorsiSummary.porsiBesar > 0) {
        entries.push(['Porsi Besar (SD Kls 4–6 / SMP / SMA / B3)', sekolahPorsiSummary.porsiBesar]);
      }
      if (sekolahPorsiSummary.porsiKecil > 0) {
        entries.push(['Porsi Kecil (Balita / PAUD / TK / SD Kls 1–3)', sekolahPorsiSummary.porsiKecil]);
      }
      return entries;
    }
    const counts = activePenerima.reduce<Record<string, number>>((acc, p) => {
      const key = p.Kategori || 'Lainnya';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [hasSchoolPortionInputs, sekolahPorsiSummary, activePenerima]);

  const perluPantauanCount = activePenerima.filter((p) => p.Status_Gizi !== 'Normal').length;

  // Budget realization summary
  const totalAnggaran = anggaranList.reduce((s, a) => s + (Number(a.Nominal_Anggaran) || 0), 0);
  const totalRealisasi = anggaranList.reduce((s, a) => s + (Number(a.Realisasi) || 0), 0);
  const serapanPct = totalAnggaran > 0 ? Math.round((totalRealisasi / totalAnggaran) * 100) : 0;

  const kategoriAnggaranRows = useMemo(() => {
    return (['Bahan Baku', 'Operasional', 'Sewa Bangunan'] as const).map((kat) => {
      const items = anggaranList.filter((a) => a.Kategori_Anggaran === kat);
      const nominal = items.reduce((s, a) => s + (Number(a.Nominal_Anggaran) || 0), 0);
      const realisasi = items.reduce((s, a) => s + (Number(a.Realisasi) || 0), 0);
      const pct = nominal > 0 ? Math.round((realisasi / nominal) * 100) : 0;
      return { kat, nominal, realisasi, pct };
    });
  }, [anggaranList]);

  return (
    <div className="space-y-5">
      {/* Row 0: Profil & Informasi Yayasan */}
      <section
        aria-label="Profil Yayasan"
        className="aisle-card rounded-2xl p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-slate-200/80 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
              {!logoError ? (
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg"
                  alt={`Logo ${profilYayasan.namaYayasan}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-base font-bold text-[#15803D]">CW</span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-slate-500 tabular-nums">
                ID Yayasan: <span className="font-semibold text-slate-700">{profilYayasan.idYayasan}</span> · {profilYayasan.subjudul}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight text-balance">
                {profilYayasan.namaYayasan}
              </h2>
              <p className="text-[13px] text-slate-600 leading-relaxed max-w-3xl">
                {profilYayasan.deskripsi}
              </p>
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setProfilModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit Profil</span>
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400">Ketua Yayasan</p>
            <p className="mt-1 text-[13px] font-semibold text-slate-900 truncate">
              {profilYayasan.ketuaYayasan}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">{profilYayasan.legalitas}</p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400">Alamat Sekretariat</p>
            <p className="mt-1 text-[13px] font-semibold text-slate-900">
              {profilYayasan.alamat}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">
              {profilYayasan.kotaProvinsi}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400">Kontak Resmi</p>
            <p className="mt-1 text-[13px] font-semibold text-slate-900 tabular-nums truncate">
              {profilYayasan.telepon}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">{profilYayasan.email}</p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400">Cakupan Operasional</p>
            <p className="mt-1 text-[13px] font-semibold text-slate-900 tabular-nums">
              {operatingCount} dari {dapurList.length} Dapur Beroperasi
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums truncate">
              {sekolahList.length} sekolah &amp; posyandu · {totalTargetHari.toLocaleString('id-ID')} porsi/hari
            </p>
          </div>
        </div>
      </section>

      {/* Row 1: 4 Equal Clean White KPI Cards matching user request */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Component 1: Jumlah Dapur */}
        <div className="aisle-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium text-slate-500">Jumlah Dapur SPPG</p>
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {dapurList.length}
            </p>
            <p className="mt-1.5 text-xs flex items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {operatingCount}
              </span>
              <span className="text-slate-400 truncate">
                dapur beroperasi
              </span>
            </p>
          </div>
        </div>

        {/* Component 2: Jumlah Penerima Manfaat */}
        <div className="aisle-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium text-slate-500">Penerima Manfaat</p>
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {sekolahPorsiSummary.totalPenerima.toLocaleString('id-ID')}
            </p>
            <p className="mt-1.5 text-xs flex items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {sekolahList.length}
              </span>
              <span className="text-slate-400 truncate">sekolah &amp; posyandu</span>
            </p>
          </div>
        </div>

        {/* Component 3: Jumlah Relawan & SDM */}
        <div className="aisle-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium text-slate-500">Relawan &amp; SDM</p>
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {relawanList.length.toLocaleString('id-ID')}
            </p>
            <p className="mt-1.5 text-xs flex items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                Aktif
              </span>
              <span className="text-slate-400 truncate">
                petugas &amp; relawan dapur
              </span>
            </p>
          </div>
        </div>

        {/* Component 4: Jumlah Mitra */}
        <div className="aisle-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium text-slate-500">Jumlah Mitra</p>
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
              <Handshake className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {uniqueMitraCount.toLocaleString('id-ID')}
            </p>
            <p className="mt-1.5 text-xs flex items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {activeMitraCount}
              </span>
              <span className="text-slate-400 truncate">
                aktif · {formatRupiah(totalInvestasiMitra)}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Legalitas Yayasan (Persyaratan Pendirian Yayasan di Indonesia) */}
      <LegalitasYayasanPanel
        idYayasan={profilYayasan.idYayasan}
        namaYayasan={profilYayasan.namaYayasan}
        items={legalitasItems}
        onSaveItems={handleSaveLegalitas}
        onRefreshItems={handleRefreshLegalitas}
        canEdit={canEdit}
        canDelete={canDelete}
      />

      {/* Row 2: 12-Col Split -> Smooth Royal-Blue Spline Chart (Left 8) + Porsi Harian Dapur (Right 4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left Chart Card matching "Revenue" */}
        <section
          aria-label="Statistik Penerima Manfaat Harian"
          className="xl:col-span-8 aisle-card rounded-2xl p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[15px] font-bold text-slate-900">
                Statistik Penerima Manfaat Harian
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {chartTab === '7Hari'
                  ? `7 hari terakhir s/d ${formatShortDate(selectedDate)}`
                  : chartTab === 'Sasaran'
                    ? 'Distribusi kategori sasaran penerima manfaat aktif'
                    : 'Capaian porsi harian per unit Dapur SPPG'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/50">
              {(
                [
                  { id: '7Hari', label: '7 Hari' },
                  { id: 'Sasaran', label: 'Sasaran' },
                  { id: 'Dapur', label: 'Dapur' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartTab(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    chartTab === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {chartTab === '7Hari' && (
            <>
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                  {total7Hari.toLocaleString('id-ID')}
                </p>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 tabular-nums">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {capaianHariPct}% hari ini
                </span>
              </div>

              {/* Smooth Royal-Blue Spline Area Chart */}
              <div className="w-full pt-1">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-44 overflow-visible"
                  role="img"
                  aria-label="Grafik tren porsi harian 7 hari terakhir"
                >
                  <defs>
                    <linearGradient id="cahayaSplineFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#15803D" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#15803D" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[0.25, 0.5, 0.75, 1].map((g) => {
                    const y = padTop + g * (svgH - padTop - padBottom);
                    return (
                      <line
                        key={g}
                        x1={padX}
                        y1={y}
                        x2={svgW - padX}
                        y2={y}
                        stroke="#F1F5F9"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {areaPath && <path d={areaPath} fill="url(#cahayaSplineFill)" />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#15803D"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  )}

                  {chartPoints.map((pt, idx) => {
                    const day = trendData[idx];
                    const isSelected = day.tanggal === selectedDate;
                    return (
                      <g key={day.tanggal}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 5.5 : 3.5}
                          fill={isSelected ? '#15803D' : '#FFFFFF'}
                          stroke="#15803D"
                          strokeWidth="2"
                          className="cursor-pointer"
                          onClick={() => setSelectedDate(day.tanggal)}
                        >
                          <title>{`${day.label}: ${day.total.toLocaleString('id-ID')} porsi`}</title>
                        </circle>
                      </g>
                    );
                  })}
                </svg>

                <div className="grid grid-cols-7 gap-1 mt-2">
                  {trendData.map((day) => {
                    const isSelected = day.tanggal === selectedDate;
                    return (
                      <button
                        key={day.tanggal}
                        type="button"
                        onClick={() => setSelectedDate(day.tanggal)}
                        className={`text-center py-1 rounded-lg transition-colors ${
                          isSelected
                            ? 'bg-[#ECFDF5] text-[#15803D] font-semibold'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        <span className="block text-[11px]">{day.weekday}</span>
                        <span className="block font-mono text-[10px] tabular-nums">
                          {day.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {chartTab === 'Sasaran' && (
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                    {sekolahPorsiSummary.totalPenerima.toLocaleString('id-ID')}
                  </p>
                  <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                    {hasSchoolPortionInputs
                      ? `${sekolahPorsiSummary.porsiKecil.toLocaleString('id-ID')} kecil · ${sekolahPorsiSummary.porsiBesar.toLocaleString('id-ID')} besar`
                      : `${perluPantauanCount} perlu pantauan gizi`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sekolahPosyandu')}
                  className="text-xs font-semibold text-[#15803D] hover:underline"
                >
                  Lihat Sekolah &amp; Posyandu
                </button>
              </div>

              <div className="space-y-3">
                {kategoriEntries.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada data penerima aktif.</p>
                ) : (
                  kategoriEntries.slice(0, 5).map(([kat, count], idx) => {
                    const denom = hasSchoolPortionInputs
                      ? sekolahPorsiSummary.totalPenerima
                      : activePenerima.length;
                    const pct = denom > 0 ? Math.round((count / denom) * 100) : 0;
                    const dot = CATEGORY_DOTS[idx % CATEGORY_DOTS.length];
                    return (
                      <div key={kat} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-700">
                            <span className={`w-2 h-2 rounded-full ${dot}`} />
                            <span>{kat}</span>
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {count}{' '}
                            <span className="text-slate-400 font-normal ml-1">{pct}%</span>
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${dot}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {chartTab === 'Dapur' && (
            <div className="space-y-4 py-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {totalTersalurkanHari.toLocaleString('id-ID')} /{' '}
                  {totalTargetHari.toLocaleString('id-ID')} porsi
                </p>
                <span className="text-xs font-mono text-slate-500">{formatShortDate(selectedDate)}</span>
              </div>

              <div className="space-y-3">
                {porsiPerDapur.map(({ dapur, target, tersalurkan }) => {
                  const pct =
                    target > 0 ? Math.min(100, Math.round((tersalurkan / target) * 100)) : 0;
                  return (
                    <div key={dapur.ID} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{dapur.Nama_Dapur}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          <strong className="text-[#15803D]">
                            {tersalurkan.toLocaleString('id-ID')}
                          </strong>{' '}
                          / {target.toLocaleString('id-ID')} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#15803D]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right List Card matching "Recent Orders" */}
        <section className="xl:col-span-4 aisle-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-slate-900">
              Porsi Harian Dapur
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kelolaDapur')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Kelola Dapur
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {porsiPerDapur.map(({ dapur, entry, target, tersalurkan, menu }) => {
              const initials = dapur.Nama_Dapur.replace('Dapur SPPG ', '')
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              const recorded = Boolean(entry && tersalurkan > 0);

              return (
                <button
                  key={dapur.ID}
                  type="button"
                  onClick={() =>
                    setPorsiModal({
                      open: true,
                      dapurName: dapur.Nama_Dapur,
                      record: entry,
                    })
                  }
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold flex items-center justify-center shrink-0">
                      {initials || 'SP'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-slate-900 truncate">
                        {dapur.Nama_Dapur}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {menu || `Target ${target.toLocaleString('id-ID')} porsi`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        recorded
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {recorded ? 'Tercatat' : 'Belum'}
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-slate-900 tabular-nums">
                      {tersalurkan.toLocaleString('id-ID')}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Investor / Sekolah quick links inside same clean rhythm if < 4 dapurs */}
            <div className="pt-3 mt-1 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('sekolahPosyandu')}
                className="w-full flex items-center justify-between text-xs py-1 text-slate-600 hover:text-[#15803D] transition-colors"
              >
                <span className="font-medium">Sekolah &amp; Posyandu Tersinkron</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {sekolahList.length} lembaga
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('investor')}
                className="w-full flex items-center justify-between text-xs py-1 text-slate-600 hover:text-[#15803D] transition-colors"
              >
                <span className="font-medium">Mitra &amp; Bagi Hasil Sewa</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {investorList.length} mitra
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: 2 Equal Cards -> Ringkasan Dapur SPPG (Left) + Serapan Anggaran SPPG (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Card matching "Top Products" */}
        <section className="aisle-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-slate-900">
              Ringkasan Dapur SPPG
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kelolaDapur')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Lihat semua
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {dapurList.map((d) => (
              <div
                key={d.ID}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {d.Foto_Dapur_Url ? (
                    <img
                      src={d.Foto_Dapur_Url}
                      alt={d.Nama_Dapur}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-200/70 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
                      <ChefHat className="w-4.5 h-4.5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                      {d.Nama_Dapur}
                    </p>
                    <p className="text-xs text-slate-400 truncate tabular-nums">
                      {d.Total_Porsi.toLocaleString('id-ID')} porsi · {d.Jumlah_SDM} SDM ·{' '}
                      {d.Kepala_SPPG || '-'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <p className="text-[13.5px] font-bold text-slate-900">
                    {formatRupiah(d.Pendapatan_Sewa_Yayasan)}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    {formatRupiah(d.Tarif_Sewa_Per_Penerima || 2000)}/porsi ·{' '}
                    {d.Persen_Laba_Bersih_Sewa}% margin
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Card matching "Sales by Channel" */}
        <section className="aisle-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-slate-900">
              Serapan Anggaran SPPG
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('anggaranSppg')}
              className="text-xs font-medium text-slate-400 hover:text-[#15803D] transition-colors"
            >
              Realisasi {serapanPct}%
            </button>
          </div>

          <div className="space-y-4">
            {kategoriAnggaranRows.map((row) => {
              const style = CHANNEL_STYLE[row.kat] || {
                dot: 'bg-[#15803D]',
                bar: 'bg-[#15803D]',
              };
              return (
                <div key={row.kat} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                      <span>{row.kat}</span>
                    </span>
                    <span className="font-mono tabular-nums text-xs">
                      <strong className="font-semibold text-slate-900">
                        {formatRupiah(row.realisasi)}
                      </strong>{' '}
                      <span className="text-slate-400 ml-1">{row.pct}%</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${style.bar}`}
                      style={{ width: `${Math.min(100, row.pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 4: Data Pengurus Yayasan */}
      <PengurusYayasanPanel
        namaYayasan={profilYayasan.namaYayasan}
        canEdit={canEdit}
        canDelete={canDelete}
      />

      {/* Modal Input / Edit Porsi Harian */}
      <PorsiHarianModal
        isOpen={porsiModal.open}
        tanggal={selectedDate}
        dapurList={dapurList}
        initialDapur={porsiModal.dapurName}
        existing={porsiModal.record}
        porsiHarianList={porsiHarianList}
        onClose={() => setPorsiModal((prev) => ({ ...prev, open: false }))}
        onSave={(payload) => {
          onSavePorsiHarian(payload);
          setPorsiModal((prev) => ({ ...prev, open: false }));
        }}
      />

      <ProfilYayasanModal
        isOpen={profilModalOpen}
        profile={profilYayasan}
        legalitasItems={legalitasItems}
        onClose={() => setProfilModalOpen(false)}
        onSave={handleSaveFoundationProfile}
      />
    </div>
  );
}

interface PorsiHarianModalProps {
  isOpen: boolean;
  tanggal: string;
  dapurList: DapurComputed[];
  initialDapur: string;
  existing: PorsiHarian | null;
  porsiHarianList: PorsiHarian[];
  onClose: () => void;
  onSave: (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => void;
}

function PorsiHarianModal({
  isOpen,
  tanggal,
  dapurList,
  initialDapur,
  existing,
  porsiHarianList,
  onClose,
  onSave,
}: PorsiHarianModalProps) {
  const [selectedDapur, setSelectedDapur] = useState(initialDapur);
  const [dateVal, setDateVal] = useState(tanggal);
  const [target, setTarget] = useState('2850');
  const [tersalurkan, setTersalurkan] = useState('2840');
  const [cadangan, setCadangan] = useState('25');
  const [menu, setMenu] = useState('');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const targetDapur = initialDapur || dapurList[0]?.Nama_Dapur || '';
    setSelectedDapur(targetDapur);
    setDateVal(tanggal);

    const matched =
      existing ||
      porsiHarianList.find((p) => p.Tanggal === tanggal && p.Dapur_SPPG === targetDapur);

    if (matched) {
      setTarget(String(matched.Target_Porsi));
      setTersalurkan(String(matched.Porsi_Tersalurkan));
      setCadangan(String(matched.Porsi_Cadangan));
      setMenu(matched.Menu_Harian);
      setCatatan(matched.Catatan || '');
    } else {
      const dRef = dapurList.find((d) => d.Nama_Dapur === targetDapur);
      setTarget(String(dRef?.Jumlah_Penerima || 0));
      setTersalurkan('0');
      setCadangan('20');
      setMenu('');
      setCatatan('');
    }
  }, [isOpen, initialDapur, tanggal, existing, dapurList, porsiHarianList]);

  if (!isOpen) return null;

  const matchedForSelection = porsiHarianList.find(
    (p) => p.Tanggal === dateVal && p.Dapur_SPPG === selectedDapur
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: matchedForSelection?.ID,
      Tanggal: dateVal,
      Dapur_SPPG: selectedDapur,
      Target_Porsi: Number(target) || 0,
      Porsi_Tersalurkan: Number(tersalurkan) || 0,
      Porsi_Cadangan: Number(cadangan) || 0,
      Menu_Harian: menu.trim(),
      Catatan: catatan.trim(),
    });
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
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200/80 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {matchedForSelection ? 'Edit Data Porsi Harian' : 'Catat Data Porsi Harian'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dapur SPPG *</label>
            <select
              value={selectedDapur}
              onChange={(e) => {
                const nextDapur = e.target.value;
                setSelectedDapur(nextDapur);
                const found = porsiHarianList.find(
                  (p) => p.Tanggal === dateVal && p.Dapur_SPPG === nextDapur
                );
                if (found) {
                  setTarget(String(found.Target_Porsi));
                  setTersalurkan(String(found.Porsi_Tersalurkan));
                  setCadangan(String(found.Porsi_Cadangan));
                  setMenu(found.Menu_Harian);
                  setCatatan(found.Catatan || '');
                }
              }}
              className={inputCls}
            >
              {dapurList.map((d) => (
                <option key={d.ID} value={d.Nama_Dapur}>
                  {d.Nama_Dapur}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal *</label>
            <input
              type="date"
              required
              value={dateVal}
              onChange={(e) => setDateVal(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Porsi *
            </label>
            <input
              type="number"
              min="0"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Porsi Tersalurkan *
            </label>
            <input
              type="number"
              min="0"
              required
              value={tersalurkan}
              onChange={(e) => setTersalurkan(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Porsi Cadangan *
            </label>
            <input
              type="number"
              min="0"
              required
              value={cadangan}
              onChange={(e) => setCadangan(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Status pengantaran..."
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Menu Harian *
            </label>
            <input
              type="text"
              required
              value={menu}
              onChange={(e) => setMenu(e.target.value)}
              placeholder="Nasi, Ayam Teriyaki, Tumis Brokoli, Jeruk"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              Simpan Porsi Harian
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ProfilYayasanModalProps {
  isOpen: boolean;
  profile: FoundationProfile;
  legalitasItems: LegalitasItem[];
  onClose: () => void;
  onSave: (profile: FoundationProfile, legalitas: LegalitasItem[]) => void;
}

function ProfilYayasanModal({
  isOpen,
  profile,
  legalitasItems,
  onClose,
  onSave,
}: ProfilYayasanModalProps) {
  const [form, setForm] = useState<FoundationProfile>(profile);
  const [docs, setDocs] = useState<LegalitasItem[]>(legalitasItems);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<LegalitasItem | null>(null);
  const [provinsi, setProvinsi] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kelurahan, setKelurahan] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(profile);
      setDocs(legalitasItems);
      setUploadError(null);
      setPreviewDoc(null);
      const kotaParts = (profile.kotaProvinsi || '').split(',').map((s) => s.trim());
      setKabupaten(kotaParts[0] || '');
      setProvinsi((kotaParts[1] || '').replace(/\s+\d{5}$/, '').trim());
      setKecamatan('');
      setKelurahan('');
    }
  }, [isOpen, profile, legalitasItems]);

  if (!isOpen) return null;

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  const updateDoc = (id: string, patch: Partial<LegalitasItem>) => {
    setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const handleUploadDocFile = (id: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadError(
        `Ukuran berkas "${file.name}" melebihi batas 2 MB. Kompres atau pilih berkas lain.`
      );
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      updateDoc(id, {
        fileName: file.name,
        fileDataUrl: dataUrl,
        fileSizeLabel: formatFileSizeLabel(file.size),
        terpenuhi: true,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        idYayasan: form.idYayasan.trim() || DEFAULT_FOUNDATION_PROFILE.idYayasan,
        namaYayasan: form.namaYayasan.trim() || DEFAULT_FOUNDATION_PROFILE.namaYayasan,
        subjudul: form.subjudul.trim() || DEFAULT_FOUNDATION_PROFILE.subjudul,
        ketuaYayasan: form.ketuaYayasan.trim() || DEFAULT_FOUNDATION_PROFILE.ketuaYayasan,
        legalitas: form.legalitas.trim() || DEFAULT_FOUNDATION_PROFILE.legalitas,
        alamat: form.alamat.trim() || DEFAULT_FOUNDATION_PROFILE.alamat,
        kotaProvinsi: form.kotaProvinsi.trim() || DEFAULT_FOUNDATION_PROFILE.kotaProvinsi,
        email: form.email.trim() || DEFAULT_FOUNDATION_PROFILE.email,
        telepon: form.telepon.trim() || DEFAULT_FOUNDATION_PROFILE.telepon,
        deskripsi: form.deskripsi.trim() || DEFAULT_FOUNDATION_PROFILE.deskripsi,
      },
      docs
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-profil-yayasan-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200/80 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 id="modal-profil-yayasan-title" className="font-display text-base font-bold text-slate-900">
            Edit Informasi &amp; Profil Yayasan
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ID Yayasan *
            </label>
            <input
              type="text"
              required
              value={form.idYayasan}
              onChange={(e) => setForm((prev) => ({ ...prev, idYayasan: e.target.value }))}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Yayasan *
            </label>
            <input
              type="text"
              required
              value={form.namaYayasan}
              onChange={(e) => setForm((prev) => ({ ...prev, namaYayasan: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ketua Yayasan *
            </label>
            <input
              type="text"
              required
              value={form.ketuaYayasan}
              onChange={(e) => setForm((prev) => ({ ...prev, ketuaYayasan: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan Kemitraan / Legalitas
            </label>
            <input
              type="text"
              value={form.legalitas}
              onChange={(e) => setForm((prev) => ({ ...prev, legalitas: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subjudul / Peran Lembaga
            </label>
            <input
              type="text"
              value={form.subjudul}
              onChange={(e) => setForm((prev) => ({ ...prev, subjudul: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              No. Telepon / WhatsApp
            </label>
            <input
              type="text"
              value={form.telepon}
              onChange={(e) => setForm((prev) => ({ ...prev, telepon: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Resmi
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              className={inputCls}
            />
          </div>

          <WilayahIndonesiaSelects
            provinsi={provinsi}
            kabupaten={kabupaten}
            kecamatan={kecamatan}
            kelurahan={kelurahan}
            onChange={(next) => {
              setProvinsi(next.provinsi);
              setKabupaten(next.kabupaten);
              setKecamatan(next.kecamatan);
              setKelurahan(next.kelurahan);
              const existingZip = form.kotaProvinsi.match(/\b\d{5}\b/)?.[0] || '';
              const regionSummary = [
                next.kelurahan ? `Desa/Kel. ${next.kelurahan}` : '',
                next.kecamatan ? `Kec. ${next.kecamatan}` : '',
                next.kabupaten,
                next.provinsi,
              ]
                .filter(Boolean)
                .join(', ');
              if (regionSummary) {
                setForm((prev) => ({
                  ...prev,
                  kotaProvinsi: existingZip ? `${regionSummary} ${existingZip}` : regionSummary,
                }));
              }
            }}
            inputClassName={inputCls}
            labelClassName="block text-xs font-semibold text-slate-700 mb-1"
          />

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Sekretariat
            </label>
            <input
              type="text"
              value={form.alamat}
              onChange={(e) => setForm((prev) => ({ ...prev, alamat: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ringkasan Wilayah &amp; Kode Pos
            </label>
            <input
              type="text"
              value={form.kotaProvinsi}
              onChange={(e) => setForm((prev) => ({ ...prev, kotaProvinsi: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Profil Singkat Yayasan
            </label>
            <textarea
              rows={3}
              value={form.deskripsi}
              onChange={(e) => setForm((prev) => ({ ...prev, deskripsi: e.target.value }))}
              className={inputCls}
            />
          </div>

          {/* Upload Dokumen Legalitas Yayasan */}
          <div className="sm:col-span-2 pt-3 border-t border-slate-100 space-y-3">
            <div>
              <h4 className="font-display text-xs font-bold text-slate-900">
                Upload Dokumen Legalitas Yayasan
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Unggah salinan Akta Notaris, SK Kemenkumham, NPWP, NIB/OSS, Domisili, dan Rekening Yayasan (PDF/JPG/PNG, maks. 2 MB per berkas).
              </p>
            </div>

            {uploadError && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-2">
                <span>{uploadError}</span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-rose-500 hover:text-rose-800 shrink-0"
                  aria-label="Tutup peringatan"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {doc.namaDokumen}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">{doc.shortLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateDoc(doc.id, { terpenuhi: !doc.terpenuhi })}
                      title="Ubah status kelengkapan dokumen"
                      className={`inline-flex items-center gap-1 text-[10.5px] font-semibold shrink-0 ${
                        doc.terpenuhi ? 'text-[#15803D]' : 'text-[#E11D48]'
                      }`}
                    >
                      {doc.terpenuhi ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{doc.terpenuhi ? 'Terpenuhi' : 'Belum'}</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    value={doc.nomorDokumen}
                    onChange={(e) => updateDoc(doc.id, { nomorDokumen: e.target.value })}
                    placeholder={`Nomor ${doc.shortLabel}...`}
                    aria-label={`Nomor ${doc.namaDokumen}`}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-900 tabular-nums focus:outline-none focus:border-[#15803D]"
                  />

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-600 truncate">
                        {doc.fileName
                          ? `${doc.fileName}${doc.fileSizeLabel ? ` (${doc.fileSizeLabel})` : ''}`
                          : 'Belum ada file'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {doc.fileDataUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            title="Lihat berkas"
                            aria-label={`Lihat berkas ${doc.shortLabel}`}
                            className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                          <a
                            href={doc.fileDataUrl}
                            download={doc.fileName || `${doc.id}.pdf`}
                            title="Unduh berkas"
                            aria-label={`Unduh berkas ${doc.shortLabel}`}
                            className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <Download className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              updateDoc(doc.id, {
                                fileName: undefined,
                                fileDataUrl: undefined,
                                fileSizeLabel: undefined,
                              })
                            }
                            title="Hapus berkas"
                            aria-label={`Hapus berkas ${doc.shortLabel}`}
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}

                      <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECFDF5] hover:bg-emerald-100 text-[#15803D] text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap">
                        <Upload className="w-3 h-3" />
                        <span>{doc.fileName ? 'Ganti' : 'Upload'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          onChange={(e) => {
                            handleUploadDocFile(doc.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setForm(DEFAULT_FOUNDATION_PROFILE);
                setDocs(DEFAULT_LEGALITAS_ITEMS);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Kembalikan Default
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
              >
                Simpan Profil
              </button>
            </div>
          </div>
        </form>
      </div>

      {previewDoc?.fileDataUrl && (
        <LegalitasDocumentPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
}
