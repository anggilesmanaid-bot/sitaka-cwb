import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChefHat,
  Pencil,
  Plus,
  UserCheck,
  Users,
  Utensils,
  Wallet,
  X,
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
import { formatRupiah } from '../../utils/calculations';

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
}: RingkasanViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [chartTab, setChartTab] = useState<'7Hari' | 'Sasaran' | 'Dapur'>('7Hari');
  const [porsiModal, setPorsiModal] = useState<{
    open: boolean;
    dapurName: string;
    record: PorsiHarian | null;
  }>({
    open: false,
    dapurName: dapurList[0]?.Nama_Dapur || '',
    record: null,
  });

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

  // Beneficiary category & nutrition status breakdown
  const activePenerima = useMemo(
    () => penerimaList.filter((p) => p.Status !== 'Non-Aktif'),
    [penerimaList]
  );

  const kategoriEntries = useMemo(() => {
    const counts = activePenerima.reduce<Record<string, number>>((acc, p) => {
      const key = p.Kategori || 'Lainnya';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [activePenerima]);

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
              {penerimaList.length.toLocaleString('id-ID')}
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

        {/* Component 4: Tindakan (Actions) */}
        <div className="aisle-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium text-slate-500">Tindakan Cepat</p>
            <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('kelolaDapur')}
              className="w-full text-left text-xs font-semibold text-[#15803D] hover:underline flex items-center justify-between"
            >
              <span>+ Kelola Dapur &amp; Porsi</span>
              <span className="text-slate-400 font-normal">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('penerima')}
              className="w-full text-left text-xs font-semibold text-[#15803D] hover:underline flex items-center justify-between"
            >
              <span>+ Data Penerima Manfaat</span>
              <span className="text-slate-400 font-normal">→</span>
            </button>
          </div>
        </div>
      </div>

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
                    {activePenerima.length.toLocaleString('id-ID')}
                  </p>
                  <span className="text-xs font-semibold text-amber-600 tabular-nums">
                    {perluPantauanCount} perlu pantauan gizi
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('penerima')}
                  className="text-xs font-semibold text-[#15803D] hover:underline"
                >
                  Lihat Data Penerima
                </button>
              </div>

              <div className="space-y-3">
                {kategoriEntries.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada data penerima aktif.</p>
                ) : (
                  kategoriEntries.slice(0, 5).map(([kat, count], idx) => {
                    const pct =
                      activePenerima.length > 0
                        ? Math.round((count / activePenerima.length) * 100)
                        : 0;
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

      {/* Row 4: Full-Width Data Porsi Harian Setiap Dapur SPPG Table */}
      <section
        aria-label="Data Porsi Harian Setiap Dapur SPPG"
        className="aisle-card rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-bold text-slate-900">
              Data Porsi Harian Setiap Dapur SPPG
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Target porsi, realisasi distribusi harian, dan menu per dapur
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value || getTodayIso())}
                aria-label="Pilih tanggal porsi harian"
                className="pl-8 pr-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setPorsiModal({
                  open: true,
                  dapurName: dapurList[0]?.Nama_Dapur || '',
                  record:
                    porsiHarianList.find(
                      (p) =>
                        p.Tanggal === selectedDate &&
                        p.Dapur_SPPG === (dapurList[0]?.Nama_Dapur || '')
                    ) || null,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Porsi</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Dapur SPPG</th>
                <th className="py-3 px-4 text-right">Target</th>
                <th className="py-3 px-4 text-right">Tersalurkan</th>
                <th className="py-3 px-4 text-right">Cadangan</th>
                <th className="py-3 px-4">Menu Harian</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {porsiPerDapur.map(({ dapur, entry, target, tersalurkan, cadangan, menu }) => {
                const pct =
                  target > 0 ? Math.min(100, Math.round((tersalurkan / target) * 100)) : 0;
                return (
                  <tr key={dapur.ID} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            tersalurkan > 0 ? 'bg-[#15803D]' : 'bg-slate-300'
                          }`}
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{dapur.Nama_Dapur}</p>
                          <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {dapur.Kode_SPPG} · {dapur.Jumlah_Kelompok} lembaga
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {target.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-mono font-bold text-[#15803D] tabular-nums">
                        {tersalurkan.toLocaleString('id-ID')}
                      </span>
                      <div className="mt-1 ml-auto w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 95
                              ? 'bg-emerald-500'
                              : pct > 0
                                ? 'bg-[#15803D]'
                                : 'bg-slate-300'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {cadangan.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[220px]">
                      {menu ? (
                        <span className="line-clamp-2">{menu}</span>
                      ) : (
                        <span className="text-slate-400 italic">Belum dicatat</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setPorsiModal({
                            open: true,
                            dapurName: dapur.Nama_Dapur,
                            record: entry,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#ECFDF5] hover:bg-emerald-100 text-[#15803D] transition-colors"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{entry ? 'Edit' : 'Input'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Utensils className="w-3.5 h-3.5 text-[#15803D]" />
            <span>
              Total porsi tanggal <strong className="font-mono">{selectedDate}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            <span className="text-slate-500">
              Target:{' '}
              <strong className="text-slate-900">{totalTargetHari.toLocaleString('id-ID')}</strong>
            </span>
            <span className="text-slate-500">
              Tersalurkan:{' '}
              <strong className="text-[#15803D]">
                {totalTersalurkanHari.toLocaleString('id-ID')} ({capaianHariPct}%)
              </strong>
            </span>
            <span className="text-slate-500">
              Cadangan:{' '}
              <strong className="text-slate-900">
                {totalCadanganHari.toLocaleString('id-ID')}
              </strong>
            </span>
          </div>
        </div>
      </section>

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
