import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calculator,
  ChefHat,
  CreditCard,
  Home,
  Landmark,
  Package,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  AktifStatus,
  AnggaranDapur,
  DapurComputed,
  DompetYayasan,
  InventoriYayasan,
  JenisTransaksiYayasan,
  KategoriAnggaran,
  KategoriKeuanganYayasan,
  KeuanganSubTab,
  KeuanganYayasanSubView,
  MaintenanceDapur,
  TipeDompetYayasan,
  TransaksiKeuanganYayasan,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface AnggaranViewProps {
  activeSubTab: KeuanganSubTab;
  onChangeSubTab: (sub: KeuanganSubTab) => void;
  yayasanSubView?: KeuanganYayasanSubView;
  onChangeYayasanSubView?: (view: KeuanganYayasanSubView) => void;
  anggaranList: AnggaranDapur[];
  keuanganYayasanList: TransaksiKeuanganYayasan[];
  dompetList: DompetYayasan[];
  inventoriYayasanList: InventoriYayasan[];
  dapurList: DapurComputed[];
  maintenanceList: MaintenanceDapur[];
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
  inventoriYayasanList,
  dapurList,
  maintenanceList,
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
  onNavigateInventori,
  canEdit = true,
  canDelete = true,
}: AnggaranViewProps) {
  const confirm = useConfirm();

  const [internalYayasanView, setInternalYayasanView] =
    useState<KeuanganYayasanSubView>('beranda');
  const activeYayasanView = controlledYayasanView ?? internalYayasanView;
  const setActiveYayasanView = (view: KeuanganYayasanSubView) => {
    setInternalYayasanView(view);
    onChangeYayasanSubView?.(view);
  };

  // Sub-menu 2: Keuangan Dapur SPPG state
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterKategori, setFilterKategori] = useState<'ALL' | KategoriAnggaran>('ALL');

  // Sub-menu 1: Buku Kas Yayasan state
  const [searchYayasan, setSearchYayasan] = useState('');
  const [filterJenisYayasan, setFilterJenisYayasan] = useState<'ALL' | JenisTransaksiYayasan>(
    'ALL'
  );
  const [filterKatYayasan, setFilterKatYayasan] = useState<'ALL' | KategoriKeuanganYayasan>(
    'ALL'
  );
  const [filterDompetTx, setFilterDompetTx] = useState<string>('ALL');
  const [yayasanModal, setYayasanModal] = useState<{
    open: boolean;
    editing: TransaksiKeuanganYayasan | null;
  }>({ open: false, editing: null });

  // Dompet Yayasan state
  const [filterTipeDompet, setFilterTipeDompet] = useState<'ALL' | TipeDompetYayasan>('ALL');
  const [dompetModal, setDompetModal] = useState<{
    open: boolean;
    editing: DompetYayasan | null;
  }>({ open: false, editing: null });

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

  // Buku Kas computations
  const filteredYayasanTx = useMemo(() => {
    const q = searchYayasan.trim().toLowerCase();
    return keuanganYayasanList
      .filter((tx) => {
        if (filterJenisYayasan !== 'ALL' && tx.Jenis !== filterJenisYayasan) return false;
        if (filterKatYayasan !== 'ALL' && tx.Kategori !== filterKatYayasan) return false;
        if (filterDompetTx !== 'ALL' && tx.Dompet_ID !== filterDompetTx) return false;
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
    filterJenisYayasan,
    filterKatYayasan,
    filterDompetTx,
    searchYayasan,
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

  const saldoBukuKas = totalPemasukanYayasan - totalPengeluaranYayasan;
  const pemasukanCount = keuanganYayasanList.filter((t) => t.Jenis === 'Pemasukan').length;
  const pengeluaranCount = keuanganYayasanList.filter((t) => t.Jenis === 'Pengeluaran').length;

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

  const totalPiutang = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Piutang')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

  const totalHutang = useMemo(
    () =>
      activeDompets
        .filter((d) => d.Tipe === 'Hutang')
        .reduce((s, d) => s + (Number(d.Saldo) || 0), 0),
    [activeDompets]
  );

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
        </div>

        <p className="text-xs text-slate-500 px-2">
          {activeSubTab === 'yayasan'
            ? 'Ringkasan aset bersih, buku kas lembaga, dan manajemen dompet yayasan'
            : 'Rincian anggaran belanja bahan baku, operasional, relawan & sewa per dapur'}
        </p>
      </div>

      {/* ================= SUB-MENU 1: KEUANGAN YAYASAN ================= */}
      {activeSubTab === 'yayasan' && (
        <div className="space-y-6">
          {/* 3 Navigation Buttons inside Keuangan Yayasan: Beranda | Buku Kas | Dompet */}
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
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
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
                aria-selected={activeYayasanView === 'bukuKas'}
                onClick={() => setActiveYayasanView('bukuKas')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'bukuKas'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Buku Kas ({keuanganYayasanList.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeYayasanView === 'dompet'}
                onClick={() => setActiveYayasanView('dompet')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeYayasanView === 'dompet'
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Dompet ({dompetList.length})</span>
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

          {/* ---------- TAB 1: BERANDA KEUANGAN YAYASAN ---------- */}
          {activeYayasanView === 'beranda' && (
            <div className="space-y-6">
              {/* Ringkasan Cepat: Buku Kas, Dompet, Aset Fisik & Hak Yayasan */}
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
                      Saldo Dompet (Tunai &amp; Rekening)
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
                      Arus Kas Buku Kas Bersih
                    </span>
                    <BookOpen className="w-4 h-4 text-slate-600" />
                  </div>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      saldoBukuKas >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(saldoBukuKas)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    Masuk {formatRupiah(totalPemasukanYayasan)} · Keluar{' '}
                    {formatRupiah(totalPengeluaranYayasan)}
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Hak Bagian Yayasan (20%)
                    </span>
                    <Building2 className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(totalBagianYayasanDapur)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    Dari {dapurList.length} unit Dapur SPPG aktif
                  </p>
                </div>
              </div>

              {/* Menu Kalkulasi Aset Bersih, Saldo, Tabungan, Piutang, Hutang, Aset Fisik & Kewajiban */}
              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-[#15803D]" />
                      <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                        Kalkulasi Kekayaan &amp; Posisi Keuangan Yayasan
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Otomatis menghitung Aset Bersih, Saldo, Tabungan, Piutang, Hutang, Aset Fisik
                      (tersinkron dari Inventori Yayasan), dan Kewajiban.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveYayasanView('dompet')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Wallet className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Kelola Dompet</span>
                    </button>
                    {onNavigateInventori && (
                      <button
                        type="button"
                        onClick={onNavigateInventori}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-[#15803D] transition-colors"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Sinkron Inventori Yayasan</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 7 Calculation Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {/* 1. Aset Bersih */}
                  <div className="sm:col-span-2 lg:col-span-1 rounded-2xl p-4 bg-[#ECFDF5] border border-emerald-200/80 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                      1. Aset Bersih
                    </span>
                    <p
                      className={`font-display text-xl font-bold tabular-nums ${
                        asetBersihKalkulasi >= 0 ? 'text-slate-900' : 'text-rose-600'
                      }`}
                    >
                      {formatRupiah(asetBersihKalkulasi)}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Hasil kalkulasi komponen aktif terpilih
                    </p>
                  </div>

                  {/* 2. Saldo */}
                  <div className="rounded-2xl p-4 bg-slate-50/80 border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        2. Saldo (Tunai + Bank)
                      </span>
                      <CreditCard className="w-3.5 h-3.5 text-[#15803D]" />
                    </div>
                    <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                      {formatRupiah(totalSaldoLikuid)}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Tunai: {formatRupiah(totalTunai)} · Rek: {formatRupiah(totalRekening)}
                    </p>
                  </div>

                  {/* 3. Tabungan */}
                  <div className="rounded-2xl p-4 bg-slate-50/80 border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        3. Tabungan
                      </span>
                      <PiggyBank className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <p className="font-display text-xl font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(totalTabungan)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Dana cadangan &amp; deposito yayasan
                    </p>
                  </div>

                  {/* 4. Piutang */}
                  <div className="rounded-2xl p-4 bg-slate-50/80 border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        4. Piutang
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-sky-600" />
                    </div>
                    <p className="font-display text-xl font-bold text-sky-700 tabular-nums">
                      {formatRupiah(totalPiutang)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tagihan jatuh tempo ke pihak ketiga
                    </p>
                  </div>

                  {/* 5. Hutang */}
                  <div className="rounded-2xl p-4 bg-rose-50/50 border border-rose-200/70 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                        5. Hutang
                      </span>
                      <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                    </div>
                    <p className="font-display text-xl font-bold text-rose-600 tabular-nums">
                      {formatRupiah(totalHutang)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tercatat di dompet bertipe Hutang
                    </p>
                  </div>

                  {/* 6. Aset Fisik (Synced with Inventori Yayasan) */}
                  <div className="rounded-2xl p-4 bg-slate-50/80 border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        6. Aset Fisik
                      </span>
                      <Package className="w-3.5 h-3.5 text-[#15803D]" />
                    </div>
                    <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                      {formatRupiah(totalAsetFisik)}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Sinkron {inventoriYayasanList.length} item Inventori Yayasan
                    </p>
                  </div>

                  {/* 7. Kewajiban */}
                  <div className="sm:col-span-2 rounded-2xl p-4 bg-amber-50/60 border border-amber-200/70 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          7. Total Kewajiban (Hutang + Kewajiban Lainnya)
                        </span>
                        <p className="font-display text-xl font-bold text-rose-700 tabular-nums mt-0.5">
                          {formatRupiah(totalKewajiban)}
                        </p>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            value={kewajibanInput}
                            onChange={(e) => setKewajibanInput(e.target.value)}
                            aria-label="Kewajiban lainnya (Rp)"
                            placeholder="Kewajiban tambahan"
                            className="w-36 bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-900 tabular-nums focus:outline-none focus:border-[#15803D]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveKewajibanLainnya(Number(kewajibanInput))}
                            className="px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold transition-colors"
                          >
                            Terapkan
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 tabular-nums">
                      Hutang Dompet ({formatRupiah(totalHutang)}) + Kewajiban Operasional/Pajak
                      Tertunda ({formatRupiah(kewajibanLainnya)})
                    </p>
                  </div>
                </div>

                {/* Interactive Formula Breakdown & Simulator Toggles */}
                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800">
                      Simulasi &amp; Parameter Perhitungan Aset Bersih:
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      ({formatRupiah(totalSaldoLikuid)} Saldo + {formatRupiah(totalTabungan)}{' '}
                      Tabungan
                      {includePiutang ? ` + ${formatRupiah(totalPiutang)} Piutang` : ''}
                      {includeAsetFisik ? ` + ${formatRupiah(totalAsetFisik)} Aset Fisik` : ''})
                      {includeKewajiban ? ` − ${formatRupiah(totalKewajiban)} Kewajiban` : ''} ={' '}
                      <strong className="text-[#15803D]">
                        {formatRupiah(asetBersihKalkulasi)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={includeAsetFisik}
                        onChange={(e) => setIncludeAsetFisik(e.target.checked)}
                        className="accent-[#15803D]"
                      />
                      <span>Sertakan Aset Fisik</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={includePiutang}
                        onChange={(e) => setIncludePiutang(e.target.checked)}
                        className="accent-[#15803D]"
                      />
                      <span>Sertakan Piutang</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={includeKewajiban}
                        onChange={(e) => setIncludeKewajiban(e.target.checked)}
                        className="accent-[#15803D]"
                      />
                      <span>Potong Kewajiban</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Ringkasan Transaksi Terbaru & Dompet Aktif */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Ringkasan Buku Kas Terbaru
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveYayasanView('bukuKas')}
                      className="text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      Buka Buku Kas
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {keuanganYayasanList.slice(0, 4).map((tx) => {
                      const isIn = tx.Jenis === 'Pemasukan';
                      return (
                        <div
                          key={tx.ID}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{tx.Uraian}</p>
                            <p className="text-[11px] text-slate-400">
                              {tx.Tanggal} · {tx.Kategori}
                              {tx.Nama_Dompet ? ` · ${tx.Nama_Dompet}` : ''}
                            </p>
                          </div>
                          <span
                            className={`font-mono font-bold shrink-0 tabular-nums ${
                              isIn ? 'text-[#15803D]' : 'text-rose-600'
                            }`}
                          >
                            {isIn ? '+' : '-'} {formatRupiah(tx.Nominal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Ringkasan Dompet Yayasan
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveYayasanView('dompet')}
                      className="text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      Lihat Semua Dompet
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {dompetList.slice(0, 5).map((d) => (
                      <div
                        key={d.ID}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{d.Nama_Dompet}</p>
                          <p className="text-[11px] text-slate-400">
                            {d.Tipe} · {d.Lembaga_Pihak}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold shrink-0 tabular-nums ${
                            d.Tipe === 'Hutang' ? 'text-rose-600' : 'text-[#15803D]'
                          }`}
                        >
                          {formatRupiah(d.Saldo)}
                        </span>
                      </div>
                    ))}
                  </div>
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

          {/* ---------- TAB 2: BUKU KAS & TRANSAKSI YAYASAN ---------- */}
          {activeYayasanView === 'bukuKas' && (
            <div className="space-y-6">
              {/* 3 KPI Summary for Buku Kas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pemasukan Kas
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                    {formatRupiah(totalPemasukanYayasan)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1 tabular-nums">
                    {pemasukanCount} transaksi pemasukan tercatat
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Total Pengeluaran Kas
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
                      Selisih / Saldo Buku Kas
                    </span>
                    <BookOpen className="w-4 h-4 text-slate-600" />
                  </div>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      saldoBukuKas >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(saldoBukuKas)}
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-1">
                    Akumulasi arus kas tercatat
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                      Buku Kas &amp; Transaksi Yayasan ({filteredYayasanTx.length})
                    </h3>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchYayasan}
                        onChange={(e) => setSearchYayasan(e.target.value)}
                        placeholder="Cari uraian / referensi..."
                        aria-label="Cari transaksi yayasan"
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterJenisYayasan}
                      onChange={(e) =>
                        setFilterJenisYayasan(e.target.value as 'ALL' | JenisTransaksiYayasan)
                      }
                      aria-label="Filter jenis transaksi"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Jenis</option>
                      <option value="Pemasukan">Pemasukan</option>
                      <option value="Pengeluaran">Pengeluaran</option>
                    </select>

                    <select
                      value={filterKatYayasan}
                      onChange={(e) =>
                        setFilterKatYayasan(e.target.value as 'ALL' | KategoriKeuanganYayasan)
                      }
                      aria-label="Filter kategori transaksi yayasan"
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
                      value={filterDompetTx}
                      onChange={(e) => setFilterDompetTx(e.target.value)}
                      aria-label="Filter dompet transaksi"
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
                      filenameBase="buku_kas_yayasan_cahaya_wirabangsa"
                      title="Buku Kas & Transaksi Yayasan Cahaya Wirabangsa"
                      subtitle={`${filteredYayasanTx.length} transaksi kas`}
                      sheetName="Buku Kas Yayasan"
                      buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      getRows={() =>
                        filteredYayasanTx.map((t) => ({
                          ID: t.ID,
                          Tanggal: t.Tanggal,
                          Jenis: t.Jenis,
                          Kategori: t.Kategori,
                          Dompet: t.Nama_Dompet || '-',
                          Uraian: t.Uraian,
                          Sumber_Tujuan: t.Sumber_Tujuan,
                          Referensi: t.Referensi,
                          Nominal_Rp: t.Nominal,
                          Status: t.Status,
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() => setYayasanModal({ open: true, editing: null })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Catat Transaksi</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">Jenis</th>
                        <th className="py-3 px-4">Kategori &amp; Dompet</th>
                        <th className="py-3 px-4">Uraian &amp; Sumber/Tujuan</th>
                        <th className="py-3 px-4">Referensi</th>
                        <th className="py-3 px-4 text-right">Nominal</th>
                        <th className="py-3 px-4">Status</th>
                        {(canEdit || canDelete) && <th className="py-3 px-4 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredYayasanTx.length === 0 ? (
                        <tr>
                          <td
                            colSpan={canEdit || canDelete ? 8 : 7}
                            className="py-8 text-center text-xs text-slate-400"
                          >
                            Belum ada transaksi buku kas yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredYayasanTx.map((tx) => {
                          const isIn = tx.Jenis === 'Pemasukan';
                          return (
                            <tr key={tx.ID} className="hover:bg-emerald-50/35 transition-colors">
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                                {tx.Tanggal}
                              </td>
                              <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                                <span className={isIn ? 'text-[#15803D]' : 'text-rose-600'}>
                                  {tx.Jenis}
                                </span>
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
                              <td
                                className={`py-3 px-4 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                                  isIn ? 'text-[#15803D]' : 'text-rose-600'
                                }`}
                              >
                                {isIn ? '+' : '-'} {formatRupiah(tx.Nominal)}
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
                              {(canEdit || canDelete) && (
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setYayasanModal({ open: true, editing: tx })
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
                                            title: 'Hapus Transaksi Yayasan',
                                            message: `Hapus transaksi "${tx.Uraian}"?`,
                                            confirmLabel: 'Hapus',
                                          });
                                          if (ok) {
                                            onDeleteKeuanganYayasan(tx.ID);
                                          }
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
                              )}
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

          {/* ---------- TAB 3: DOMPET YAYASAN ---------- */}
          {activeYayasanView === 'dompet' && (
            <div className="space-y-6">
              {/* 5 Tipe Dompet Cards: Tunai, Rekening, Tabungan, Piutang, Hutang */}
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
                      label: 'Piutang',
                      total: totalPiutang,
                      icon: ArrowUpRight,
                      tone: 'text-sky-700',
                    },
                    {
                      tipe: 'Hutang' as const,
                      label: 'Hutang',
                      total: totalHutang,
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
                      Daftar Dompet &amp; Pos Keuangan Yayasan ({filteredDompets.length})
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
                      filenameBase="dompet_yayasan_cahaya_wirabangsa"
                      title="Daftar Dompet Yayasan Cahaya Wirabangsa"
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
                      <span>Tambah Dompet</span>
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
                        {(canEdit || canDelete) && <th className="py-3 px-4 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredDompets.length === 0 ? (
                        <tr>
                          <td
                            colSpan={canEdit || canDelete ? 7 : 6}
                            className="py-8 text-center text-slate-400"
                          >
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
                            {(canEdit || canDelete) && (
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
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
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Modals for Keuangan Yayasan */}
          <KeuanganYayasanModal
            isOpen={yayasanModal.open}
            item={yayasanModal.editing}
            dapurList={dapurList}
            dompetList={dompetList}
            onClose={() => setYayasanModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveKeuanganYayasan(payload);
              setYayasanModal({ open: false, editing: null });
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
                      Periode: a.Periode,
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
                    {(canEdit || canDelete) && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDapurAnggaran.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canEdit || canDelete ? 8 : 7}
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
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                            {a.Periode}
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
                          {(canEdit || canDelete) && (
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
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
                          )}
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
        </div>
      )}
    </div>
  );
}

interface KeuanganYayasanModalProps {
  isOpen: boolean;
  item: TransaksiKeuanganYayasan | null;
  dapurList: DapurComputed[];
  dompetList: DompetYayasan[];
  onClose: () => void;
  onSave: (record: Omit<TransaksiKeuanganYayasan, 'ID'> & { ID?: string }) => void;
}

function KeuanganYayasanModal({
  isOpen,
  item,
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
      setTanggal(new Date().toISOString().slice(0, 10));
      setJenis('Pemasukan');
      setKategori('Bagi Hasil Sewa Dapur');
      setDompetId(dompetList[0]?.ID || '');
      setUraian('');
      setNominal('0');
      setSumberTujuan(dapurList[0]?.Nama_Dapur || 'Sekretariat Yayasan');
      setReferensi('');
      setStatus('Terverifikasi');
    }
  }, [isOpen, item, dapurList, dompetList]);

  if (!isOpen) return null;

  const selectedDompet = dompetList.find((d) => d.ID === dompetId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: item?.ID,
      Tanggal: tanggal,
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
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className={`${inputCls} tabular-nums`}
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

interface AnggaranModalProps {
  isOpen: boolean;
  item: AnggaranDapur | null;
  dapurList: DapurComputed[];
  onClose: () => void;
  onSave: (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => void;
}

function AnggaranModal({ isOpen, item, dapurList, onClose, onSave }: AnggaranModalProps) {
  const [periode, setPeriode] = useState('2026-12');
  const [dapur, setDapur] = useState('');
  const [kategori, setKategori] = useState<KategoriAnggaran>('Bahan Baku');
  const [uraian, setUraian] = useState('');
  const [nominal, setNominal] = useState('0');
  const [realisasi, setRealisasi] = useState('0');
  const [statusSpj, setStatusSpj] = useState('Terverifikasi');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setPeriode(item.Periode);
      setDapur(item.Dapur_SPPG);
      setKategori(item.Kategori_Anggaran);
      setUraian(item.Uraian);
      setNominal(String(item.Nominal_Anggaran));
      setRealisasi(String(item.Realisasi));
      setStatusSpj(item.Status_SPJ);
    } else {
      setPeriode(new Date().toISOString().slice(0, 7));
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
      Periode: periode.trim(),
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Kategori_Anggaran: kategori,
      Uraian: uraian.trim(),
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Periode *</label>
            <input
              required
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              placeholder="2026-12"
              className={inputCls}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Uraian *</label>
            <input
              required
              value={uraian}
              onChange={(e) => setUraian(e.target.value)}
              className={inputCls}
            />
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
