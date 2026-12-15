import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  ChefHat,
  CreditCard,
  Eye,
  FileBarChart2,
  FileText,
  Home,
  Landmark,
  Package,
  Pencil,
  PiggyBank,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AktifStatus,
  AnggaranDapur,
  DapurComputed,
  DompetYayasan,
  InventoriYayasan,
  InvestorComputed,
  JenisTransaksiYayasan,
  JenisUtangPengurus,
  KategoriAnggaran,
  KategoriKeuanganYayasan,
  KeuanganSubTab,
  KeuanganYayasanSubView,
  LaporanPdf,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
  RelawanSdm,
  SekolahPosyandu,
  StatusUtangPengurus,
  TipeDompetYayasan,
  TransaksiKeuanganYayasan,
  UtangPengurus,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { DateRangeCalendarPicker } from '../DateRangeCalendarPicker';
import { ExportMenuButton } from '../ExportMenuButton';
import { LaporanPdfView } from './LaporanPdfView';

interface AnggaranViewProps {
  activeSubTab: KeuanganSubTab;
  onChangeSubTab: (sub: KeuanganSubTab) => void;
  yayasanSubView?: KeuanganYayasanSubView;
  onChangeYayasanSubView?: (view: KeuanganYayasanSubView) => void;
  anggaranList: AnggaranDapur[];
  keuanganYayasanList: TransaksiKeuanganYayasan[];
  dompetList: DompetYayasan[];
  utangPengurusList?: UtangPengurus[];
  inventoriYayasanList: InventoriYayasan[];
  dapurList: DapurComputed[];
  maintenanceList: MaintenanceDapur[];
  laporanList: LaporanPdf[];
  penerimaList: PenerimaManfaat[];
  sekolahList?: SekolahPosyandu[];
  relawanList: RelawanSdm[];
  investorList: InvestorComputed[];
  porsiHarianList: PorsiHarian[];
  periodeSewaList: PeriodeSewaDapur[];
  modalOpen: boolean;
  editingItem: AnggaranDapur | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: AnggaranDapur) => void;
  onCloseModal: () => void;
  onSaveAnggaran: (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => void;
  onDeleteAnggaran: (id: string) => void;
  onSaveKeuanganYayasan: (
    record: Omit<TransaksiKeuanganYayasan, 'ID'> & { ID?: string }
  ) => void;
  onDeleteKeuanganYayasan: (id: string) => void;
  onSaveDompet: (record: Omit<DompetYayasan, 'ID'> & { ID?: string }) => void;
  onDeleteDompet: (id: string) => void;
  onSaveUtangPengurus?: (record: Omit<UtangPengurus, 'ID'> & { ID?: string }) => void;
  onDeleteUtangPengurus?: (id: string) => void;
  onUploadPdf: (record: Omit<LaporanPdf, 'ID'>) => void;
  onDeletePdf: (id: string) => void;
  onNotify: (msg: string) => void;
  onNavigateInventori?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

const KATEGORI_YAYASAN_OPTIONS: KategoriKeuanganYayasan[] = [
  'Bagi Hasil Sewa Dapur',
  'Operasional Sekretariat',
  'Gaji Pengurus Yayasan',
  'Legalitas & Perizinan',
  'Donasi & Hibah',
  'Program Sosial & Gizi',
  'Pembelian Aset & Inventori',
  'Pelunasan Hutang / Piutang',
  'Lainnya',
];

const TIPE_DOMPET_OPTIONS: TipeDompetYayasan[] = [
  'Tunai',
  'Rekening',
  'Tabungan',
  'Piutang',
  'Hutang',
];

const KEWAJIBAN_LAINNYA_KEY = 'sitaka_kewajiban_lainnya_v1';

function loadKewajibanLainnya(): number {
  try {
    const raw = localStorage.getItem(KEWAJIBAN_LAINNYA_KEY);
    if (raw) {
      const n = Number(raw);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    }
  } catch {
    // ignore
  }
  return 0;
}

export function AnggaranView({
  activeSubTab,
  onChangeSubTab,
  yayasanSubView: controlledYayasanView,
  onChangeYayasanSubView,
  anggaranList,
  keuanganYayasanList,
  dompetList,
  utangPengurusList = [],
  inventoriYayasanList,
  dapurList,
  maintenanceList,
  laporanList,
  penerimaList,
  sekolahList = [],
  relawanList,
  investorList,
  porsiHarianList,
  periodeSewaList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveAnggaran,
  onDeleteAnggaran,
  onSaveKeuanganYayasan,
  onDeleteKeuanganYayasan,
  onSaveDompet,
  onDeleteDompet,
  onSaveUtangPengurus,
  onDeleteUtangPengurus,
  onUploadPdf,
  onDeletePdf,
  onNotify,
  onNavigateInventori,
  canEdit = true,
  canDelete = true,
}: AnggaranViewProps) {
  const confirm = useConfirm();

  const [internalYayasanView, setInternalYayasanView] =
    useState<KeuanganYayasanSubView>('beranda');
  const rawYayasanView = controlledYayasanView ?? internalYayasanView;
  const validYayasanViews: KeuanganYayasanSubView[] = [
    'beranda',
    'pendapatan',
    'pengeluaran',
    'utangPengurus',
    'laporan',
  ];
  const activeYayasanView: KeuanganYayasanSubView = validYayasanViews.includes(rawYayasanView)
    ? rawYayasanView
    : 'beranda';
  const setActiveYayasanView = (view: KeuanganYayasanSubView) => {
    setInternalYayasanView(view);
    onChangeYayasanSubView?.(view);
  };

  // Sub-menu 2: Keuangan Dapur SPPG state
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterKategori, setFilterKategori] = useState<'ALL' | KategoriAnggaran>('ALL');

  // Sub-menu Yayasan: Pendapatan & Pengeluaran filters/modals
  const [searchPendapatan, setSearchPendapatan] = useState('');
  const [filterKatPendapatan, setFilterKatPendapatan] = useState<'ALL' | KategoriKeuanganYayasan>(
    'ALL'
  );
  const [filterDompetPendapatan, setFilterDompetPendapatan] = useState<string>('ALL');

  const [searchPengeluaran, setSearchPengeluaran] = useState('');
  const [filterKatPengeluaran, setFilterKatPengeluaran] = useState<
    'ALL' | KategoriKeuanganYayasan
  >('ALL');
  const [filterDompetPengeluaran, setFilterDompetPengeluaran] = useState<string>('ALL');

  const [yayasanModal, setYayasanModal] = useState<{
    open: boolean;
    editing: TransaksiKeuanganYayasan | null;
    defaultJenis?: JenisTransaksiYayasan;
  }>({ open: false, editing: null });
  const [viewingYayasanTx, setViewingYayasanTx] = useState<TransaksiKeuanganYayasan | null>(null);
  const [viewingAnggaran, setViewingAnggaran] = useState<AnggaranDapur | null>(null);

  // Dompet Yayasan state (inside Aset Bersih)
  const [filterTipeDompet, setFilterTipeDompet] = useState<'ALL' | TipeDompetYayasan>('ALL');
  const [dompetModal, setDompetModal] = useState<{
    open: boolean;
    editing: DompetYayasan | null;
  }>({ open: false, editing: null });
  const [viewingDompet, setViewingDompet] = useState<DompetYayasan | null>(null);

  // Utang Pengurus state
  const [searchUtang, setSearchUtang] = useState('');
  const [filterJenisUtang, setFilterJenisUtang] = useState<'ALL' | JenisUtangPengurus>('ALL');
  const [filterStatusUtang, setFilterStatusUtang] = useState<'ALL' | StatusUtangPengurus>('ALL');
  const [utangModal, setUtangModal] = useState<{
    open: boolean;
    editing: UtangPengurus | null;
  }>({ open: false, editing: null });
  const [viewingUtang, setViewingUtang] = useState<UtangPengurus | null>(null);

  // Laporan Keuangan Yayasan state
  const [filterBulanLaporan, setFilterBulanLaporan] = useState<string>('ALL');
  const [showYayasanPdfModal, setShowYayasanPdfModal] = useState<boolean>(false);

  // Kewajiban tambahan editable (persisted) & simulation calculator toggles in Beranda
  const [kewajibanLainnya, setKewajibanLainnya] = useState<number>(loadKewajibanLainnya);
  const [kewajibanInput, setKewajibanInput] = useState<string>(() =>
    String(loadKewajibanLainnya())
  );
  const [includeAsetFisik, setIncludeAsetFisik] = useState(true);
  const [includePiutang, setIncludePiutang] = useState(true);
  const [includeKewajiban, setIncludeKewajiban] = useState(true);

  const handleSaveKewajibanLainnya = (val: number) => {
    const clean = Math.max(0, Math.round(val) || 0);
    setKewajibanLainnya(clean);
    setKewajibanInput(String(clean));
    try {
      localStorage.setItem(KEWAJIBAN_LAINNYA_KEY, String(clean));
    } catch {
      // ignore
    }
  };

  // Keuangan Dapur SPPG computations
  const filteredDapurAnggaran = useMemo(
    () =>
      anggaranList.filter((a) => {
        if (filterDapur !== 'ALL' && a.Dapur_SPPG !== filterDapur) return false;
        if (filterKategori !== 'ALL' && a.Kategori_Anggaran !== filterKategori) return false;
        return true;
      }),
    [anggaranList, filterDapur, filterKategori]
  );

  const sumByKat = (kat: KategoriAnggaran) => {
    const rows = filteredDapurAnggaran.filter((a) => a.Kategori_Anggaran === kat);
    return {
      nominal: rows.reduce((s, a) => s + (Number(a.Nominal_Anggaran) || 0), 0),
      realisasi: rows.reduce((s, a) => s + (Number(a.Realisasi) || 0), 0),
    };
  };

  const bahanBaku = sumByKat('Bahan Baku');
  const operasional = sumByKat('Operasional');
  const sewaBangunan = sumByKat('Sewa Bangunan');

  const totalGajiRelawan = dapurList
    .filter((d) => filterDapur === 'ALL' || d.Nama_Dapur === filterDapur)
    .reduce((s, d) => s + d.Gaji_Relawan_Operasional, 0);

  // Keuangan Yayasan computations (Dapur contribution)
  const dapurKontribusiRows = useMemo(() => {
    return dapurList.map((d) => {
      const maintDapur = maintenanceList
        .filter((m) => m.Dapur_SPPG === d.Nama_Dapur)
        .reduce((s, m) => s + (Number(m.Biaya) || 0), 0);
      const biayaGabungan = d.Biaya_Operasional_Yayasan + maintDapur;
      const sewaKotor = d.Pendapatan_Sewa_Yayasan;
      const labaBersih = Math.max(0, sewaKotor - biayaGabungan);
      const bagianYayasan20 = Math.round(labaBersih * 0.2);
      const poolMitra80 = labaBersih - bagianYayasan20;
      return {
        id: d.ID,
        namaDapur: d.Nama_Dapur,
        kode: d.Kode_SPPG,
        totalPorsi: d.Total_Porsi,
        sewaKotor,
        biayaGabungan,
        labaBersih,
        bagianYayasan20,
        poolMitra80,
      };
    });
  }, [dapurList, maintenanceList]);

  const totalBagianYayasanDapur = useMemo(
    () => dapurKontribusiRows.reduce((s, r) => s + r.bagianYayasan20, 0),
    [dapurKontribusiRows]
  );

  // Pendapatan & Pengeluaran computations
  const filteredPendapatanTx = useMemo(() => {
    const q = searchPendapatan.trim().toLowerCase();
    return keuanganYayasanList
      .filter((tx) => {
        if (tx.Jenis !== 'Pemasukan') return false;
        if (filterKatPendapatan !== 'ALL' && tx.Kategori !== filterKatPendapatan) return false;
        if (filterDompetPendapatan !== 'ALL' && tx.Dompet_ID !== filterDompetPendapatan)
          return false;
        if (
          q &&
          !tx.Uraian.toLowerCase().includes(q) &&
          !tx.Sumber_Tujuan.toLowerCase().includes(q) &&
          !tx.Referensi.toLowerCase().includes(q) &&
          !(tx.Nama_Dompet || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.Tanggal.localeCompare(a.Tanggal));
  }, [
    keuanganYayasanList,
    filterKatPendapatan,
    filterDompetPendapatan,
    searchPendapatan,
  ]);

  const filteredPengeluaranTx = useMemo(() => {
    const q = searchPengeluaran.trim().toLowerCase();
    return keuanganYayasanList
      .filter((tx) => {
        if (tx.Jenis !== 'Pengeluaran') return false;
        if (filterKatPengeluaran !== 'ALL' && tx.Kategori !== filterKatPengeluaran) return false;
        if (filterDompetPengeluaran !== 'ALL' && tx.Dompet_ID !== filterDompetPengeluaran)
          return false;
        if (
          q &&
          !tx.Uraian.toLowerCase().includes(q) &&
          !tx.Sumber_Tujuan.toLowerCase().includes(q) &&
          !tx.Referensi.toLowerCase().includes(q) &&
          !(tx.Nama_Dompet || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.Tanggal.localeCompare(a.Tanggal));
  }, [
    keuanganYayasanList,
    filterKatPengeluaran,
    filterDompetPengeluaran,
    searchPengeluaran,
  ]);

  const totalPemasukanYayasan = useMemo(
    () =>
      keuanganYayasanList
        .filter((t) => t.Jenis === 'Pemasukan')
        .reduce((s, t) => s + (Number(t.Nominal) || 0), 0),
    [keuanganYayasanList]
  );

  const totalPengeluaranYayasan = useMemo(
    () =>
      keuanganYayasanList
        .filter((t) => t.Jenis === 'Pengeluaran')
        .reduce((s, t) => s + (Number(t.Nominal) || 0), 0),
    [keuanganYayasanList]
  );

  const totalPengeluaranOpGaji = useMemo(
    () =>
      keuanganYayasanList
        .filter(
          (t) =>
            t.Jenis === 'Pengeluaran' &&
            (t.Kategori === 'Gaji Pengurus Yayasan' || t.Kategori === 'Operasional Sekretariat')
        )
        .reduce((s, t) => s + (Number(t.Nominal) || 0), 0),
    [keuanganYayasanList]
  );

  const totalPengeluaranLain = Math.max(0, totalPengeluaranYayasan - totalPengeluaranOpGaji);

  const saldoBukuKas = totalPemasukanYayasan - totalPengeluaranYayasan;
  const pemasukanCount = keuanganYayasanList.filter((t) => t.Jenis === 'Pemasukan').length;
  const pengeluaranCount = keuanganYayasanList.filter((t) => t.Jenis === 'Pengeluaran').length;

  // Utang Pengurus computations
  const sisaUtangYayasanKePengurus = useMemo(
    () =>
      utangPengurusList
        .filter((u) => u.Jenis === 'Utang Yayasan ke Pengurus' && u.Status !== 'Lunas')
        .reduce(
          (s, u) =>
            s + Math.max(0, (Number(u.Nominal) || 0) - (Number(u.Nominal_Terbayar) || 0)),
          0
        ),
    [utangPengurusList]
  );

  const sisaPinjamanPengurusKeYayasan = useMemo(
    () =>
      utangPengurusList
        .filter((u) => u.Jenis === 'Pinjaman Pengurus ke Yayasan' && u.Status !== 'Lunas')
        .reduce(
          (s, u) =>
            s + Math.max(0, (Number(u.Nominal) || 0) - (Number(u.Nominal_Terbayar) || 0)),
          0
        ),
    [utangPengurusList]
  );

  const totalTerbayarUtangPengurus = useMemo(
    () => utangPengurusList.reduce((s, u) => s + (Number(u.Nominal_Terbayar) || 0), 0),
    [utangPengurusList]
  );

  const filteredUtangPengurus = useMemo(() => {
    const q = searchUtang.trim().toLowerCase();
    return utangPengurusList
      .filter((u) => {
        if (filterJenisUtang !== 'ALL' && u.Jenis !== filterJenisUtang) return false;
        if (filterStatusUtang !== 'ALL' && u.Status !== filterStatusUtang) return false;
        if (
          q &&
          !u.Nama_Pengurus.toLowerCase().includes(q) &&
          !u.Jabatan.toLowerCase().includes(q) &&
          !u.Keterangan.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.Tanggal.localeCompare(a.Tanggal));
  }, [utangPengurusList, filterJenisUtang, filterStatusUtang, searchUtang]);

  // Dompet & Kalkulasi Kekayaan Yayasan computations
  const activeDompets = useMemo(
    () => dompetList.filter((d) => d.Status !== 'Non-Aktif'),
    [dompetList]
  );

  const totalTunai = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Tunai')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalRekening = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Rekening')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalSaldoLikuid = totalTunai + totalRekening;

  const totalTabungan = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Tabungan')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalPiutangDompet = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Piutang')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalPiutang = totalPiutangDompet + sisaPinjamanPengurusKeYayasan;

  const totalHutangDompet = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Hutang')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalHutang = totalHutangDompet + sisaUtangYayasanKePengurus;

  // Synced directly with Inventori Yayasan
  const totalAsetFisik = useMemo(
    () =>
      inventoriYayasanList.reduce(
        (sum, item) => sum + (Number(item.Jumlah) || 0) * (Number(item.Nilai_Satuan) || 0),
        0
      ),
    [inventoriYayasanList]
  );

  const totalKewajiban = totalHutang + kewajibanLainnya;

  // Full Net Worth (Aset Bersih) and interactive simulation value
  const asetBersihPenuh =
    totalSaldoLikuid + totalTabungan + totalPiutang + totalAsetFisik - totalKewajiban;

  const asetBersihKalkulasi =
    totalSaldoLikuid +
    totalTabungan +
    (includePiutang ? totalPiutang : 0) +
    (includeAsetFisik ? totalAsetFisik : 0) -
    (includeKewajiban ? totalKewajiban : 0);

  const filteredDompets = useMemo(() => {
    if (filterTipeDompet === 'ALL') return dompetList;
    return dompetList.filter((d) => d.Tipe === filterTipeDompet);
  }, [dompetList, filterTipeDompet]);

  // Laporan Keuangan Yayasan computations
  const availableLaporanMonths = useMemo(() => {
    const set = new Set<string>();
    keuanganYayasanList.forEach((t) => {
      if (t.Tanggal && t.Tanggal.length >= 7) set.add(t.Tanggal.slice(0, 7));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [keuanganYayasanList]);

  const laporanFilteredTx = useMemo(() => {
    if (filterBulanLaporan === 'ALL') return keuanganYayasanList;
    return keuanganYayasanList.filter((t) => t.Tanggal.startsWith(filterBulanLaporan));
  }, [keuanganYayasanList, filterBulanLaporan]);

  const laporanPendapatanTotal = useMemo(
    () =>
      laporanFilteredTx
        .filter((t) => t.Jenis === 'Pemasukan')
        .reduce((s, t) => s + (Number(t.Nominal) || 0), 0),
    [laporanFilteredTx]
  );

  const laporanPengeluaranTotal = useMemo(
    () =>
      laporanFilteredTx
        .filter((t) => t.Jenis === 'Pengeluaran')
        .reduce((s, t) => s + (Number(t.Nominal) || 0), 0),
    [laporanFilteredTx]
  );

  const laporanSurplusDefisit = laporanPendapatanTotal - laporanPengeluaranTotal;

  const laporanKategoriBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { kategori: string; pemasukan: number; pengeluaran: number; jumlah: number }
    >();
    laporanFilteredTx.forEach((tx) => {
      const curr = map.get(tx.Kategori) || {
        kategori: tx.Kategori,
        pemasukan: 0,
        pengeluaran: 0,
        jumlah: 0,
      };
      if (tx.Jenis === 'Pemasukan') {
        curr.pemasukan += Number(tx.Nominal) || 0;
      } else {
        curr.pengeluaran += Number(tx.Nominal) || 0;
      }
      curr.jumlah += 1;
      map.set(tx.Kategori, curr);
    });
    return Array.from(map.values()).sort(
      (a, b) => b.pemasukan + b.pengeluaran - (a.pemasukan + a.pengeluaran)
    );
  }, [laporanFilteredTx]);

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div className="space-y-6">
      {/* Main Sub-Menu Switcher Bar (Keuangan Yayasan vs Keuangan Dapur SPPG) */}
      <div className="glass-panel rounded-2xl p-2 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sub menu Keuangan"
          className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'yayasan'}
            onClick={() => onChangeSubTab('yayasan')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'yayasan'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Keuangan Yayasan</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'dapur'}
            onClick={() => onChangeSubTab('dapur')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'dapur'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5" />
            <span>Keuangan Dapur SPPG</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'laporan'}
            onClick={() => onChangeSubTab('laporan')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'laporan'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Laporan</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2">
          {activeSubTab === 'yayasan'
            ? 'Aset bersih, pendapatan, pengeluaran, utang pengurus & laporan keuangan yayasan'
            : activeSubTab === 'dapur'
              ? 'Rincian anggaran belanja bahan baku, operasional, relawan & sewa per dapur'
              : 'Cetak laporan bulanan resmi SPPG (PDF) dan arsip dokumen'}
        </p>
      </div>

      {/* ================= SUB-MENU 1: KEUANGAN YAYASAN ================= */}
      {activeSubTab === 'yayasan' && (
        <div className="space-y-6">
          {/* 5 Sub-Menu Navigasi Keuangan Yayasan: Aset Bersih | Pendapatan | Pengeluaran | Utang Pengurus | Laporan */}
          <div className="glass-panel rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Navigasi Keuangan Yayasan"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'beranda'}
                onClick={() => setActiveYayasanView('beranda')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'beranda'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'pendapatan'}
                onClick={() => setActiveYayasanView('pendapatan')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'pendapatan'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Pendapatan ({pemasukanCount})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'pengeluaran'}
                onClick={() => setActiveYayasanView('pengeluaran')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'pengeluaran'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                <span>Pengeluaran ({pengeluaranCount})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'utangPengurus'}
                onClick={() => setActiveYayasanView('utangPengurus')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'utangPengurus'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Utang Pengurus ({utangPengurusList.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'laporan'}
                onClick={() => setActiveYayasanView('laporan')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'laporan'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                <span>Laporan</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 px-1 tabular-nums">
              <span>Aset Bersih Yayasan:</span>
              <strong
                className={`font-mono font-bold ${
                  asetBersihPenuh >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                }`}
              >
                {formatRupiah(asetBersihPenuh)}
              </strong>
            </div>
          </div>

          {/* ---------- TAB 1: BERANDA YAYASAN ---------- */}
          {activeYayasanView === 'beranda' && (
            <div className="space-y-6">
              {/* Ringkasan Cepat: Aset Bersih, Total Saldo (Tunai & Rekening), Pendapatan, Pengeluaran */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Aset Bersih Yayasan
                    </span>
                    <Calculator className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      asetBersihPenuh >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(asetBersihPenuh)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Saldo + Tabungan + Piutang + Aset Fisik − Kewajiban
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Saldo (Tunai &amp; Rekening)
                    </span>
                    <Wallet className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {formatRupiah(totalSaldoLikuid)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    Tunai {formatRupiah(totalTunai)} · Bank {formatRupiah(totalRekening)}
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pendapatan Yayasan
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(totalPemasukanYayasan)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {pemasukanCount} transaksi pemasukan tercatat
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pengeluaran Yayasan
                    </span>
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-rose-600 mt-1.5 tabular-nums">
                    {formatRupiah(totalPengeluaranYayasan)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {pengeluaranCount} transaksi pengeluaran tercatat
                  </p>
                </div>
              </div>



              {/* 5 Tipe Dompet Cards + Daftar Dompet & Pos Keuangan Yayasan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {(
                  [
                    {
                      tipe: 'Tunai' as const,
                      label: 'Tunai',
                      total: totalTunai,
                      icon: Wallet,
                      tone: 'text-[#15803D]',
                    },
                    {
                      tipe: 'Rekening' as const,
                      label: 'Rekening',
                      total: totalRekening,
                      icon: Landmark,
                      tone: 'text-slate-900',
                    },
                    {
                      tipe: 'Tabungan' as const,
                      label: 'Tabungan',
                      total: totalTabungan,
                      icon: PiggyBank,
                      tone: 'text-emerald-700',
                    },
                    {
                      tipe: 'Piutang' as const,
                      label: 'Piutang (Dompet)',
                      total: totalPiutangDompet,
                      icon: ArrowUpRight,
                      tone: 'text-sky-700',
                    },
                    {
                      tipe: 'Hutang' as const,
                      label: 'Hutang (Dompet)',
                      total: totalHutangDompet,
                      icon: Receipt,
                      tone: 'text-rose-600',
                    },
                  ] as const
                ).map((box) => {
                  const Icon = box.icon;
                  const active = filterTipeDompet === box.tipe;
                  return (
                    <button
                      key={box.tipe}
                      type="button"
                      onClick={() => setFilterTipeDompet(active ? 'ALL' : box.tipe)}
                      className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                        active ? 'ring-2 ring-[#15803D]/30 border-[#15803D]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">{box.label}</span>
                        <Icon className={`w-4 h-4 ${box.tone}`} />
                      </div>
                      <p
                        className={`font-display text-lg font-bold mt-1.5 tabular-nums ${box.tone}`}
                      >
                        {formatRupiah(box.total)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {dompetList.filter((d) => d.Tipe === box.tipe).length} dompet
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                      Daftar Dompet &amp; Pos Aset Yayasan ({filteredDompets.length})
                    </h3>

                    <select
                      value={filterTipeDompet}
                      onChange={(e) =>
                        setFilterTipeDompet(e.target.value as 'ALL' | TipeDompetYayasan)
                      }
                      aria-label="Filter tipe dompet"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Tipe Dompet</option>
                      {TIPE_DOMPET_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <ExportMenuButton
                      filenameBase="dompet_aset_yayasan_cahaya_wirabangsa"
                      title="Daftar Dompet & Pos Aset Yayasan Cahaya Wirabangsa"
                      subtitle={`${filteredDompets.length} pos dompet`}
                      sheetName="Dompet Yayasan"
                      buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      getRows={() =>
                        filteredDompets.map((d) => ({
                          ID: d.ID,
                          Nama_Dompet: d.Nama_Dompet,
                          Tipe: d.Tipe,
                          Nomor_Akun: d.Nomor_Akun,
                          Lembaga_Pihak: d.Lembaga_Pihak,
                          Saldo_Rp: d.Saldo,
                          Status: d.Status,
                          Catatan: d.Catatan || '',
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() => setDompetModal({ open: true, editing: null })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Dompet / Pos</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Nama Dompet</th>
                        <th className="py-3 px-4">Tipe</th>
                        <th className="py-3 px-4">Bank / Pihak Terkait</th>
                        <th className="py-3 px-4">Nomor Akun / Ref</th>
                        <th className="py-3 px-4 text-right">Saldo / Nominal</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredDompets.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            Belum ada dompet yayasan terdaftar.
                          </td>
                        </tr>
                      ) : (
                        filteredDompets.map((d) => (
                          <tr key={d.ID} className="hover:bg-emerald-50/35 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{d.Nama_Dompet}</p>
                              {d.Catatan && (
                                <p className="text-[11px] text-slate-400 line-clamp-1">
                                  {d.Catatan}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-semibold whitespace-nowrap">
                              <span
                                className={
                                  d.Tipe === 'Hutang'
                                    ? 'text-rose-600'
                                    : d.Tipe === 'Piutang'
                                      ? 'text-sky-700'
                                      : d.Tipe === 'Tabungan'
                                        ? 'text-emerald-700'
                                        : 'text-[#15803D]'
                                }
                              >
                                {d.Tipe}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-700">{d.Lembaga_Pihak}</td>
                            <td className="py-3 px-4 font-mono text-slate-500 tabular-nums">
                              {d.Nomor_Akun || '-'}
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                                d.Tipe === 'Hutang' ? 'text-rose-600' : 'text-slate-900'
                              }`}
                            >
                              {formatRupiah(d.Saldo)}
                            </td>
                            <td className="py-3 px-4 font-semibold whitespace-nowrap">
                              <span
                                className={
                                  d.Status === 'Aktif' ? 'text-emerald-600' : 'text-slate-400'
                                }
                              >
                                {d.Status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingDompet(d)}
                                  title={`Lihat detail ${d.Nama_Dompet}`}
                                  aria-label={`Lihat detail ${d.Nama_Dompet}`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => setDompetModal({ open: true, editing: d })}
                                    title={`Edit ${d.Nama_Dompet}`}
                                    aria-label={`Edit ${d.Nama_Dompet}`}
                                    className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: 'Hapus Dompet Yayasan',
                                        message: `Hapus dompet "${d.Nama_Dompet}"?`,
                                        confirmLabel: 'Hapus',
                                      });
                                      if (ok) onDeleteDompet(d.ID);
                                    }}
                                    title={`Hapus ${d.Nama_Dompet}`}
                                    aria-label={`Hapus ${d.Nama_Dompet}`}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 2: PENDAPATAN YAYASAN ---------- */}
          {activeYayasanView === 'pendapatan' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pendapatan Yayasan
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(totalPemasukanYayasan)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    {pemasukanCount} transaksi pendapatan tercatat
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Hak Bagian Yayasan (20% Sewa)
                    </span>
                    <Building2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {formatRupiah(totalBagianYayasanDapur)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    Estimasi dari {dapurList.length} unit Dapur SPPG
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Piutang / Tagihan Aktif
                    </span>
                    <Wallet className="w-4 h-4 text-sky-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-sky-700 mt-1.5 tabular-nums">
                    {formatRupiah(totalPiutang)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    Dompet Piutang &amp; Pinjaman Pengurus belum lunas
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                      Daftar Pendapatan Yayasan ({filteredPendapatanTx.length})
                    </h3>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchPendapatan}
                        onChange={(e) => setSearchPendapatan(e.target.value)}
                        placeholder="Cari sumber / uraian..."
                        aria-label="Cari pendapatan yayasan"
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterKatPendapatan}
                      onChange={(e) =>
                        setFilterKatPendapatan(e.target.value as 'ALL' | KategoriKeuanganYayasan)
                      }
                      aria-label="Filter kategori pendapatan"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Kategori</option>
                      {KATEGORI_YAYASAN_OPTIONS.map((kat) => (
                        <option key={kat} value={kat}>
                          {kat}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterDompetPendapatan}
                      onChange={(e) => setFilterDompetPendapatan(e.target.value)}
                      aria-label="Filter dompet pendapatan"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Dompet</option>
                      {dompetList.map((d) => (
                        <option key={d.ID} value={d.ID}>
                          {d.Nama_Dompet}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <ExportMenuButton
                      filenameBase="pendapatan_yayasan_cahaya_wirabangsa"
                      title="Daftar Pendapatan Yayasan Cahaya Wirabangsa"
                      subtitle={`${filteredPendapatanTx.length} transaksi pendapatan`}
                      sheetName="Pendapatan Yayasan"
                      buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      getRows={() =>
                        filteredPendapatanTx.map((t) => ({
                          ID: t.ID,
                          Tanggal: t.Tanggal,
                          Kategori: t.Kategori,
                          Dompet: t.Nama_Dompet || '-',
                          Uraian: t.Uraian,
                          Sumber_Dana: t.Sumber_Tujuan,
                          Referensi: t.Referensi,
                          Nominal_Rp: t.Nominal,
                          Status: t.Status,
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setYayasanModal({
                          open: true,
                          editing: null,
                          defaultJenis: 'Pemasukan',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Catat Pendapatan</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">Kategori &amp; Dompet</th>
                        <th className="py-3 px-4">Uraian &amp; Sumber Dana</th>
                        <th className="py-3 px-4">Referensi</th>
                        <th className="py-3 px-4 text-right">Nominal</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredPendapatanTx.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                            Belum ada transaksi pendapatan yayasan yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredPendapatanTx.map((tx) => (
                          <tr key={tx.ID} className="hover:bg-emerald-50/35 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                              {tx.Tanggal}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <p className="font-semibold text-slate-700">{tx.Kategori}</p>
                              <p className="text-[11px] text-slate-400">
                                {tx.Nama_Dompet || 'Kas Umum'}
                              </p>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <p className="text-xs font-semibold text-slate-900">{tx.Uraian}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {tx.Sumber_Tujuan}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {tx.Referensi || '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs font-bold text-[#15803D] tabular-nums whitespace-nowrap">
                              + {formatRupiah(tx.Nominal)}
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold">
                              <span
                                className={
                                  tx.Status === 'Terverifikasi'
                                    ? 'text-emerald-600'
                                    : 'text-amber-600'
                                }
                              >
                                {tx.Status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingYayasanTx(tx)}
                                  title={`Lihat detail ${tx.Uraian}`}
                                  aria-label={`Lihat detail ${tx.Uraian}`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setYayasanModal({
                                        open: true,
                                        editing: tx,
                                        defaultJenis: 'Pemasukan',
                                      })
                                    }
                                    title={`Edit ${tx.Uraian}`}
                                    aria-label={`Edit ${tx.Uraian}`}
                                    className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: 'Hapus Pendapatan Yayasan',
                                        message: `Hapus transaksi pendapatan "${tx.Uraian}"?`,
                                        confirmLabel: 'Hapus',
                                      });
                                      if (ok) onDeleteKeuanganYayasan(tx.ID);
                                    }}
                                    title={`Hapus ${tx.Uraian}`}
                                    aria-label={`Hapus ${tx.Uraian}`}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Kontribusi Bagian Sewa Yayasan per Dapur SPPG */}
              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Rekapitulasi Pendapatan Yayasan dari Unit Dapur SPPG
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Perhitungan otomatis pendapatan sewa kotor, biaya operasional &amp;
                      maintenance, dan hak yayasan 20%
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Dapur SPPG</th>
                        <th className="py-3 px-4 text-right">Total Porsi</th>
                        <th className="py-3 px-4 text-right">Sewa Kotor</th>
                        <th className="py-3 px-4 text-right">Biaya Op. &amp; Maint.</th>
                        <th className="py-3 px-4 text-right">Laba Bersih Sewa</th>
                        <th className="py-3 px-4 text-right">Bagian Yayasan (20%)</th>
                        <th className="py-3 px-4 text-right">Bagian Mitra (80%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {dapurKontribusiRows.map((row) => (
                        <tr key={row.id} className="hover:bg-emerald-50/35 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{row.namaDapur}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums">{row.kode}</p>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                            {row.totalPorsi.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-800 tabular-nums">
                            {formatRupiah(row.sewaKotor)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-rose-600 tabular-nums">
                            {formatRupiah(row.biayaGabungan)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(row.labaBersih)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-[#15803D] tabular-nums">
                            {formatRupiah(row.bagianYayasan20)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                            {formatRupiah(row.poolMitra80)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 3: PENGELUARAN YAYASAN ---------- */}
          {activeYayasanView === 'pengeluaran' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pengeluaran Yayasan
                    </span>
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-rose-600 mt-1.5 tabular-nums">
                    {formatRupiah(totalPengeluaranYayasan)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    {pengeluaranCount} transaksi pengeluaran tercatat
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Gaji Pengurus &amp; Sekretariat
                    </span>
                    <Users className="w-4 h-4 text-slate-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {formatRupiah(totalPengeluaranOpGaji)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1">
                    Honorarium pengurus &amp; operasional kantor
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Legalitas, Program &amp; Lainnya
                    </span>
                    <Receipt className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-amber-700 mt-1.5 tabular-nums">
                    {formatRupiah(totalPengeluaranLain)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1">
                    Perizinan, program sosial &amp; pembelian aset
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                      Daftar Pengeluaran Yayasan ({filteredPengeluaranTx.length})
                    </h3>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchPengeluaran}
                        onChange={(e) => setSearchPengeluaran(e.target.value)}
                        placeholder="Cari tujuan / uraian..."
                        aria-label="Cari pengeluaran yayasan"
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterKatPengeluaran}
                      onChange={(e) =>
                        setFilterKatPengeluaran(
                          e.target.value as 'ALL' | KategoriKeuanganYayasan
                        )
                      }
                      aria-label="Filter kategori pengeluaran"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Kategori</option>
                      {KATEGORI_YAYASAN_OPTIONS.map((kat) => (
                        <option key={kat} value={kat}>
                          {kat}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterDompetPengeluaran}
                      onChange={(e) => setFilterDompetPengeluaran(e.target.value)}
                      aria-label="Filter dompet pengeluaran"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Dompet</option>
                      {dompetList.map((d) => (
                        <option key={d.ID} value={d.ID}>
                          {d.Nama_Dompet}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <ExportMenuButton
                      filenameBase="pengeluaran_yayasan_cahaya_wirabangsa"
                      title="Daftar Pengeluaran Yayasan Cahaya Wirabangsa"
                      subtitle={`${filteredPengeluaranTx.length} transaksi pengeluaran`}
                      sheetName="Pengeluaran Yayasan"
                      buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      getRows={() =>
                        filteredPengeluaranTx.map((t) => ({
                          ID: t.ID,
                          Tanggal: t.Tanggal,
                          Kategori: t.Kategori,
                          Dompet: t.Nama_Dompet || '-',
                          Uraian: t.Uraian,
                          Penerima_Tujuan: t.Sumber_Tujuan,
                          Referensi: t.Referensi,
                          Nominal_Rp: t.Nominal,
                          Status: t.Status,
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setYayasanModal({
                          open: true,
                          editing: null,
                          defaultJenis: 'Pengeluaran',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Catat Pengeluaran</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">Kategori &amp; Dompet</th>
                        <th className="py-3 px-4">Uraian &amp; Tujuan Dana</th>
                        <th className="py-3 px-4">Referensi</th>
                        <th className="py-3 px-4 text-right">Nominal</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredPengeluaranTx.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                            Belum ada transaksi pengeluaran yayasan yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredPengeluaranTx.map((tx) => (
                          <tr key={tx.ID} className="hover:bg-emerald-50/35 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                              {tx.Tanggal}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <p className="font-semibold text-slate-700">{tx.Kategori}</p>
                              <p className="text-[11px] text-slate-400">
                                {tx.Nama_Dompet || 'Kas Umum'}
                              </p>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <p className="text-xs font-semibold text-slate-900">{tx.Uraian}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {tx.Sumber_Tujuan}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {tx.Referensi || '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs font-bold text-rose-600 tabular-nums whitespace-nowrap">
                              - {formatRupiah(tx.Nominal)}
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold">
                              <span
                                className={
                                  tx.Status === 'Terverifikasi'
                                    ? 'text-emerald-600'
                                    : 'text-amber-600'
                                }
                              >
                                {tx.Status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingYayasanTx(tx)}
                                  title={`Lihat detail ${tx.Uraian}`}
                                  aria-label={`Lihat detail ${tx.Uraian}`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setYayasanModal({
                                        open: true,
                                        editing: tx,
                                        defaultJenis: 'Pengeluaran',
                                      })
                                    }
                                    title={`Edit ${tx.Uraian}`}
                                    aria-label={`Edit ${tx.Uraian}`}
                                    className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: 'Hapus Pengeluaran Yayasan',
                                        message: `Hapus transaksi pengeluaran "${tx.Uraian}"?`,
                                        confirmLabel: 'Hapus',
                                      });
                                      if (ok) onDeleteKeuanganYayasan(tx.ID);
                                    }}
                                    title={`Hapus ${tx.Uraian}`}
                                    aria-label={`Hapus ${tx.Uraian}`}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 4: UTANG PENGURUS ---------- */}
          {activeYayasanView === 'utangPengurus' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Sisa Utang Yayasan ke Pengurus
                    </span>
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-rose-600 mt-1.5 tabular-nums">
                    {formatRupiah(sisaUtangYayasanKePengurus)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1">
                    Dana talangan pengurus yang masih harus dibayar yayasan
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Sisa Pinjaman Pengurus ke Yayasan
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-sky-600" />
                  </div>
                  <p className="font-display text-2xl font-bold text-sky-700 mt-1.5 tabular-nums">
                    {formatRupiah(sisaPinjamanPengurusKeYayasan)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1">
                    Kasbon/pinjaman pengurus yang belum dikembalikan
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Sudah Terbayar
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(totalTerbayarUtangPengurus)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    {utangPengurusList.filter((u) => u.Status === 'Lunas').length} dari{' '}
                    {utangPengurusList.length} catatan berstatus Lunas
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                      Catatan Utang &amp; Talangan Pengurus ({filteredUtangPengurus.length})
                    </h3>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchUtang}
                        onChange={(e) => setSearchUtang(e.target.value)}
                        placeholder="Cari nama pengurus / keterangan..."
                        aria-label="Cari catatan utang pengurus"
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterJenisUtang}
                      onChange={(e) =>
                        setFilterJenisUtang(e.target.value as 'ALL' | JenisUtangPengurus)
                      }
                      aria-label="Filter jenis utang pengurus"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Jenis</option>
                      <option value="Utang Yayasan ke Pengurus">
                        Utang Yayasan ke Pengurus
                      </option>
                      <option value="Pinjaman Pengurus ke Yayasan">
                        Pinjaman Pengurus ke Yayasan
                      </option>
                    </select>

                    <select
                      value={filterStatusUtang}
                      onChange={(e) =>
                        setFilterStatusUtang(e.target.value as 'ALL' | StatusUtangPengurus)
                      }
                      aria-label="Filter status utang pengurus"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="Belum Lunas">Belum Lunas</option>
                      <option value="Dicicil">Dicicil</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <ExportMenuButton
                      filenameBase="utang_pengurus_yayasan_cahaya_wirabangsa"
                      title="Daftar Utang & Talangan Pengurus Yayasan Cahaya Wirabangsa"
                      subtitle={`${filteredUtangPengurus.length} catatan`}
                      sheetName="Utang Pengurus"
                      buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      getRows={() =>
                        filteredUtangPengurus.map((u) => ({
                          ID: u.ID,
                          Tanggal: u.Tanggal,
                          Jatuh_Tempo: u.Jatuh_Tempo,
                          Nama_Pengurus: u.Nama_Pengurus,
                          Jabatan: u.Jabatan,
                          Jenis: u.Jenis,
                          Keterangan: u.Keterangan,
                          Nominal_Rp: u.Nominal,
                          Terbayar_Rp: u.Nominal_Terbayar,
                          Sisa_Rp: Math.max(0, u.Nominal - u.Nominal_Terbayar),
                          Status: u.Status,
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() => setUtangModal({ open: true, editing: null })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Catat Utang Pengurus</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Tanggal &amp; Tempo</th>
                        <th className="py-3 px-4">Nama Pengurus</th>
                        <th className="py-3 px-4">Jenis &amp; Keterangan</th>
                        <th className="py-3 px-4 text-right">Nominal</th>
                        <th className="py-3 px-4 text-right">Terbayar / Sisa</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredUtangPengurus.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            Belum ada catatan utang pengurus yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredUtangPengurus.map((u) => {
                          const sisa = Math.max(
                            0,
                            (Number(u.Nominal) || 0) - (Number(u.Nominal_Terbayar) || 0)
                          );
                          const isUtangKePengurus = u.Jenis === 'Utang Yayasan ke Pengurus';
                          return (
                            <tr key={u.ID} className="hover:bg-emerald-50/35 transition-colors">
                              <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                                <p className="font-semibold text-slate-700">{u.Tanggal}</p>
                                <p className="text-[11px] text-slate-400">
                                  Tempo: {u.Jatuh_Tempo || '-'}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{u.Nama_Pengurus}</p>
                                <p className="text-[11px] text-slate-500">{u.Jabatan}</p>
                              </td>
                              <td className="py-3 px-4 max-w-xs">
                                <span
                                  className={`inline-block font-semibold ${
                                    isUtangKePengurus ? 'text-rose-600' : 'text-sky-700'
                                  }`}
                                >
                                  {u.Jenis}
                                </span>
                                <p className="text-slate-700 mt-0.5">{u.Keterangan}</p>
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                {formatRupiah(u.Nominal)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                <p className="text-[#15803D] font-semibold">
                                  Bayar: {formatRupiah(u.Nominal_Terbayar)}
                                </p>
                                <p
                                  className={`text-[11px] font-bold ${
                                    sisa > 0 ? 'text-rose-600' : 'text-slate-400'
                                  }`}
                                >
                                  Sisa: {formatRupiah(sisa)}
                                </p>
                              </td>
                              <td className="py-3 px-4 font-semibold whitespace-nowrap">
                                <span
                                  className={
                                    u.Status === 'Lunas'
                                      ? 'text-[#15803D]'
                                      : u.Status === 'Dicicil'
                                        ? 'text-amber-600'
                                        : 'text-rose-600'
                                  }
                                >
                                  {u.Status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setViewingUtang(u)}
                                    title={`Lihat detail ${u.Nama_Pengurus}`}
                                    aria-label={`Lihat detail ${u.Nama_Pengurus}`}
                                    className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  {canEdit && u.Status !== 'Lunas' && onSaveUtangPengurus && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await confirm({
                                          title: 'Tandai Lunas',
                                          message: `Tandai catatan utang atas nama "${u.Nama_Pengurus}" sebesar ${formatRupiah(u.Nominal)} sebagai Lunas?`,
                                          confirmLabel: 'Tandai Lunas',
                                        });
                                        if (ok) {
                                          onSaveUtangPengurus({
                                            ...u,
                                            Nominal_Terbayar: u.Nominal,
                                            Status: 'Lunas',
                                          });
                                        }
                                      }}
                                      title={`Lunasi ${u.Nama_Pengurus}`}
                                      aria-label={`Lunasi ${u.Nama_Pengurus}`}
                                      className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700 transition-colors"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => setUtangModal({ open: true, editing: u })}
                                      title={`Edit ${u.Nama_Pengurus}`}
                                      aria-label={`Edit ${u.Nama_Pengurus}`}
                                      className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {canDelete && onDeleteUtangPengurus && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await confirm({
                                          title: 'Hapus Catatan Utang Pengurus',
                                          message: `Hapus catatan utang pengurus "${u.Nama_Pengurus}"?`,
                                          confirmLabel: 'Hapus',
                                        });
                                        if (ok) onDeleteUtangPengurus(u.ID);
                                      }}
                                      title={`Hapus ${u.Nama_Pengurus}`}
                                      aria-label={`Hapus ${u.Nama_Pengurus}`}
                                      className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 5: LAPORAN KEUANGAN YAYASAN ---------- */}
          {activeYayasanView === 'laporan' && (
            <div className="space-y-6">
              {/* Filter & Export Bar */}
              <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 mr-2">
                    <FileBarChart2 className="w-4 h-4 text-[#15803D]" />
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Laporan Keuangan Yayasan
                    </h3>
                  </div>

                  <select
                    value={filterBulanLaporan}
                    onChange={(e) => setFilterBulanLaporan(e.target.value)}
                    aria-label="Filter periode laporan keuangan yayasan"
                    className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="ALL">Semua Periode</option>
                    {availableLaporanMonths.map((ym) => (
                      <option key={ym} value={ym}>
                        Periode {ym}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ExportMenuButton
                    filenameBase="laporan_keuangan_yayasan_cahaya_wirabangsa"
                    title="Laporan Keuangan Yayasan Cahaya Wirabangsa"
                    subtitle={
                      filterBulanLaporan === 'ALL'
                        ? 'Akumulasi Seluruh Periode'
                        : `Periode ${filterBulanLaporan}`
                    }
                    sheetName="Laporan Yayasan"
                    buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                    getRows={() => [
                      ...laporanKategoriBreakdown.map((item) => ({
                        Bagian: 'Arus Kas Per Kategori',
                        Uraian: item.kategori,
                        Jumlah_Transaksi: item.jumlah,
                        Pendapatan_Rp: item.pemasukan,
                        Pengeluaran_Rp: item.pengeluaran,
                        Saldo_Bersih_Rp: item.pemasukan - item.pengeluaran,
                      })),
                      {
                        Bagian: 'Posisi Keuangan',
                        Uraian: 'Saldo Likuid (Tunai + Rekening)',
                        Jumlah_Transaksi: activeDompets.filter(
                          (d) => d.Tipe === 'Tunai' || d.Tipe === 'Rekening'
                        ).length,
                        Pendapatan_Rp: totalSaldoLikuid,
                        Pengeluaran_Rp: 0,
                        Saldo_Bersih_Rp: totalSaldoLikuid,
                      },
                      {
                        Bagian: 'Posisi Keuangan',
                        Uraian: 'Tabungan + Piutang + Aset Fisik',
                        Jumlah_Transaksi: inventoriYayasanList.length,
                        Pendapatan_Rp: totalTabungan + totalPiutang + totalAsetFisik,
                        Pengeluaran_Rp: 0,
                        Saldo_Bersih_Rp: totalTabungan + totalPiutang + totalAsetFisik,
                      },
                      {
                        Bagian: 'Posisi Keuangan',
                        Uraian: 'Total Kewajiban (Hutang Dompet + Utang Pengurus + Lainnya)',
                        Jumlah_Transaksi: utangPengurusList.length,
                        Pendapatan_Rp: 0,
                        Pengeluaran_Rp: totalKewajiban,
                        Saldo_Bersih_Rp: -totalKewajiban,
                      },
                      {
                        Bagian: 'Ringkasan Akhir',
                        Uraian: 'Aset Bersih Yayasan',
                        Jumlah_Transaksi: 0,
                        Pendapatan_Rp: asetBersihPenuh,
                        Pengeluaran_Rp: 0,
                        Saldo_Bersih_Rp: asetBersihPenuh,
                      },
                    ]}
                  />

                  <button
                    type="button"
                    onClick={() => setShowYayasanPdfModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Laporan Resmi (PDF)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeSubTab('laporan')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-[#15803D] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Buka Laporan Bulanan SPPG (PDF)</span>
                  </button>
                </div>
              </div>

              {/* 4 KPI Summary Laporan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <span className="text-xs font-semibold text-slate-500">
                    Pendapatan Periode Terpilih
                  </span>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(laporanPendapatanTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {laporanFilteredTx.filter((t) => t.Jenis === 'Pemasukan').length} transaksi
                    masuk
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <span className="text-xs font-semibold text-slate-500">
                    Pengeluaran Periode Terpilih
                  </span>
                  <p className="font-display text-2xl font-bold text-rose-600 mt-1.5 tabular-nums">
                    {formatRupiah(laporanPengeluaranTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {laporanFilteredTx.filter((t) => t.Jenis === 'Pengeluaran').length} transaksi
                    keluar
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <span className="text-xs font-semibold text-slate-500">
                    Surplus / Defisit Kas
                  </span>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      laporanSurplusDefisit >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(laporanSurplusDefisit)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Selisih pendapatan &amp; pengeluaran kas
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <span className="text-xs font-semibold text-slate-500">
                    Aset Bersih Yayasan Saat Ini
                  </span>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      asetBersihPenuh >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(asetBersihPenuh)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Total kekayaan bersih setelah kewajiban
                  </p>
                </div>
              </div>

              {/* 2-Column Financial Statements: Arus Kas per Kategori & Neraca Ringkas */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="glass-panel rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-slate-200/60">
                    <h4 className="font-display font-bold text-slate-900 text-sm">
                      Rekapitulasi Pendapatan &amp; Pengeluaran Per Kategori
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Rincian arus kas yayasan berdasarkan pos kategori transaksi
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4 text-right">Pendapatan</th>
                          <th className="py-3 px-4 text-right">Pengeluaran</th>
                          <th className="py-3 px-4 text-right">Netto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {laporanKategoriBreakdown.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-400">
                              Belum ada transaksi pada periode terpilih.
                            </td>
                          </tr>
                        ) : (
                          laporanKategoriBreakdown.map((row) => {
                            const net = row.pemasukan - row.pengeluaran;
                            return (
                              <tr key={row.kategori} className="hover:bg-emerald-50/35">
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-slate-800">{row.kategori}</p>
                                  <p className="text-[11px] text-slate-400 tabular-nums">
                                    {row.jumlah} transaksi
                                  </p>
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-[#15803D] tabular-nums">
                                  {row.pemasukan > 0 ? formatRupiah(row.pemasukan) : '-'}
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-rose-600 tabular-nums">
                                  {row.pengeluaran > 0 ? formatRupiah(row.pengeluaran) : '-'}
                                </td>
                                <td
                                  className={`py-3 px-4 text-right font-mono font-bold tabular-nums ${
                                    net >= 0 ? 'text-slate-900' : 'text-rose-600'
                                  }`}
                                >
                                  {formatRupiah(net)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      <tfoot className="bg-slate-50/90 border-t border-slate-200 text-xs font-bold">
                        <tr>
                          <td className="py-3 px-4 text-slate-800">Total Periode</td>
                          <td className="py-3 px-4 text-right font-mono text-[#15803D] tabular-nums">
                            {formatRupiah(laporanPendapatanTotal)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-rose-600 tabular-nums">
                            {formatRupiah(laporanPengeluaranTotal)}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-mono tabular-nums ${
                              laporanSurplusDefisit >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                            }`}
                          >
                            {formatRupiah(laporanSurplusDefisit)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Neraca Ringkas Yayasan */}
                <div className="glass-panel rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-slate-200/60">
                    <h4 className="font-display font-bold text-slate-900 text-sm">
                      Neraca Ringkas &amp; Posisi Aset Bersih Yayasan
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ringkasan aktiva, piutang, kewajiban, dan utang pengurus terkini
                    </p>
                  </div>
                  <div className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Kas Tunai Sekretariat</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(totalTunai)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Rekening Bank Operasional</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(totalRekening)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Tabungan Cadangan Yayasan</span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatRupiah(totalTabungan)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">
                        Piutang Usaha &amp; Pinjaman Pengurus
                      </span>
                      <span className="font-mono font-semibold text-sky-700 tabular-nums">
                        {formatRupiah(totalPiutang)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">
                        Aset Fisik (Inventori Yayasan · {inventoriYayasanList.length} item)
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(totalAsetFisik)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-rose-600 font-medium">
                        (−) Hutang Dompet / Vendor
                      </span>
                      <span className="font-mono font-semibold text-rose-600 tabular-nums">
                        - {formatRupiah(totalHutangDompet)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-rose-600 font-medium">
                        (−) Sisa Utang Yayasan ke Pengurus
                      </span>
                      <span className="font-mono font-semibold text-rose-600 tabular-nums">
                        - {formatRupiah(sisaUtangYayasanKePengurus)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-rose-600 font-medium">(−) Kewajiban Lainnya</span>
                      <span className="font-mono font-semibold text-rose-600 tabular-nums">
                        - {formatRupiah(kewajibanLainnya)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 px-3 py-2.5 rounded-xl bg-[#ECFDF5] border border-emerald-200/80">
                      <span className="font-bold text-[#15803D]">Total Aset Bersih Yayasan</span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          asetBersihPenuh >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                        }`}
                      >
                        {formatRupiah(asetBersihPenuh)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modals for Keuangan Yayasan */}
          <KeuanganYayasanModal
            isOpen={yayasanModal.open}
            item={yayasanModal.editing}
            defaultJenis={yayasanModal.defaultJenis}
            dapurList={dapurList}
            dompetList={dompetList}
            onClose={() => setYayasanModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveKeuanganYayasan(payload);
              setYayasanModal({ open: false, editing: null });
            }}
          />

          <YayasanFinancialPdfModal
            isOpen={showYayasanPdfModal}
            filterBulan={filterBulanLaporan}
            laporanFilteredTx={laporanFilteredTx}
            laporanPendapatanTotal={laporanPendapatanTotal}
            laporanPengeluaranTotal={laporanPengeluaranTotal}
            laporanSurplusDefisit={laporanSurplusDefisit}
            laporanKategoriBreakdown={laporanKategoriBreakdown}
            totalSaldoLikuid={totalSaldoLikuid}
            totalTabungan={totalTabungan}
            totalPiutang={totalPiutang}
            totalAsetFisik={totalAsetFisik}
            inventoriCount={inventoriYayasanList.length}
            totalHutangDompet={totalHutangDompet}
            sisaUtangYayasanKePengurus={sisaUtangYayasanKePengurus}
            kewajibanLainnya={kewajibanLainnya}
            totalKewajiban={totalKewajiban}
            asetBersihPenuh={asetBersihPenuh}
            onClose={() => setShowYayasanPdfModal(false)}
          />

          <UtangPengurusModal
            isOpen={utangModal.open}
            item={utangModal.editing}
            onClose={() => setUtangModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveUtangPengurus?.(payload);
              setUtangModal({ open: false, editing: null });
            }}
          />

          <DompetYayasanModal
            isOpen={dompetModal.open}
            item={dompetModal.editing}
            onClose={() => setDompetModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveDompet(payload);
              setDompetModal({ open: false, editing: null });
            }}
          />

          <DataDetailModal
            isOpen={Boolean(viewingYayasanTx)}
            title={viewingYayasanTx?.Uraian || 'Detail Transaksi Yayasan'}
            subtitle={
              viewingYayasanTx
                ? `${viewingYayasanTx.Kategori} · ${viewingYayasanTx.Tanggal}`
                : undefined
            }
            badge={
              viewingYayasanTx
                ? {
                    label: `${viewingYayasanTx.Jenis} · ${viewingYayasanTx.Status}`,
                    className:
                      viewingYayasanTx.Jenis === 'Pemasukan'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200',
                  }
                : undefined
            }
            onClose={() => setViewingYayasanTx(null)}
            onEdit={
              canEdit && viewingYayasanTx
                ? () => {
                    const target = viewingYayasanTx;
                    setViewingYayasanTx(null);
                    setYayasanModal({
                      open: true,
                      editing: target,
                      defaultJenis: target.Jenis,
                    });
                  }
                : undefined
            }
            fields={
              viewingYayasanTx
                ? [
                    { label: 'ID Transaksi', value: viewingYayasanTx.ID, mono: true },
                    { label: 'Tanggal', value: viewingYayasanTx.Tanggal, mono: true },
                    {
                      label: 'Nominal',
                      value: formatRupiah(viewingYayasanTx.Nominal),
                      highlight: viewingYayasanTx.Jenis === 'Pemasukan' ? 'green' : 'rose',
                      mono: true,
                    },
                    { label: 'Kategori', value: viewingYayasanTx.Kategori },
                    {
                      label: 'Dompet / Rekening',
                      value: viewingYayasanTx.Nama_Dompet || 'Kas Tunai Utama',
                    },
                    { label: 'Sumber / Tujuan', value: viewingYayasanTx.Sumber_Tujuan },
                    { label: 'No. Referensi', value: viewingYayasanTx.Referensi, mono: true },
                    { label: 'Status', value: viewingYayasanTx.Status },
                    { label: 'Uraian Transaksi', value: viewingYayasanTx.Uraian, fullWidth: true },
                  ]
                : []
            }
          />

          <DataDetailModal
            isOpen={Boolean(viewingDompet)}
            title={viewingDompet?.Nama_Dompet || 'Detail Dompet Yayasan'}
            subtitle={
              viewingDompet ? `${viewingDompet.Tipe} · ${viewingDompet.Lembaga_Pihak || '-'}` : undefined
            }
            badge={
              viewingDompet
                ? {
                    label: viewingDompet.Status,
                    className:
                      viewingDompet.Status === 'Aktif'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200',
                  }
                : undefined
            }
            onClose={() => setViewingDompet(null)}
            onEdit={
              canEdit && viewingDompet
                ? () => {
                    const target = viewingDompet;
                    setViewingDompet(null);
                    setDompetModal({ open: true, editing: target });
                  }
                : undefined
            }
            fields={
              viewingDompet
                ? [
                    { label: 'ID Dompet', value: viewingDompet.ID, mono: true },
                    { label: 'Tipe Dompet', value: viewingDompet.Tipe },
                    {
                      label: 'Saldo / Nominal',
                      value: formatRupiah(viewingDompet.Saldo),
                      highlight: viewingDompet.Tipe === 'Hutang' ? 'rose' : 'green',
                      mono: true,
                    },
                    { label: 'Bank / Pihak Terkait', value: viewingDompet.Lembaga_Pihak },
                    { label: 'Nomor Akun / Rekening', value: viewingDompet.Nomor_Akun, mono: true },
                    { label: 'Status', value: viewingDompet.Status },
                    { label: 'Catatan', value: viewingDompet.Catatan || '-', fullWidth: true },
                  ]
                : []
            }
          />

          <DataDetailModal
            isOpen={Boolean(viewingUtang)}
            title={viewingUtang?.Nama_Pengurus || 'Detail Utang Pengurus'}
            subtitle={
              viewingUtang ? `${viewingUtang.Jabatan} · ${viewingUtang.Jenis}` : undefined
            }
            badge={
              viewingUtang
                ? {
                    label: viewingUtang.Status,
                    className:
                      viewingUtang.Status === 'Lunas'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : viewingUtang.Status === 'Dicicil'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200',
                  }
                : undefined
            }
            onClose={() => setViewingUtang(null)}
            onEdit={
              canEdit && viewingUtang
                ? () => {
                    const target = viewingUtang;
                    setViewingUtang(null);
                    setUtangModal({ open: true, editing: target });
                  }
                : undefined
            }
            fields={
              viewingUtang
                ? [
                    { label: 'ID Catatan', value: viewingUtang.ID, mono: true },
                    { label: 'Tanggal Pencatatan', value: viewingUtang.Tanggal, mono: true },
                    { label: 'Jatuh Tempo', value: viewingUtang.Jatuh_Tempo || '-', mono: true },
                    { label: 'Nama Pengurus', value: viewingUtang.Nama_Pengurus },
                    { label: 'Jabatan', value: viewingUtang.Jabatan },
                    { label: 'Jenis', value: viewingUtang.Jenis },
                    {
                      label: 'Nominal Pinjaman / Talangan',
                      value: formatRupiah(viewingUtang.Nominal),
                      mono: true,
                    },
                    {
                      label: 'Sudah Terbayar',
                      value: formatRupiah(viewingUtang.Nominal_Terbayar),
                      highlight: 'green',
                      mono: true,
                    },
                    {
                      label: 'Sisa Kewajiban',
                      value: formatRupiah(
                        Math.max(
                          0,
                          (Number(viewingUtang.Nominal) || 0) -
                            (Number(viewingUtang.Nominal_Terbayar) || 0)
                        )
                      ),
                      highlight: 'rose',
                      mono: true,
                    },
                    { label: 'Status', value: viewingUtang.Status },
                    { label: 'Keterangan', value: viewingUtang.Keterangan, fullWidth: true },
                    { label: 'Catatan', value: viewingUtang.Catatan || '-', fullWidth: true },
                  ]
                : []
            }
          />
        </div>
      )}

      {/* ================= SUB-MENU 2: KEUANGAN DAPUR SPPG ================= */}
      {activeSubTab === 'dapur' && (
        <div className="space-y-6">
          {/* 3 Category Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Bahan Baku</span>
              <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                {formatRupiah(bahanBaku.nominal)}
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1 font-mono tabular-nums">
                Realisasi: {formatRupiah(bahanBaku.realisasi)}
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Operasional</span>
              <p className="font-display text-2xl font-bold text-amber-700 mt-1.5 tabular-nums">
                {formatRupiah(operasional.nominal)}
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                Termasuk gaji relawan ({formatRupiah(totalGajiRelawan)}) · tanpa Kepala SPPG, Gizi
                &amp; Akuntan
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Sewa Bangunan</span>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                {formatRupiah(sewaBangunan.nominal)}
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1 font-mono tabular-nums">
                Realisasi: {formatRupiah(sewaBangunan.realisasi)}
              </p>
            </div>
          </div>

          {/* Table Container */}
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                  Rincian Keuangan &amp; Anggaran Dapur SPPG
                </h3>

                <select
                  value={filterDapur}
                  onChange={(e) => setFilterDapur(e.target.value)}
                  aria-label="Filter dapur"
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                >
                  <option value="ALL">Semua Dapur</option>
                  {dapurList.map((d) => (
                    <option key={d.ID} value={d.Nama_Dapur}>
                      {d.Nama_Dapur}
                    </option>
                  ))}
                </select>

                <select
                  value={filterKategori}
                  onChange={(e) =>
                    setFilterKategori(e.target.value as 'ALL' | KategoriAnggaran)
                  }
                  aria-label="Filter kategori"
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="Bahan Baku">Bahan Baku</option>
                  <option value="Operasional">Operasional</option>
                  <option value="Sewa Bangunan">Sewa Bangunan</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <ExportMenuButton
                  filenameBase="keuangan_dapur_sppg_cahaya_wirabangsa"
                  title="Data Keuangan & Anggaran Dapur SPPG"
                  subtitle={`${filteredDapurAnggaran.length} pos anggaran`}
                  sheetName="Keuangan Dapur SPPG"
                  buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                  getRows={() =>
                    filteredDapurAnggaran.map((a) => ({
                      ID: a.ID,
                      Periode:
                        a.Periode_Mulai && a.Periode_Akhir
                          ? a.Periode_Mulai === a.Periode_Akhir
                            ? a.Periode_Mulai
                            : `${a.Periode_Mulai} s/d ${a.Periode_Akhir}`
                          : a.Periode,
                      Dapur_SPPG: a.Dapur_SPPG,
                      Kategori: a.Kategori_Anggaran,
                      Uraian: a.Uraian,
                      Nominal_Anggaran: a.Nominal_Anggaran,
                      Realisasi: a.Realisasi,
                      Status_SPJ: a.Status_SPJ,
                    }))
                  }
                />

                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Anggaran</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Periode</th>
                    <th className="py-3 px-4">Dapur SPPG</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Uraian</th>
                    <th className="py-3 px-4 text-right">Anggaran</th>
                    <th className="py-3 px-4 text-right">Realisasi</th>
                    <th className="py-3 px-4">Status SPJ</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDapurAnggaran.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-8 text-center text-xs text-slate-400"
                      >
                        Belum ada data keuangan dapur SPPG.
                      </td>
                    </tr>
                  ) : (
                    filteredDapurAnggaran.map((a) => {
                      const pct =
                        a.Nominal_Anggaran > 0
                          ? Math.round((a.Realisasi / a.Nominal_Anggaran) * 100)
                          : 0;
                      return (
                        <tr key={a.ID} className="hover:bg-emerald-50/40 transition-colors">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                            {a.Periode_Mulai && a.Periode_Akhir ? (
                              a.Periode_Mulai === a.Periode_Akhir ? (
                                <span>{a.Periode_Mulai}</span>
                              ) : (
                                <div>
                                  <span>{a.Periode_Mulai}</span>
                                  <span className="block text-[10.5px] text-[#15803D] font-medium">
                                    s/d {a.Periode_Akhir}
                                  </span>
                                </div>
                              )
                            ) : (
                              a.Periode
                            )}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 text-xs">
                            {a.Dapur_SPPG}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold text-[#15803D]">
                            {a.Kategori_Anggaran}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{a.Uraian}</td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(a.Nominal_Anggaran)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            <span className="font-semibold text-emerald-600">
                              {formatRupiah(a.Realisasi)}
                            </span>
                            <span className="block text-[11px] text-slate-400">{pct}%</span>
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold">
                            <span
                              className={
                                a.Status_SPJ === 'Terverifikasi' || a.Status_SPJ === 'Disetujui'
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }
                            >
                              {a.Status_SPJ}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingAnggaran(a)}
                                title={`Lihat detail ${a.Uraian}`}
                                aria-label={`Lihat detail ${a.Uraian}`}
                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => onOpenEdit(a)}
                                  title={`Edit ${a.Uraian}`}
                                  aria-label={`Edit ${a.Uraian}`}
                                  className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: 'Hapus Anggaran Dapur',
                                      message: `Hapus anggaran ${a.Uraian}?`,
                                      confirmLabel: 'Hapus',
                                    });
                                    if (ok) {
                                      onDeleteAnggaran(a.ID);
                                    }
                                  }}
                                  title={`Hapus ${a.Uraian}`}
                                  aria-label={`Hapus ${a.Uraian}`}
                                  className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <AnggaranModal
            isOpen={modalOpen}
            item={editingItem}
            dapurList={dapurList}
            onClose={onCloseModal}
            onSave={onSaveAnggaran}
          />

          <DataDetailModal
            isOpen={Boolean(viewingAnggaran)}
            title={viewingAnggaran?.Uraian || 'Detail Anggaran Dapur SPPG'}
            subtitle={
              viewingAnggaran
                ? `${viewingAnggaran.Dapur_SPPG} · ${viewingAnggaran.Kategori_Anggaran}`
                : undefined
            }
            badge={
              viewingAnggaran
                ? {
                    label: viewingAnggaran.Status_SPJ,
                    className:
                      viewingAnggaran.Status_SPJ === 'Disetujui'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : viewingAnggaran.Status_SPJ === 'Verifikasi'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200',
                  }
                : undefined
            }
            onClose={() => setViewingAnggaran(null)}
            onEdit={
              canEdit && viewingAnggaran
                ? () => {
                    const target = viewingAnggaran;
                    setViewingAnggaran(null);
                    onOpenEdit(target);
                  }
                : undefined
            }
            fields={
              viewingAnggaran
                ? (() => {
                    const pct =
                      viewingAnggaran.Nominal_Anggaran > 0
                        ? Math.round(
                            (viewingAnggaran.Realisasi / viewingAnggaran.Nominal_Anggaran) * 100
                          )
                        : 0;
                    const periodeText =
                      viewingAnggaran.Periode_Mulai && viewingAnggaran.Periode_Akhir
                        ? viewingAnggaran.Periode_Mulai === viewingAnggaran.Periode_Akhir
                          ? viewingAnggaran.Periode_Mulai
                          : `${viewingAnggaran.Periode_Mulai} s/d ${viewingAnggaran.Periode_Akhir}`
                        : viewingAnggaran.Periode;
                    return [
                      { label: 'ID Anggaran', value: viewingAnggaran.ID, mono: true },
                      { label: 'Periode', value: periodeText, mono: true },
                      { label: 'Dapur SPPG', value: viewingAnggaran.Dapur_SPPG, highlight: 'green' },
                      { label: 'Kategori Anggaran', value: viewingAnggaran.Kategori_Anggaran },
                      {
                        label: 'Nominal Anggaran',
                        value: formatRupiah(viewingAnggaran.Nominal_Anggaran),
                        mono: true,
                      },
                      {
                        label: 'Realisasi',
                        value: `${formatRupiah(viewingAnggaran.Realisasi)} (${pct}%)`,
                        highlight: 'amber',
                        mono: true,
                      },
                      { label: 'Uraian', value: viewingAnggaran.Uraian, fullWidth: true },
                      { label: 'Status SPJ', value: viewingAnggaran.Status_SPJ, fullWidth: true },
                    ];
                  })()
                : []
            }
          />
        </div>
      )}

      {/* ================= SUB-MENU 3: LAPORAN BULANAN & ARSIP PDF ================= */}
      {activeSubTab === 'laporan' && (
        <LaporanPdfView
          laporanList={laporanList}
          dapurList={dapurList}
          penerimaList={penerimaList}
          sekolahList={sekolahList}
          relawanList={relawanList}
          anggaranList={anggaranList}
          investorList={investorList}
          porsiHarianList={porsiHarianList}
          maintenanceList={maintenanceList}
          periodeSewaList={periodeSewaList}
          onUploadPdf={onUploadPdf}
          onDeletePdf={onDeletePdf}
          onNotify={onNotify}
          canDelete={canDelete}
        />
      )}
    </div>
  );
}

interface KeuanganYayasanModalProps {
  isOpen: boolean;
  item: TransaksiKeuanganYayasan | null;
  defaultJenis?: JenisTransaksiYayasan;
  dapurList: DapurComputed[];
  dompetList: DompetYayasan[];
  onClose: () => void;
  onSave: (record: Omit<TransaksiKeuanganYayasan, 'ID'> & { ID?: string }) => void;
}

function KeuanganYayasanModal({
  isOpen,
  item,
  defaultJenis = 'Pemasukan',
  dapurList,
  dompetList,
  onClose,
  onSave,
}: KeuanganYayasanModalProps) {
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [jenis, setJenis] = useState<JenisTransaksiYayasan>('Pemasukan');
  const [kategori, setKategori] = useState<KategoriKeuanganYayasan>('Bagi Hasil Sewa Dapur');
  const [dompetId, setDompetId] = useState('');
  const [uraian, setUraian] = useState('');
  const [nominal, setNominal] = useState('0');
  const [sumberTujuan, setSumberTujuan] = useState('');
  const [referensi, setReferensi] = useState('');
  const [status, setStatus] = useState<'Tercatat' | 'Terverifikasi'>('Terverifikasi');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setTanggal(item.Tanggal);
      setJenis(item.Jenis);
      setKategori(item.Kategori);
      setDompetId(item.Dompet_ID || dompetList[0]?.ID || '');
      setUraian(item.Uraian);
      setNominal(String(item.Nominal));
      setSumberTujuan(item.Sumber_Tujuan);
      setReferensi(item.Referensi);
      setStatus(item.Status);
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setTanggal(today);
      setJenis(defaultJenis);
      setKategori(
        defaultJenis === 'Pengeluaran' ? 'Operasional Sekretariat' : 'Bagi Hasil Sewa Dapur'
      );
      setDompetId(dompetList[0]?.ID || '');
      setUraian('');
      setNominal('0');
      setSumberTujuan(
        defaultJenis === 'Pengeluaran'
          ? 'Sekretariat Yayasan'
          : dapurList[0]?.Nama_Dapur || 'Sekretariat Yayasan'
      );
      setReferensi('');
      setStatus('Terverifikasi');
    }
  }, [isOpen, item, defaultJenis, dapurList, dompetList]);

  if (!isOpen) return null;

  const selectedDompet = dompetList.find((d) => d.ID === dompetId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: item?.ID,
      Tanggal: tanggal,
      Tanggal_Akhir: undefined,
      Jenis: jenis,
      Kategori: kategori,
      Uraian: uraian.trim(),
      Nominal: Number(nominal) || 0,
      Sumber_Tujuan: sumberTujuan.trim() || 'Sekretariat Yayasan',
      Referensi: referensi.trim(),
      Dompet_ID: selectedDompet?.ID || undefined,
      Nama_Dompet: selectedDompet?.Nama_Dompet || undefined,
      Status: status,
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Transaksi Buku Kas Yayasan' : 'Catat Transaksi Buku Kas Yayasan'}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal *</label>
            <DateRangeCalendarPicker
              mode="single"
              from={tanggal}
              to={tanggal}
              onChange={(selectedDate) => {
                setTanggal(selectedDate);
              }}
              ariaLabel="Pilih tanggal transaksi"
              buttonClassName={`${inputCls} inline-flex items-center justify-between gap-2 text-left cursor-pointer`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Transaksi *
            </label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisTransaksiYayasan)}
              className={inputCls}
            >
              <option value="Pemasukan">Pemasukan</option>
              <option value="Pengeluaran">Pengeluaran</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori *</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value as KategoriKeuanganYayasan)}
              className={inputCls}
            >
              {KATEGORI_YAYASAN_OPTIONS.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dompet Terkait
            </label>
            <select
              value={dompetId}
              onChange={(e) => setDompetId(e.target.value)}
              className={inputCls}
            >
              <option value="">-- Pilih Dompet --</option>
              {dompetList.map((d) => (
                <option key={d.ID} value={d.ID}>
                  {d.Nama_Dompet} ({d.Tipe})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nominal (Rp) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Tercatat' | 'Terverifikasi')}
              className={inputCls}
            >
              <option value="Terverifikasi">Terverifikasi</option>
              <option value="Tercatat">Tercatat</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Uraian Transaksi *
            </label>
            <input
              type="text"
              required
              value={uraian}
              onChange={(e) => setUraian(e.target.value)}
              placeholder="Contoh: Penerimaan bagi hasil sewa atau biaya operasional sekretariat..."
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sumber / Tujuan Dana *
            </label>
            <input
              type="text"
              required
              value={sumberTujuan}
              onChange={(e) => setSumberTujuan(e.target.value)}
              placeholder="Dapur / Vendor / Sekretariat"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              No. Referensi / Bukti
            </label>
            <input
              type="text"
              value={referensi}
              onChange={(e) => setReferensi(e.target.value)}
              placeholder="TRF-YYS-..."
              className={`${inputCls} tabular-nums`}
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
              Simpan Transaksi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DompetYayasanModalProps {
  isOpen: boolean;
  item: DompetYayasan | null;
  onClose: () => void;
  onSave: (record: Omit<DompetYayasan, 'ID'> & { ID?: string }) => void;
}

function DompetYayasanModal({ isOpen, item, onClose, onSave }: DompetYayasanModalProps) {
  const [namaDompet, setNamaDompet] = useState('');
  const [tipe, setTipe] = useState<TipeDompetYayasan>('Rekening');
  const [nomorAkun, setNomorAkun] = useState('');
  const [lembagaPihak, setLembagaPihak] = useState('');
  const [saldo, setSaldo] = useState('0');
  const [status, setStatus] = useState<AktifStatus>('Aktif');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setNamaDompet(item.Nama_Dompet);
      setTipe(item.Tipe);
      setNomorAkun(item.Nomor_Akun);
      setLembagaPihak(item.Lembaga_Pihak);
      setSaldo(String(item.Saldo));
      setStatus(item.Status);
      setCatatan(item.Catatan || '');
    } else {
      setNamaDompet('');
      setTipe('Rekening');
      setNomorAkun('');
      setLembagaPihak('');
      setSaldo('0');
      setStatus('Aktif');
      setCatatan('');
    }
  }, [isOpen, item]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: item?.ID,
      Nama_Dompet: namaDompet.trim(),
      Tipe: tipe,
      Nomor_Akun: nomorAkun.trim(),
      Lembaga_Pihak: lembagaPihak.trim(),
      Saldo: Number(saldo) || 0,
      Status: status,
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
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Dompet Yayasan' : 'Tambah Dompet / Pos Keuangan Yayasan'}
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
              Nama Dompet / Akun *
            </label>
            <input
              required
              value={namaDompet}
              onChange={(e) => setNamaDompet(e.target.value)}
              placeholder="Contoh: Rekening BRI Yayasan / Kas Tunai"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tipe Dompet *
            </label>
            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value as TipeDompetYayasan)}
              className={inputCls}
            >
              {TIPE_DOMPET_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bank / Lembaga / Pihak Terkait *
            </label>
            <input
              required
              value={lembagaPihak}
              onChange={(e) => setLembagaPihak(e.target.value)}
              placeholder="Bank BRI / Bendahara / Vendor"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Rekening / Referensi
            </label>
            <input
              value={nomorAkun}
              onChange={(e) => setNomorAkun(e.target.value)}
              placeholder="0139-01-004821-30-9"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Saldo / Nominal (Rp) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={saldo}
              onChange={(e) => setSaldo(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AktifStatus)}
              className={inputCls}
            >
              <option value="Aktif">Aktif</option>
              <option value="Non-Aktif">Non-Aktif</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Keterangan jatuh tempo / kegunaan dompet..."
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
              Simpan Dompet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface UtangPengurusModalProps {
  isOpen: boolean;
  item: UtangPengurus | null;
  onClose: () => void;
  onSave: (record: Omit<UtangPengurus, 'ID'> & { ID?: string }) => void;
}

function UtangPengurusModal({ isOpen, item, onClose, onSave }: UtangPengurusModalProps) {
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [jatuhTempo, setJatuhTempo] = useState(() => new Date().toISOString().slice(0, 10));
  const [namaPengurus, setNamaPengurus] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [jenis, setJenis] = useState<JenisUtangPengurus>('Utang Yayasan ke Pengurus');
  const [keterangan, setKeterangan] = useState('');
  const [nominal, setNominal] = useState('0');
  const [nominalTerbayar, setNominalTerbayar] = useState('0');
  const [status, setStatus] = useState<StatusUtangPengurus>('Belum Lunas');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setTanggal(item.Tanggal);
      setJatuhTempo(item.Jatuh_Tempo || item.Tanggal);
      setNamaPengurus(item.Nama_Pengurus);
      setJabatan(item.Jabatan);
      setJenis(item.Jenis);
      setKeterangan(item.Keterangan);
      setNominal(String(item.Nominal));
      setNominalTerbayar(String(item.Nominal_Terbayar));
      setStatus(item.Status);
      setCatatan(item.Catatan || '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const nextMonth = new Date();
      nextMonth.setDate(nextMonth.getDate() + 30);
      setTanggal(today);
      setJatuhTempo(nextMonth.toISOString().slice(0, 10));
      setNamaPengurus('');
      setJabatan('Pengurus Yayasan');
      setJenis('Utang Yayasan ke Pengurus');
      setKeterangan('');
      setNominal('0');
      setNominalTerbayar('0');
      setStatus('Belum Lunas');
      setCatatan('');
    }
  }, [isOpen, item]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = Math.max(0, Number(nominal) || 0);
    const terbayar = Math.min(nom, Math.max(0, Number(nominalTerbayar) || 0));
    const computedStatus: StatusUtangPengurus =
      terbayar >= nom && nom > 0
        ? 'Lunas'
        : terbayar > 0 && status === 'Belum Lunas'
          ? 'Dicicil'
          : status;

    onSave({
      ID: item?.ID,
      Tanggal: tanggal,
      Jatuh_Tempo: jatuhTempo,
      Nama_Pengurus: namaPengurus.trim(),
      Jabatan: jabatan.trim() || 'Pengurus Yayasan',
      Jenis: jenis,
      Keterangan: keterangan.trim(),
      Nominal: nom,
      Nominal_Terbayar: computedStatus === 'Lunas' ? nom : terbayar,
      Status: computedStatus,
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Catatan Utang Pengurus' : 'Catat Utang / Talangan Pengurus'}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal *</label>
            <DateRangeCalendarPicker
              mode="single"
              from={tanggal}
              to={tanggal}
              onChange={(d) => setTanggal(d)}
              ariaLabel="Pilih tanggal pencatatan utang pengurus"
              buttonClassName={`${inputCls} inline-flex items-center justify-between gap-2 text-left cursor-pointer`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jatuh Tempo *
            </label>
            <DateRangeCalendarPicker
              mode="single"
              from={jatuhTempo}
              to={jatuhTempo}
              onChange={(d) => setJatuhTempo(d)}
              ariaLabel="Pilih tanggal jatuh tempo utang pengurus"
              buttonClassName={`${inputCls} inline-flex items-center justify-between gap-2 text-left cursor-pointer`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Pengurus *
            </label>
            <input
              required
              value={namaPengurus}
              onChange={(e) => setNamaPengurus(e.target.value)}
              placeholder="Nama lengkap pengurus"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan *</label>
            <input
              required
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              placeholder="Ketua / Bendahara / Sekretaris"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis *</label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisUtangPengurus)}
              className={inputCls}
            >
              <option value="Utang Yayasan ke Pengurus">
                Utang Yayasan ke Pengurus (Dana Talangan Pengurus)
              </option>
              <option value="Pinjaman Pengurus ke Yayasan">
                Pinjaman Pengurus ke Yayasan (Kasbon Pengurus)
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nominal (Rp) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sudah Terbayar (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={nominalTerbayar}
              onChange={(e) => setNominalTerbayar(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusUtangPengurus)}
              className={inputCls}
            >
              <option value="Belum Lunas">Belum Lunas</option>
              <option value="Dicicil">Dicicil</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Metode transfer / termin"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan / Keperluan *
            </label>
            <input
              required
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Dana talangan pengadaan perlengkapan dapur SPPG..."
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
              Simpan Catatan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AnggaranModalProps {
  isOpen: boolean;
  item: AnggaranDapur | null;
  dapurList: DapurComputed[];
  onClose: () => void;
  onSave: (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => void;
}

function getMonthRangeFromPeriode(ym: string): { from: string; to: string } {
  const match = /^(\d{4})-(\d{2})/.exec((ym || '').trim());
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    if (y >= 1900 && m >= 1 && m <= 12) {
      const last = new Date(y, m, 0).getDate();
      const mm = String(m).padStart(2, '0');
      return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
    }
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

function AnggaranModal({ isOpen, item, dapurList, onClose, onSave }: AnggaranModalProps) {
  const [periodeMulai, setPeriodeMulai] = useState(() => getMonthRangeFromPeriode('').from);
  const [periodeAkhir, setPeriodeAkhir] = useState(() => getMonthRangeFromPeriode('').to);
  const [dapur, setDapur] = useState('');
  const [kategori, setKategori] = useState<KategoriAnggaran>('Bahan Baku');
  const [uraian, setUraian] = useState('');
  const [nominal, setNominal] = useState('0');
  const [realisasi, setRealisasi] = useState('0');
  const [statusSpj, setStatusSpj] = useState('Terverifikasi');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      if (item.Periode_Mulai && item.Periode_Akhir) {
        setPeriodeMulai(item.Periode_Mulai);
        setPeriodeAkhir(item.Periode_Akhir);
      } else {
        const bounds = getMonthRangeFromPeriode(item.Periode);
        setPeriodeMulai(bounds.from);
        setPeriodeAkhir(bounds.to);
      }
      setDapur(item.Dapur_SPPG);
      setKategori(item.Kategori_Anggaran);
      setUraian(item.Uraian);
      setNominal(String(item.Nominal_Anggaran));
      setRealisasi(String(item.Realisasi));
      setStatusSpj(item.Status_SPJ);
    } else {
      const bounds = getMonthRangeFromPeriode('');
      setPeriodeMulai(bounds.from);
      setPeriodeAkhir(bounds.to);
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setKategori('Bahan Baku');
      setUraian('');
      setNominal('0');
      setRealisasi('0');
      setStatusSpj('Terverifikasi');
    }
  }, [isOpen, item, dapurList]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: item?.ID,
      Periode: periodeMulai.slice(0, 7),
      Periode_Mulai: periodeMulai,
      Periode_Akhir: periodeAkhir || periodeMulai,
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Kategori_Anggaran: kategori,
      Uraian: uraian.trim() || `Anggaran ${kategori}`,
      Nominal_Anggaran: Number(nominal) || 0,
      Realisasi: Number(realisasi) || 0,
      Status_SPJ: statusSpj.trim(),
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Keuangan Dapur SPPG' : 'Tambah Anggaran Dapur SPPG'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Periode (Dari – Sampai) *
            </label>
            <DateRangeCalendarPicker
              from={periodeMulai}
              to={periodeAkhir}
              onChange={(from, to) => {
                setPeriodeMulai(from);
                setPeriodeAkhir(to);
              }}
              ariaLabel="Pilih periode anggaran dari tanggal ke tanggal"
              buttonClassName={`${inputCls} inline-flex items-center justify-between gap-2 text-left cursor-pointer`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dapur SPPG *</label>
            <select
              value={dapur}
              onChange={(e) => setDapur(e.target.value)}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kategori Anggaran *
            </label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value as KategoriAnggaran)}
              className={inputCls}
            >
              <option value="Bahan Baku">Bahan Baku</option>
              <option value="Operasional">Operasional</option>
              <option value="Sewa Bangunan">Sewa Bangunan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nominal Anggaran (Rp) *
            </label>
            <input
              type="number"
              required
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Realisasi (Rp) *
            </label>
            <input
              type="number"
              required
              value={realisasi}
              onChange={(e) => setRealisasi(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status SPJ *
            </label>
            <select
              value={statusSpj}
              onChange={(e) => setStatusSpj(e.target.value)}
              className={inputCls}
            >
              <option value="Terverifikasi">Terverifikasi</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Proses SPJ">Proses SPJ</option>
            </select>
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
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
interface YayasanFinancialPdfModalProps {
  isOpen: boolean;
  filterBulan: string;
  laporanFilteredTx: TransaksiKeuanganYayasan[];
  laporanPendapatanTotal: number;
  laporanPengeluaranTotal: number;
  laporanSurplusDefisit: number;
  laporanKategoriBreakdown: {
    kategori: string;
    pemasukan: number;
    pengeluaran: number;
    jumlah: number;
  }[];
  totalSaldoLikuid: number;
  totalTabungan: number;
  totalPiutang: number;
  totalAsetFisik: number;
  inventoriCount: number;
  totalHutangDompet: number;
  sisaUtangYayasanKePengurus: number;
  kewajibanLainnya: number;
  totalKewajiban: number;
  asetBersihPenuh: number;
  onClose: () => void;
}

function YayasanFinancialPdfModal({
  isOpen,
  filterBulan,
  laporanFilteredTx,
  laporanPendapatanTotal,
  laporanPengeluaranTotal,
  laporanSurplusDefisit,
  laporanKategoriBreakdown,
  totalSaldoLikuid,
  totalTabungan,
  totalPiutang,
  totalAsetFisik,
  inventoriCount,
  totalHutangDompet,
  sisaUtangYayasanKePengurus,
  kewajibanLainnya,
  totalKewajiban,
  asetBersihPenuh,
  onClose,
}: YayasanFinancialPdfModalProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-2 md:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-[96vw] xl:max-w-[1100px] max-h-[94vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        {/* Action Bar (No Print) */}
        <div className="px-5 py-3.5 border-b border-slate-200/70 bg-white flex items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="w-5 h-5 text-[#15803D]" />
            <div>
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Pratinjau Resmi Laporan Keuangan Yayasan
              </h3>
              <p className="text-[11px] text-slate-500">
                Format resmi berstandar akuntansi yayasan · Siap cetak atau simpan sebagai PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (A4 Proportion) */}
        <div className="flex-1 bg-slate-200/80 p-4 md:p-8 overflow-y-auto column-scroll">
          <div className="bg-white shadow-xl mx-auto w-[210mm] min-h-[297mm] px-[20mm] py-[22mm] text-slate-900 font-report border border-slate-200 space-y-6 text-xs leading-relaxed">
            {/* Header / Letterhead */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#15803D] flex items-center justify-center text-white font-bold text-lg">
                  YW
                </div>
                <div>
                  <h1 className="font-display font-bold text-base md:text-lg uppercase tracking-wide text-slate-900">
                    YAYASAN CAHAYA WIRABANGSA
                  </h1>
                  <p className="text-[11px] text-slate-600">
                    Jl. Inpres No. 28 Desa Limbangan Tengah, Kec. BL. Limbangan, Garut 44186
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    Email: wirabangsacahaya@gmail.com · Telp: 085220835798
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200 font-bold text-[11px] uppercase">
                  Resmi &amp; Terverifikasi
                </span>
                <p className="text-[11px] text-slate-500 mt-1">
                  Tanggal Cetak: {todayStr}
                </p>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center space-y-1 pt-2">
              <h2 className="font-display font-bold text-base uppercase tracking-wider text-slate-900">
                LAPORAN KEUANGAN &amp; POSISI ASET BERSIH YAYASAN
              </h2>
              <p className="text-xs text-slate-600">
                Periode:{' '}
                {filterBulan === 'ALL'
                  ? 'Akumulasi Seluruh Periode Berjalan'
                  : `Bulan ${filterBulan}`}
              </p>
            </div>

            {/* Section 1: Ringkasan Arus Kas */}
            <div className="space-y-2 pt-2">
              <h3 className="font-bold text-xs uppercase text-[#15803D] border-b border-emerald-200 pb-1">
                I. Ringkasan Eksekutif Arus Kas
              </h3>
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Total Pendapatan</span>
                  <span className="font-mono text-sm font-bold text-[#15803D] tabular-nums">
                    {formatRupiah(laporanPendapatanTotal)}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {laporanFilteredTx.filter((t) => t.Jenis === 'Pemasukan').length} transaksi
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Total Pengeluaran</span>
                  <span className="font-mono text-sm font-bold text-rose-600 tabular-nums">
                    {formatRupiah(laporanPengeluaranTotal)}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {laporanFilteredTx.filter((t) => t.Jenis === 'Pengeluaran').length} transaksi
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] text-emerald-800 block">Surplus / Defisit Kas</span>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      laporanSurplusDefisit >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(laporanSurplusDefisit)}
                  </span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">
                    Arus kas bersih periode ini
                  </span>
                </div>
              </div>
            </div>

            {/* Section 2: Rekapitulasi per Kategori */}
            <div className="space-y-2 pt-2">
              <h3 className="font-bold text-xs uppercase text-[#15803D] border-b border-emerald-200 pb-1">
                II. Rekapitulasi Arus Kas Per Kategori
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs mt-1">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-700">
                    <th className="border border-slate-300 px-3 py-2 text-left">Kategori Transaksi</th>
                    <th className="border border-slate-300 px-3 py-2 text-center">Jml</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">Pendapatan (Rp)</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">Pengeluaran (Rp)</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">Netto (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {laporanKategoriBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        Tidak ada transaksi pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    laporanKategoriBreakdown.map((row) => {
                      const net = row.pemasukan - row.pengeluaran;
                      return (
                        <tr key={row.kategori} className="hover:bg-slate-50">
                          <td className="border border-slate-300 px-3 py-1.5 font-semibold text-slate-800">
                            {row.kategori}
                          </td>
                          <td className="border border-slate-300 px-3 py-1.5 text-center text-slate-600">
                            {row.jumlah}
                          </td>
                          <td className="border border-slate-300 px-3 py-1.5 text-right font-mono text-[#15803D]">
                            {row.pemasukan > 0 ? formatRupiah(row.pemasukan) : '-'}
                          </td>
                          <td className="border border-slate-300 px-3 py-1.5 text-right font-mono text-rose-600">
                            {row.pengeluaran > 0 ? formatRupiah(row.pengeluaran) : '-'}
                          </td>
                          <td
                            className={`border border-slate-300 px-3 py-1.5 text-right font-mono font-bold ${
                              net >= 0 ? 'text-slate-900' : 'text-rose-600'
                            }`}
                          >
                            {formatRupiah(net)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Section 3: Neraca Posisi Keuangan & Aset Bersih */}
            <div className="space-y-2 pt-2">
              <h3 className="font-bold text-xs uppercase text-[#15803D] border-b border-emerald-200 pb-1">
                III. Posisi Neraca &amp; Aset Bersih Yayasan
              </h3>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="border border-slate-300 rounded-xl p-3.5 space-y-2 bg-slate-50/50">
                  <h4 className="font-bold text-slate-800 text-[11px] uppercase">
                    Aktiva &amp; Aset
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Kas Tunai &amp; Rekening Bank</span>
                      <span className="font-mono font-semibold">{formatRupiah(totalSaldoLikuid)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Tabungan Cadangan</span>
                      <span className="font-mono font-semibold">{formatRupiah(totalTabungan)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Piutang &amp; Pinjaman Pengurus</span>
                      <span className="font-mono font-semibold">{formatRupiah(totalPiutang)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Aset Fisik ({inventoriCount} item inventori)
                      </span>
                      <span className="font-mono font-semibold">{formatRupiah(totalAsetFisik)}</span>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-300 rounded-xl p-3.5 space-y-2 bg-rose-50/30">
                  <h4 className="font-bold text-rose-800 text-[11px] uppercase">
                    Kewajiban &amp; Utang
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Hutang Dompet / Vendor</span>
                      <span className="font-mono font-semibold text-rose-600">
                        {formatRupiah(totalHutangDompet)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Utang Yayasan ke Pengurus</span>
                      <span className="font-mono font-semibold text-rose-600">
                        {formatRupiah(sisaUtangYayasanKePengurus)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Kewajiban Operasional Lainnya</span>
                      <span className="font-mono font-semibold text-rose-600">
                        {formatRupiah(kewajibanLainnya)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-rose-200">
                      <span className="font-bold text-rose-900">Total Kewajiban</span>
                      <span className="font-mono font-bold text-rose-700">
                        {formatRupiah(totalKewajiban)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Aset Bersih Final Box */}
              <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-emerald-300 flex items-center justify-between mt-2">
                <div>
                  <span className="font-bold text-[#15803D] block text-sm">
                    TOTAL ASET BERSIH YAYASAN (KAYA BERSIH)
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    Aktiva &amp; Aset Fisik dikurangi seluruh Kewajiban &amp; Utang Pengurus
                  </span>
                </div>
                <span className="font-mono text-base font-bold text-[#15803D] tabular-nums">
                  {formatRupiah(asetBersihPenuh)}
                </span>
              </div>
            </div>

            {/* Section 4: Signatories / Pengesahan */}
            <div className="pt-8 space-y-3">
              <p className="text-[11px] text-slate-600 italic">
                Laporan keuangan ini disusun berdasarkan data transaksi yang sah dan terverifikasi oleh
                pengurus Yayasan Cahaya Wirabangsa.
              </p>

              <div className="grid grid-cols-3 gap-6 pt-6 text-center text-xs">
                <div className="space-y-16">
                  <div>
                    <p className="font-bold uppercase">Bendahara Yayasan</p>
                  </div>
                  <div>
                    <p className="font-bold underline">H. DASEP SURYANA, S.E.</p>
                    <p className="text-[11px] text-slate-500">NIPY. 19780512 202401 1 02</p>
                  </div>
                </div>

                <div className="space-y-16">
                  <div>
                    <p className="font-bold uppercase">Akuntan / Keuangan</p>
                  </div>
                  <div>
                    <p className="font-bold underline">SITI NURHAYATI, S.Ak.</p>
                    <p className="text-[11px] text-slate-500">NIPY. 19920315 202504 2 01</p>
                  </div>
                </div>

                <div className="space-y-12">
                  <div>
                    <p className="uppercase">Garut, {todayStr}</p>
                    <p className="font-bold uppercase pt-1">Ketua Yayasan</p>
                  </div>
                  <div className="relative inline-block">
                    {/* Optional Digital Stamp / Signature Placeholder */}
                    <p className="font-bold underline uppercase">R. RIZAL ALAM ARSYAD, S.H.</p>
                    <p className="text-[11px] text-slate-500">NIPY. 19750820 202401 1 01</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
