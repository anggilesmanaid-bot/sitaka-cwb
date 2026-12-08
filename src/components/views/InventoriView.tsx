import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  DapurComputed,
  InventoriDapur,
  InventoriKondisiRekap,
  InventoriSubTab,
  InventoriUnitDetail,
  InventoriYayasan,
  KategoriInventoriDapur,
  KategoriInventoriYayasan,
  UnitKondisi,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface InventoriViewProps {
  activeSubTab: InventoriSubTab;
  onChangeSubTab: (sub: InventoriSubTab) => void;
  inventoriYayasanList: InventoriYayasan[];
  inventoriDapurList: InventoriDapur[];
  kategoriYayasanList: string[];
  kategoriDapurList: string[];
  dapurList: DapurComputed[];
  onSaveInventoriYayasan: (record: Omit<InventoriYayasan, 'ID'> & { ID?: string }) => void;
  onDeleteInventoriYayasan: (id: string) => void;
  onSaveInventoriDapur: (record: Omit<InventoriDapur, 'ID'> & { ID?: string }) => void;
  onDeleteInventoriDapur: (id: string) => void;
  onUpdateKategoriYayasan: (
    nextCategories: string[],
    renameFromTo?: { from: string; to: string }
  ) => void;
  onBatchAssignKategoriYayasan: (updates: Record<string, string>) => void;
  onUpdateKategoriDapur: (
    nextCategories: string[],
    renameFromTo?: { from: string; to: string }
  ) => void;
  onBatchAssignKategoriDapur: (updates: Record<string, string>) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

type TinjauFilter = 'ALL' | UnitKondisi;

function getUnitBreakdown(
  item: Pick<InventoriYayasan | InventoriDapur, 'Jumlah' | 'Kondisi' | 'Rincian_Unit' | 'Rekap_Kondisi'>,
  kind: 'yayasan' | 'dapur'
): InventoriKondisiRekap {
  const total = Math.max(0, Math.floor(Number(item.Jumlah) || 0));
  if (total === 0) {
    return { baik: 0, perluPerbaikan: 0, rusak: 0 };
  }

  if (item.Rekap_Kondisi) {
    const sum =
      (Number(item.Rekap_Kondisi.baik) || 0) +
      (Number(item.Rekap_Kondisi.perluPerbaikan) || 0) +
      (Number(item.Rekap_Kondisi.rusak) || 0);
    if (sum === total) {
      return {
        baik: Number(item.Rekap_Kondisi.baik) || 0,
        perluPerbaikan: Number(item.Rekap_Kondisi.perluPerbaikan) || 0,
        rusak: Number(item.Rekap_Kondisi.rusak) || 0,
      };
    }
  }

  if (item.Rincian_Unit && item.Rincian_Unit.length === total) {
    let baik = 0;
    let perluPerbaikan = 0;
    let rusak = 0;
    for (const u of item.Rincian_Unit) {
      if (u.kondisi === 'Baik') baik += 1;
      else if (u.kondisi === 'Perlu Perbaikan') perluPerbaikan += 1;
      else rusak += 1;
    }
    return { baik, perluPerbaikan, rusak };
  }

  if (kind === 'yayasan') {
    if (item.Kondisi === 'Baik') return { baik: total, perluPerbaikan: 0, rusak: 0 };
    if (item.Kondisi === 'Perlu Perawatan') return { baik: 0, perluPerbaikan: total, rusak: 0 };
    return { baik: 0, perluPerbaikan: 0, rusak: total };
  }

  if (item.Kondisi === 'Tersedia') return { baik: total, perluPerbaikan: 0, rusak: 0 };
  if (item.Kondisi === 'Menipis') return { baik: 0, perluPerbaikan: total, rusak: 0 };
  return { baik: 0, perluPerbaikan: 0, rusak: total };
}

function reconcileBreakdownOnSave(
  prevBreakdown: InventoriKondisiRekap | undefined,
  newJumlah: number,
  newKondisi: InventoriYayasan['Kondisi'] | InventoriDapur['Kondisi'],
  kind: 'yayasan' | 'dapur'
): InventoriKondisiRekap {
  const total = Math.max(0, Math.floor(newJumlah));
  if (!prevBreakdown) {
    if (kind === 'yayasan') {
      if (newKondisi === 'Baik') return { baik: total, perluPerbaikan: 0, rusak: 0 };
      if (newKondisi === 'Perlu Perawatan') return { baik: 0, perluPerbaikan: total, rusak: 0 };
      return { baik: 0, perluPerbaikan: 0, rusak: total };
    }
    if (newKondisi === 'Tersedia') return { baik: total, perluPerbaikan: 0, rusak: 0 };
    if (newKondisi === 'Menipis') return { baik: 0, perluPerbaikan: total, rusak: 0 };
    return { baik: 0, perluPerbaikan: 0, rusak: total };
  }

  const prevTotal = prevBreakdown.baik + prevBreakdown.perluPerbaikan + prevBreakdown.rusak;
  if (prevTotal === total) return prevBreakdown;

  if (total > prevTotal) {
    return {
      ...prevBreakdown,
      baik: prevBreakdown.baik + (total - prevTotal),
    };
  }

  // Clamp down proportionally starting from baik -> perluPerbaikan -> rusak
  let remaining = total;
  const baik = Math.min(prevBreakdown.baik, remaining);
  remaining -= baik;
  const perluPerbaikan = Math.min(prevBreakdown.perluPerbaikan, remaining);
  remaining -= perluPerbaikan;
  const rusak = Math.min(prevBreakdown.rusak, remaining);
  return { baik, perluPerbaikan, rusak };
}

function deriveYayasanOverallKondisi(rekap: InventoriKondisiRekap): InventoriYayasan['Kondisi'] {
  const total = rekap.baik + rekap.perluPerbaikan + rekap.rusak;
  if (total === 0 || rekap.baik === total) return 'Baik';
  if (rekap.rusak === total) return 'Rusak';
  return 'Perlu Perawatan';
}

function deriveDapurOverallKondisi(
  rekap: InventoriKondisiRekap,
  stokMinimum: number
): InventoriDapur['Kondisi'] {
  const total = rekap.baik + rekap.perluPerbaikan + rekap.rusak;
  if (total > 0 && rekap.rusak === total) return 'Rusak';
  if (rekap.perluPerbaikan > 0 || rekap.rusak > 0 || rekap.baik <= stokMinimum) {
    return 'Menipis';
  }
  return 'Tersedia';
}

export function InventoriView({
  activeSubTab,
  onChangeSubTab,
  inventoriYayasanList,
  inventoriDapurList,
  kategoriYayasanList,
  kategoriDapurList,
  dapurList,
  onSaveInventoriYayasan,
  onDeleteInventoriYayasan,
  onSaveInventoriDapur,
  onDeleteInventoriDapur,
  onUpdateKategoriYayasan,
  onBatchAssignKategoriYayasan,
  onUpdateKategoriDapur,
  onBatchAssignKategoriDapur,
  canEdit = true,
  canDelete = true,
}: InventoriViewProps) {
  const confirm = useConfirm();

  // Mode view per sub-menu: daftar inventori vs tinjau aset
  const [yayasanReviewMode, setYayasanReviewMode] = useState(false);
  const [dapurReviewMode, setDapurReviewMode] = useState(false);
  const [tinjauFilterYayasan, setTinjauFilterYayasan] = useState<TinjauFilter>('ALL');
  const [tinjauFilterDapur, setTinjauFilterDapur] = useState<TinjauFilter>('ALL');

  // Modals: Kelola Kategori & Lihat Satuan
  const [kategoriModalOpen, setKategoriModalOpen] = useState<'yayasan' | 'dapur' | null>(null);
  const [lihatSatuanTarget, setLihatSatuanTarget] = useState<
    | { kind: 'yayasan'; item: InventoriYayasan }
    | { kind: 'dapur'; item: InventoriDapur }
    | null
  >(null);

  // Inventori Yayasan filters & modal
  const [searchYayasan, setSearchYayasan] = useState('');
  const [filterKatYayasan, setFilterKatYayasan] = useState<'ALL' | string>('ALL');
  const [filterKondisiYayasan, setFilterKondisiYayasan] = useState<
    'ALL' | InventoriYayasan['Kondisi']
  >('ALL');
  const [yayasanModal, setYayasanModal] = useState<{
    open: boolean;
    editing: InventoriYayasan | null;
  }>({ open: false, editing: null });

  // Inventori Dapur filters & modal
  const [searchDapur, setSearchDapur] = useState('');
  const [filterDapurUnit, setFilterDapurUnit] = useState('ALL');
  const [filterKatDapur, setFilterKatDapur] = useState<'ALL' | string>('ALL');
  const [dapurModal, setDapurModal] = useState<{
    open: boolean;
    editing: InventoriDapur | null;
  }>({ open: false, editing: null });

  const allYayasanCategories = useMemo(() => {
    const set = new Set<string>(kategoriYayasanList);
    for (const item of inventoriYayasanList) {
      if (item.Kategori) set.add(item.Kategori);
    }
    return Array.from(set);
  }, [kategoriYayasanList, inventoriYayasanList]);

  const allDapurCategories = useMemo(() => {
    const set = new Set<string>(kategoriDapurList);
    for (const item of inventoriDapurList) {
      if (item.Kategori) set.add(item.Kategori);
    }
    return Array.from(set);
  }, [kategoriDapurList, inventoriDapurList]);

  const filteredYayasan = useMemo(() => {
    const q = searchYayasan.trim().toLowerCase();
    return inventoriYayasanList.filter((item) => {
      if (filterKatYayasan !== 'ALL' && item.Kategori !== filterKatYayasan) return false;
      if (filterKondisiYayasan !== 'ALL' && item.Kondisi !== filterKondisiYayasan) return false;
      if (!q) return true;
      return (
        item.Nama_Barang.toLowerCase().includes(q) ||
        item.Kode_Barang.toLowerCase().includes(q) ||
        item.Lokasi.toLowerCase().includes(q) ||
        item.Penanggung_Jawab.toLowerCase().includes(q)
      );
    });
  }, [inventoriYayasanList, searchYayasan, filterKatYayasan, filterKondisiYayasan]);

  const totalNilaiAsetYayasan = useMemo(
    () =>
      inventoriYayasanList.reduce(
        (sum, item) => sum + (Number(item.Jumlah) || 0) * (Number(item.Nilai_Satuan) || 0),
        0
      ),
    [inventoriYayasanList]
  );

  const totalUnitYayasan = useMemo(
    () => inventoriYayasanList.reduce((sum, item) => sum + (Number(item.Jumlah) || 0), 0),
    [inventoriYayasanList]
  );

  const yayasanUnitSummary = useMemo(() => {
    let baik = 0;
    let perluPerbaikan = 0;
    let rusak = 0;
    let itemBaik = 0;
    let itemPerluPerbaikan = 0;
    let itemRusak = 0;
    for (const item of inventoriYayasanList) {
      const b = getUnitBreakdown(item, 'yayasan');
      baik += b.baik;
      perluPerbaikan += b.perluPerbaikan;
      rusak += b.rusak;
      if (b.baik > 0) itemBaik += 1;
      if (b.perluPerbaikan > 0) itemPerluPerbaikan += 1;
      if (b.rusak > 0) itemRusak += 1;
    }
    return { baik, perluPerbaikan, rusak, itemBaik, itemPerluPerbaikan, itemRusak };
  }, [inventoriYayasanList]);

  const filteredYayasanTinjau = useMemo(() => {
    const q = searchYayasan.trim().toLowerCase();
    return inventoriYayasanList.filter((item) => {
      if (filterKatYayasan !== 'ALL' && item.Kategori !== filterKatYayasan) return false;
      const b = getUnitBreakdown(item, 'yayasan');
      if (tinjauFilterYayasan === 'Baik' && b.baik === 0) return false;
      if (tinjauFilterYayasan === 'Perlu Perbaikan' && b.perluPerbaikan === 0) return false;
      if (tinjauFilterYayasan === 'Rusak' && b.rusak === 0) return false;
      if (!q) return true;
      return (
        item.Nama_Barang.toLowerCase().includes(q) ||
        item.Kode_Barang.toLowerCase().includes(q) ||
        item.Lokasi.toLowerCase().includes(q)
      );
    });
  }, [inventoriYayasanList, searchYayasan, filterKatYayasan, tinjauFilterYayasan]);

  const filteredDapur = useMemo(() => {
    const q = searchDapur.trim().toLowerCase();
    return inventoriDapurList.filter((item) => {
      if (filterDapurUnit !== 'ALL' && item.Dapur_SPPG !== filterDapurUnit) return false;
      if (filterKatDapur !== 'ALL' && item.Kategori !== filterKatDapur) return false;
      if (!q) return true;
      return (
        item.Nama_Barang.toLowerCase().includes(q) ||
        item.Kode_Barang.toLowerCase().includes(q) ||
        item.Dapur_SPPG.toLowerCase().includes(q)
      );
    });
  }, [inventoriDapurList, searchDapur, filterDapurUnit, filterKatDapur]);

  const totalNilaiAsetDapur = useMemo(
    () =>
      filteredDapur.reduce(
        (sum, item) => sum + (Number(item.Jumlah) || 0) * (Number(item.Nilai_Satuan) || 0),
        0
      ),
    [filteredDapur]
  );

  const stokMenipisDapurCount = useMemo(
    () =>
      filteredDapur.filter(
        (i) => i.Kondisi === 'Menipis' || i.Jumlah <= (Number(i.Stok_Minimum) || 0)
      ).length,
    [filteredDapur]
  );

  const dapurUnitSummary = useMemo(() => {
    let baik = 0;
    let perluPerbaikan = 0;
    let rusak = 0;
    let itemBaik = 0;
    let itemPerluPerbaikan = 0;
    let itemRusak = 0;
    for (const item of filteredDapur) {
      const b = getUnitBreakdown(item, 'dapur');
      baik += b.baik;
      perluPerbaikan += b.perluPerbaikan;
      rusak += b.rusak;
      if (b.baik > 0) itemBaik += 1;
      if (b.perluPerbaikan > 0) itemPerluPerbaikan += 1;
      if (b.rusak > 0) itemRusak += 1;
    }
    return { baik, perluPerbaikan, rusak, itemBaik, itemPerluPerbaikan, itemRusak };
  }, [filteredDapur]);

  const filteredDapurTinjau = useMemo(() => {
    return filteredDapur.filter((item) => {
      const b = getUnitBreakdown(item, 'dapur');
      if (tinjauFilterDapur === 'Baik' && b.baik === 0) return false;
      if (tinjauFilterDapur === 'Perlu Perbaikan' && b.perluPerbaikan === 0) return false;
      if (tinjauFilterDapur === 'Rusak' && b.rusak === 0) return false;
      return true;
    });
  }, [filteredDapur, tinjauFilterDapur]);

  return (
    <div className="space-y-6">
      {/* Sub-Menu Switcher Bar */}
      <div className="glass-panel rounded-2xl p-2 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sub menu Inventori"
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
            <span>Inventori Yayasan</span>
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
            <span>Inventori Dapur</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2">
          {activeSubTab === 'yayasan'
            ? 'Total nilai inventori yayasan tersinkron otomatis ke kalkulasi Aset Fisik di Keuangan Yayasan'
            : 'Stok peralatan masak, ompreng, pendingin & bahan habis pakai per unit Dapur SPPG'}
        </p>
      </div>

      {/* ================= SUB-MENU 1: INVENTORI YAYASAN ================= */}
      {activeSubTab === 'yayasan' && (
        <div className="space-y-6">
          {/* Action Toolbar: Kelola Inventory · Kelola Kategori · Tinjau Aset */}
          <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setYayasanModal({ open: true, editing: null })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Kelola Inventory</span>
              </button>

              <button
                type="button"
                onClick={() => setKategoriModalOpen('yayasan')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-white text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Tags className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Kelola Kategori</span>
              </button>

              <button
                type="button"
                aria-pressed={yayasanReviewMode}
                onClick={() => setYayasanReviewMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  yayasanReviewMode
                    ? 'bg-emerald-50 border-[#15803D] text-[#15803D]'
                    : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-800'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Tinjau Aset</span>
              </button>
            </div>

            {yayasanReviewMode && (
              <button
                type="button"
                onClick={() => setYayasanReviewMode(false)}
                className="text-xs font-semibold text-[#15803D] hover:underline px-2 whitespace-nowrap"
              >
                Kembali ke Daftar Inventori
              </button>
            )}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Total Nilai Aset Fisik Yayasan
                </span>
                <Package className="w-4 h-4 text-[#15803D]" />
              </div>
              <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                {formatRupiah(totalNilaiAsetYayasan)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Tersinkron otomatis ke Beranda Keuangan Yayasan
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Jenis &amp; Total Unit</span>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                {inventoriYayasanList.length}{' '}
                <span className="text-sm font-medium text-slate-500">
                  item ({totalUnitYayasan.toLocaleString('id-ID')} satuan)
                </span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {allYayasanCategories.length} kategori aset lembaga
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Rekap Kondisi Satuan</span>
              <p className="font-display text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
                <span className="text-emerald-600">{yayasanUnitSummary.baik.toLocaleString('id-ID')} Baik</span>
                <span className="text-slate-300 mx-1.5">·</span>
                <span className="text-amber-600">
                  {yayasanUnitSummary.perluPerbaikan.toLocaleString('id-ID')} Perbaikan
                </span>
                <span className="text-slate-300 mx-1.5">·</span>
                <span className="text-rose-600">{yayasanUnitSummary.rusak.toLocaleString('id-ID')} Rusak</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Audit kelayakan satuan aset yayasan</p>
            </div>
          </div>

          {/* VIEW A: TINJAU ASET YAYASAN */}
          {yayasanReviewMode ? (
            <div className="space-y-4">
              {/* Condition Filter Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setTinjauFilterYayasan('ALL')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterYayasan === 'ALL'
                      ? 'ring-2 ring-[#15803D] border-[#15803D]'
                      : 'hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Semua Kondisi</span>
                    <Layers className="w-4 h-4 text-slate-500" />
                  </div>
                  <p className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {totalUnitYayasan.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {inventoriYayasanList.length} jenis barang
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterYayasan('Baik')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterYayasan === 'Baik'
                      ? 'ring-2 ring-emerald-600 border-emerald-600'
                      : 'hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-700">Baik</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-emerald-600 mt-1 tabular-nums">
                    {yayasanUnitSummary.baik.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {yayasanUnitSummary.itemBaik} jenis barang layak pakai
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterYayasan('Perlu Perbaikan')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterYayasan === 'Perlu Perbaikan'
                      ? 'ring-2 ring-amber-600 border-amber-600'
                      : 'hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-700">Perlu Perbaikan</span>
                    <Wrench className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-amber-600 mt-1 tabular-nums">
                    {yayasanUnitSummary.perluPerbaikan.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {yayasanUnitSummary.itemPerluPerbaikan} jenis barang perlu servis
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterYayasan('Rusak')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterYayasan === 'Rusak'
                      ? 'ring-2 ring-rose-600 border-rose-600'
                      : 'hover:border-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-rose-700">Rusak</span>
                    <XCircle className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-rose-600 mt-1 tabular-nums">
                    {yayasanUnitSummary.rusak.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {yayasanUnitSummary.itemRusak} jenis barang rusak
                  </p>
                </button>
              </div>

              {/* Tinjau Aset Table */}
              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Tinjauan Kondisi Satuan Aset Yayasan ({filteredYayasanTinjau.length})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Klik Lihat Satuan untuk meninjau atau memperbarui kondisi tiap satuan barang
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchYayasan}
                        onChange={(e) => setSearchYayasan(e.target.value)}
                        placeholder="Cari kode, barang..."
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterKatYayasan}
                      onChange={(e) => setFilterKatYayasan(e.target.value)}
                      aria-label="Filter kategori tinjau aset yayasan"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Kategori</option>
                      {allYayasanCategories.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Kode &amp; Nama Aset</th>
                        <th className="py-3 px-4">Kategori</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4 text-right text-emerald-700">Baik</th>
                        <th className="py-3 px-4 text-right text-amber-700">Perlu Perbaikan</th>
                        <th className="py-3 px-4 text-right text-rose-700">Rusak</th>
                        <th className="py-3 px-4 text-right">Rincian Satuan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredYayasanTinjau.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            Tidak ada aset yayasan pada filter kondisi ini.
                          </td>
                        </tr>
                      ) : (
                        filteredYayasanTinjau.map((item) => {
                          const b = getUnitBreakdown(item, 'yayasan');
                          return (
                            <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                              <td className="py-3 px-4">
                                <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
                                  {item.Kode_Barang}
                                </p>
                                <p className="font-semibold text-slate-900">{item.Nama_Barang}</p>
                                <p className="text-[11px] text-slate-400">{item.Lokasi}</p>
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                                {item.Kategori}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                {item.Jumlah.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                                {b.baik.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600 tabular-nums whitespace-nowrap">
                                {b.perluPerbaikan.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-rose-600 tabular-nums whitespace-nowrap">
                                {b.rusak.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setLihatSatuanTarget({ kind: 'yayasan', item })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#15803D] hover:bg-emerald-50 text-xs font-semibold text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Satuan</span>
                                </button>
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
          ) : (
            /* VIEW B: DAFTAR INVENTORI YAYASAN */
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                    Daftar Inventori Yayasan ({filteredYayasan.length})
                  </h3>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchYayasan}
                      onChange={(e) => setSearchYayasan(e.target.value)}
                      placeholder="Cari kode, barang, lokasi..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <select
                    value={filterKatYayasan}
                    onChange={(e) => setFilterKatYayasan(e.target.value)}
                    aria-label="Filter kategori inventori yayasan"
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="ALL">Semua Kategori</option>
                    {allYayasanCategories.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterKondisiYayasan}
                    onChange={(e) =>
                      setFilterKondisiYayasan(
                        e.target.value as 'ALL' | InventoriYayasan['Kondisi']
                      )
                    }
                    aria-label="Filter kondisi inventori yayasan"
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="ALL">Semua Kondisi</option>
                    <option value="Baik">Baik</option>
                    <option value="Perlu Perawatan">Perlu Perawatan</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <ExportMenuButton
                    filenameBase="inventori_yayasan_cahaya_wirabangsa"
                    title="Inventori Aset Yayasan Cahaya Wirabangsa"
                    subtitle={`${filteredYayasan.length} item · Total ${formatRupiah(totalNilaiAsetYayasan)}`}
                    sheetName="Inventori Yayasan"
                    buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                    getRows={() =>
                      filteredYayasan.map((i) => ({
                        Kode_Barang: i.Kode_Barang,
                        Nama_Barang: i.Nama_Barang,
                        Kategori: i.Kategori,
                        Jumlah: i.Jumlah,
                        Satuan: i.Satuan,
                        Nilai_Satuan_Rp: i.Nilai_Satuan,
                        Total_Nilai_Rp: i.Jumlah * i.Nilai_Satuan,
                        Kondisi: i.Kondisi,
                        Lokasi: i.Lokasi,
                        Penanggung_Jawab: i.Penanggung_Jawab,
                        Tanggal_Perolehan: i.Tanggal_Perolehan,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4">Kode &amp; Nama Aset</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Jumlah</th>
                      <th className="py-3 px-4 text-right">Nilai Satuan</th>
                      <th className="py-3 px-4 text-right">Total Nilai</th>
                      <th className="py-3 px-4">Lokasi &amp; PJ</th>
                      <th className="py-3 px-4">Kondisi</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredYayasan.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Belum ada data inventori yayasan yang cocok.
                        </td>
                      </tr>
                    ) : (
                      filteredYayasan.map((item) => {
                        const totalVal =
                          (Number(item.Jumlah) || 0) * (Number(item.Nilai_Satuan) || 0);
                        return (
                          <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
                                {item.Kode_Barang}
                              </p>
                              <p className="font-semibold text-slate-900">{item.Nama_Barang}</p>
                              {item.Catatan && (
                                <p className="text-[11px] text-slate-400 line-clamp-1">
                                  {item.Catatan}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                              {item.Kategori}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                              {item.Jumlah.toLocaleString('id-ID')} {item.Satuan}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                              {formatRupiah(item.Nilai_Satuan)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatRupiah(totalVal)}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-800">{item.Lokasi}</p>
                              <p className="text-[11px] text-slate-400">{item.Penanggung_Jawab}</p>
                            </td>
                            <td className="py-3 px-4 font-semibold whitespace-nowrap">
                              <span
                                className={
                                  item.Kondisi === 'Baik'
                                    ? 'text-emerald-600'
                                    : item.Kondisi === 'Perlu Perawatan'
                                      ? 'text-amber-600'
                                      : 'text-rose-600'
                                }
                              >
                                {item.Kondisi}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setLihatSatuanTarget({ kind: 'yayasan', item })}
                                  title={`Lihat satuan ${item.Nama_Barang}`}
                                  aria-label={`Lihat satuan ${item.Nama_Barang}`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => setYayasanModal({ open: true, editing: item })}
                                    title={`Edit ${item.Nama_Barang}`}
                                    aria-label={`Edit ${item.Nama_Barang}`}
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
                                        title: 'Hapus Aset Inventori Yayasan',
                                        message: `Hapus "${item.Nama_Barang}" dari inventori yayasan?`,
                                        confirmLabel: 'Hapus',
                                      });
                                      if (ok) onDeleteInventoriYayasan(item.ID);
                                    }}
                                    title={`Hapus ${item.Nama_Barang}`}
                                    aria-label={`Hapus ${item.Nama_Barang}`}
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
          )}

          <InventoriYayasanModal
            isOpen={yayasanModal.open}
            item={yayasanModal.editing}
            categories={allYayasanCategories}
            onClose={() => setYayasanModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveInventoriYayasan(payload);
              setYayasanModal({ open: false, editing: null });
            }}
          />
        </div>
      )}

      {/* ================= SUB-MENU 2: INVENTORI DAPUR ================= */}
      {activeSubTab === 'dapur' && (
        <div className="space-y-6">
          {/* Action Toolbar: Kelola Inventory · Kelola Kategori · Tinjau Aset */}
          <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDapurModal({ open: true, editing: null })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Kelola Inventory</span>
              </button>

              <button
                type="button"
                onClick={() => setKategoriModalOpen('dapur')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-white text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Tags className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Kelola Kategori</span>
              </button>

              <button
                type="button"
                aria-pressed={dapurReviewMode}
                onClick={() => setDapurReviewMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  dapurReviewMode
                    ? 'bg-emerald-50 border-[#15803D] text-[#15803D]'
                    : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-800'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Tinjau Aset</span>
              </button>
            </div>

            {dapurReviewMode && (
              <button
                type="button"
                onClick={() => setDapurReviewMode(false)}
                className="text-xs font-semibold text-[#15803D] hover:underline px-2 whitespace-nowrap"
              >
                Kembali ke Daftar Inventori
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">
                Total Nilai Perlengkapan Dapur
              </span>
              <p className="font-display text-2xl font-bold text-[#15803D] mt-1.5 tabular-nums">
                {formatRupiah(totalNilaiAsetDapur)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Berdasarkan unit dapur tersaring</p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">Item Terdaftar</span>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                {filteredDapur.length}{' '}
                <span className="text-sm font-medium text-slate-500">jenis barang</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {allDapurCategories.length} kategori perlengkapan dapur
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-500">
                {dapurReviewMode ? 'Rekap Kondisi Satuan' : 'Peringatan Stok'}
              </span>
              {dapurReviewMode ? (
                <>
                  <p className="font-display text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    <span className="text-emerald-600">
                      {dapurUnitSummary.baik.toLocaleString('id-ID')} Baik
                    </span>
                    <span className="text-slate-300 mx-1.5">·</span>
                    <span className="text-amber-600">
                      {dapurUnitSummary.perluPerbaikan.toLocaleString('id-ID')} Perbaikan
                    </span>
                    <span className="text-slate-300 mx-1.5">·</span>
                    <span className="text-rose-600">
                      {dapurUnitSummary.rusak.toLocaleString('id-ID')} Rusak
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Audit kelayakan satuan dapur</p>
                </>
              ) : (
                <>
                  <p
                    className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${
                      stokMenipisDapurCount > 0 ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {stokMenipisDapurCount} item
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {stokMenipisDapurCount > 0
                      ? 'Perlu restok / perhatian dapur'
                      : 'Semua stok memenuhi batas minimum'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* VIEW A: TINJAU ASET DAPUR */}
          {dapurReviewMode ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setTinjauFilterDapur('ALL')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterDapur === 'ALL'
                      ? 'ring-2 ring-[#15803D] border-[#15803D]'
                      : 'hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Semua Kondisi</span>
                    <Layers className="w-4 h-4 text-slate-500" />
                  </div>
                  <p className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {(
                      dapurUnitSummary.baik +
                      dapurUnitSummary.perluPerbaikan +
                      dapurUnitSummary.rusak
                    ).toLocaleString('id-ID')}{' '}
                    satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {filteredDapur.length} jenis barang
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterDapur('Baik')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterDapur === 'Baik'
                      ? 'ring-2 ring-emerald-600 border-emerald-600'
                      : 'hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-700">Baik</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-emerald-600 mt-1 tabular-nums">
                    {dapurUnitSummary.baik.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {dapurUnitSummary.itemBaik} jenis barang siap pakai
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterDapur('Perlu Perbaikan')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterDapur === 'Perlu Perbaikan'
                      ? 'ring-2 ring-amber-600 border-amber-600'
                      : 'hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-700">Perlu Perbaikan</span>
                    <Wrench className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-amber-600 mt-1 tabular-nums">
                    {dapurUnitSummary.perluPerbaikan.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {dapurUnitSummary.itemPerluPerbaikan} jenis barang perlu perbaikan/restok
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTinjauFilterDapur('Rusak')}
                  className={`glass-panel rounded-2xl p-4 text-left transition-all ${
                    tinjauFilterDapur === 'Rusak'
                      ? 'ring-2 ring-rose-600 border-rose-600'
                      : 'hover:border-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-rose-700">Rusak</span>
                    <XCircle className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="font-display text-xl font-bold text-rose-600 mt-1 tabular-nums">
                    {dapurUnitSummary.rusak.toLocaleString('id-ID')} satuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {dapurUnitSummary.itemRusak} jenis barang rusak
                  </p>
                </button>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Tinjauan Kondisi Satuan Barang Dapur ({filteredDapurTinjau.length})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Klik Lihat Satuan untuk meninjau rincian kondisi tiap satuan barang dapur
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchDapur}
                        onChange={(e) => setSearchDapur(e.target.value)}
                        placeholder="Cari barang / kode..."
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <select
                      value={filterDapurUnit}
                      onChange={(e) => setFilterDapurUnit(e.target.value)}
                      aria-label="Filter dapur SPPG tinjau aset"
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
                      value={filterKatDapur}
                      onChange={(e) => setFilterKatDapur(e.target.value)}
                      aria-label="Filter kategori tinjau aset dapur"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="ALL">Semua Kategori</option>
                      {allDapurCategories.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">Kode &amp; Nama Barang</th>
                        <th className="py-3 px-4">Dapur SPPG</th>
                        <th className="py-3 px-4">Kategori</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4 text-right text-emerald-700">Baik</th>
                        <th className="py-3 px-4 text-right text-amber-700">Perlu Perbaikan</th>
                        <th className="py-3 px-4 text-right text-rose-700">Rusak</th>
                        <th className="py-3 px-4 text-right">Rincian Satuan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredDapurTinjau.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-400">
                            Tidak ada barang dapur pada filter kondisi ini.
                          </td>
                        </tr>
                      ) : (
                        filteredDapurTinjau.map((item) => {
                          const b = getUnitBreakdown(item, 'dapur');
                          return (
                            <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                              <td className="py-3 px-4">
                                <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
                                  {item.Kode_Barang}
                                </p>
                                <p className="font-semibold text-slate-900">{item.Nama_Barang}</p>
                              </td>
                              <td className="py-3 px-4 font-semibold text-[#15803D] whitespace-nowrap">
                                {item.Dapur_SPPG}
                              </td>
                              <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                {item.Kategori}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                {item.Jumlah.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                                {b.baik.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600 tabular-nums whitespace-nowrap">
                                {b.perluPerbaikan.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-rose-600 tabular-nums whitespace-nowrap">
                                {b.rusak.toLocaleString('id-ID')} {item.Satuan}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setLihatSatuanTarget({ kind: 'dapur', item })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#15803D] hover:bg-emerald-50 text-xs font-semibold text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Satuan</span>
                                </button>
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
          ) : (
            /* VIEW B: DAFTAR INVENTORI DAPUR */
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-display font-bold text-slate-900 text-sm mr-2">
                    Inventori Unit Dapur SPPG ({filteredDapur.length})
                  </h3>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchDapur}
                      onChange={(e) => setSearchDapur(e.target.value)}
                      placeholder="Cari barang / kode..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <select
                    value={filterDapurUnit}
                    onChange={(e) => setFilterDapurUnit(e.target.value)}
                    aria-label="Filter dapur SPPG"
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
                    value={filterKatDapur}
                    onChange={(e) => setFilterKatDapur(e.target.value)}
                    aria-label="Filter kategori inventori dapur"
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="ALL">Semua Kategori</option>
                    {allDapurCategories.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <ExportMenuButton
                    filenameBase="inventori_dapur_sppg_cahaya_wirabangsa"
                    title="Inventori Unit Dapur SPPG"
                    subtitle={`${filteredDapur.length} item tersaring`}
                    sheetName="Inventori Dapur"
                    buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                    getRows={() =>
                      filteredDapur.map((i) => ({
                        Kode_Barang: i.Kode_Barang,
                        Dapur_SPPG: i.Dapur_SPPG,
                        Nama_Barang: i.Nama_Barang,
                        Kategori: i.Kategori,
                        Jumlah: i.Jumlah,
                        Stok_Minimum: i.Stok_Minimum,
                        Satuan: i.Satuan,
                        Nilai_Satuan_Rp: i.Nilai_Satuan,
                        Total_Nilai_Rp: i.Jumlah * i.Nilai_Satuan,
                        Kondisi: i.Kondisi,
                        Tanggal_Update: i.Tanggal_Update,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4">Kode &amp; Nama Barang</th>
                      <th className="py-3 px-4">Dapur SPPG</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Stok / Min.</th>
                      <th className="py-3 px-4 text-right">Total Nilai</th>
                      <th className="py-3 px-4">Status / Kondisi</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredDapur.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          Belum ada data inventori dapur yang cocok.
                        </td>
                      </tr>
                    ) : (
                      filteredDapur.map((item) => {
                        const totalVal =
                          (Number(item.Jumlah) || 0) * (Number(item.Nilai_Satuan) || 0);
                        const isLow = item.Jumlah <= (Number(item.Stok_Minimum) || 0);
                        return (
                          <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
                                {item.Kode_Barang}
                              </p>
                              <p className="font-semibold text-slate-900">{item.Nama_Barang}</p>
                              {item.Catatan && (
                                <p className="text-[11px] text-slate-400 line-clamp-1">
                                  {item.Catatan}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#15803D] whitespace-nowrap">
                              {item.Dapur_SPPG}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                              {item.Kategori}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                              <span
                                className={`font-bold ${
                                  isLow ? 'text-amber-700' : 'text-slate-900'
                                }`}
                              >
                                {item.Jumlah.toLocaleString('id-ID')} {item.Satuan}
                              </span>
                              <span className="block text-[11px] text-slate-400">
                                Min: {item.Stok_Minimum.toLocaleString('id-ID')}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatRupiah(totalVal)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  item.Kondisi === 'Tersedia' && !isLow
                                    ? 'text-emerald-600'
                                    : item.Kondisi === 'Rusak'
                                      ? 'text-rose-600'
                                      : 'text-amber-600'
                                }`}
                              >
                                {(isLow || item.Kondisi !== 'Tersedia') && (
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                )}
                                <span>{item.Kondisi}</span>
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setLihatSatuanTarget({ kind: 'dapur', item })}
                                  title={`Lihat satuan ${item.Nama_Barang}`}
                                  aria-label={`Lihat satuan ${item.Nama_Barang}`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => setDapurModal({ open: true, editing: item })}
                                    title={`Edit ${item.Nama_Barang}`}
                                    aria-label={`Edit ${item.Nama_Barang}`}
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
                                        title: 'Hapus Barang Inventori Dapur',
                                        message: `Hapus "${item.Nama_Barang}" dari ${item.Dapur_SPPG}?`,
                                        confirmLabel: 'Hapus',
                                      });
                                      if (ok) onDeleteInventoriDapur(item.ID);
                                    }}
                                    title={`Hapus ${item.Nama_Barang}`}
                                    aria-label={`Hapus ${item.Nama_Barang}`}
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
          )}

          <InventoriDapurModal
            isOpen={dapurModal.open}
            item={dapurModal.editing}
            dapurList={dapurList}
            categories={allDapurCategories}
            onClose={() => setDapurModal({ open: false, editing: null })}
            onSave={(payload) => {
              onSaveInventoriDapur(payload);
              setDapurModal({ open: false, editing: null });
            }}
          />
        </div>
      )}

      {/* ================= MODAL: KELOLA KATEGORI ================= */}
      {kategoriModalOpen && (
        <KelolaKategoriModal
          mode={kategoriModalOpen}
          categories={kategoriModalOpen === 'yayasan' ? allYayasanCategories : allDapurCategories}
          items={kategoriModalOpen === 'yayasan' ? inventoriYayasanList : inventoriDapurList}
          canEdit={canEdit}
          canDelete={canDelete}
          onClose={() => setKategoriModalOpen(null)}
          onUpdateCategories={(nextCats, renameFromTo) => {
            if (kategoriModalOpen === 'yayasan') {
              onUpdateKategoriYayasan(nextCats, renameFromTo);
            } else {
              onUpdateKategoriDapur(nextCats, renameFromTo);
            }
          }}
          onBatchAssignItems={(updates) => {
            if (kategoriModalOpen === 'yayasan') {
              onBatchAssignKategoriYayasan(updates);
            } else {
              onBatchAssignKategoriDapur(updates);
            }
          }}
        />
      )}

      {/* ================= MODAL: LIHAT SATUAN BARANG ================= */}
      {lihatSatuanTarget && (
        <LihatSatuanModal
          target={lihatSatuanTarget}
          canEdit={canEdit}
          onClose={() => setLihatSatuanTarget(null)}
          onSaveYayasan={(updated) => {
            onSaveInventoriYayasan(updated);
            setLihatSatuanTarget(null);
          }}
          onSaveDapur={(updated) => {
            onSaveInventoriDapur(updated);
            setLihatSatuanTarget(null);
          }}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * MODAL 1: KELOLA KATEGORI INVENTORI (YAYASAN & DAPUR)
 * ============================================================================ */
function KelolaKategoriModal({
  mode,
  categories,
  items,
  canEdit,
  canDelete,
  onClose,
  onUpdateCategories,
  onBatchAssignItems,
}: {
  mode: 'yayasan' | 'dapur';
  categories: string[];
  items: Array<InventoriYayasan | InventoriDapur>;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onUpdateCategories: (
    nextCategories: string[],
    renameFromTo?: { from: string; to: string }
  ) => void;
  onBatchAssignItems: (updates: Record<string, string>) => void;
}) {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'kategori' | 'barang'>('kategori');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');

  // Assign items state
  const [searchItem, setSearchItem] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [batchCategory, setBatchCategory] = useState<string>(categories[0] || 'Lainnya');
  const [draftAssignments, setDraftAssignments] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!categories.includes(batchCategory)) {
      setBatchCategory(categories[0] || 'Lainnya');
    }
  }, [categories, batchCategory]);

  const categoryStats = useMemo(() => {
    return categories.map((cat) => {
      const matching = items.filter((i) => i.Kategori === cat);
      const totalUnits = matching.reduce((s, i) => s + (Number(i.Jumlah) || 0), 0);
      const totalValue = matching.reduce(
        (s, i) => s + (Number(i.Jumlah) || 0) * (Number(i.Nilai_Satuan) || 0),
        0
      );
      return { name: cat, itemCount: matching.length, totalUnits, totalValue };
    });
  }, [categories, items]);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg('Nama kategori sudah terdaftar.');
      return;
    }
    onUpdateCategories([...categories, trimmed]);
    setNewCategoryName('');
  };

  const handleSaveRename = (oldName: string) => {
    setErrorMsg('');
    const trimmed = editingCatValue.trim();
    if (!trimmed) return;
    if (
      trimmed.toLowerCase() !== oldName.toLowerCase() &&
      categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())
    ) {
      setErrorMsg('Nama kategori tujuan sudah ada.');
      return;
    }
    const nextCats = categories.map((c) => (c === oldName ? trimmed : c));
    onUpdateCategories(nextCats, oldName !== trimmed ? { from: oldName, to: trimmed } : undefined);
    setEditingCat(null);
    setEditingCatValue('');
  };

  const handleDeleteCategory = async (catName: string) => {
    if (catName === 'Lainnya') return;
    const count = items.filter((i) => i.Kategori === catName).length;
    const ok = await confirm({
      title: 'Hapus Kategori Inventori',
      message:
        count > 0
          ? `Hapus kategori "${catName}"? ${count} barang di dalamnya akan dipindahkan ke kategori "Lainnya".`
          : `Hapus kategori "${catName}"?`,
      confirmLabel: 'Hapus',
    });
    if (!ok) return;
    const nextCats = categories.filter((c) => c !== catName);
    if (!nextCats.includes('Lainnya')) nextCats.push('Lainnya');
    onUpdateCategories(nextCats, count > 0 ? { from: catName, to: 'Lainnya' } : undefined);
  };

  const filteredItems = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    return items.filter((item) => {
      const currentCat = draftAssignments[item.ID] || item.Kategori;
      if (filterCat !== 'ALL' && currentCat !== filterCat) return false;
      if (!q) return true;
      return (
        item.Nama_Barang.toLowerCase().includes(q) || item.Kode_Barang.toLowerCase().includes(q)
      );
    });
  }, [items, searchItem, filterCat, draftAssignments]);

  const selectedCount = useMemo(
    () => Object.values(selectedIds).filter(Boolean).length,
    [selectedIds]
  );

  const pendingChangesCount = useMemo(
    () =>
      items.filter((i) => draftAssignments[i.ID] && draftAssignments[i.ID] !== i.Kategori).length,
    [items, draftAssignments]
  );

  const handleApplyBatchToDraft = () => {
    const next = { ...draftAssignments };
    for (const [id, checked] of Object.entries(selectedIds)) {
      if (checked) next[id] = batchCategory;
    }
    setDraftAssignments(next);
    setSelectedIds({});
  };

  const handleCommitAssignments = () => {
    const updates: Record<string, string> = {};
    for (const item of items) {
      const nextCat = draftAssignments[item.ID];
      if (nextCat && nextCat !== item.Kategori) {
        updates[item.ID] = nextCat;
      }
    }
    if (Object.keys(updates).length > 0) {
      onBatchAssignItems(updates);
    }
    onClose();
  };

  const inputCls =
    'bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Kelola Kategori · {mode === 'yayasan' ? 'Inventori Yayasan' : 'Inventori Dapur'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambah, ubah nama kategori, atau kategorikan ulang jenis barang inventori
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs inside modal */}
        <div className="mt-4 inline-flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl self-start shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('kategori')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'kategori'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Kategori ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('barang')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'barang'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kategorikan Jenis Barang ({items.length})
          </button>
        </div>

        {/* TAB 1: MANAGE CATEGORY LIST */}
        {activeTab === 'kategori' && (
          <div className="mt-4 space-y-4 overflow-y-auto column-scroll pr-1 flex-1">
            {canEdit && (
              <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Tambah nama kategori baru (contoh: Generator & Listrik)..."
                  className={`${inputCls} flex-1 min-w-[220px]`}
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Kategori</span>
                </button>
              </form>
            )}

            {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 px-4">Nama Kategori</th>
                    <th className="py-2.5 px-4 text-right">Jenis Barang</th>
                    <th className="py-2.5 px-4 text-right">Total Satuan</th>
                    <th className="py-2.5 px-4 text-right">Total Nilai</th>
                    {(canEdit || canDelete) && <th className="py-2.5 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {categoryStats.map((cat) => (
                    <tr key={cat.name} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        {editingCat === cat.name ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editingCatValue}
                              onChange={(e) => setEditingCatValue(e.target.value)}
                              className={`${inputCls} py-1 px-2.5`}
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRename(cat.name)}
                              className="px-2.5 py-1 rounded-lg bg-[#15803D] text-white text-[11px] font-semibold"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCat(null)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          cat.name
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {cat.itemCount}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {cat.totalUnits.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatRupiah(cat.totalValue)}
                      </td>
                      {(canEdit || canDelete) && (
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            {canEdit && cat.name !== 'Lainnya' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCat(cat.name);
                                  setEditingCatValue(cat.name);
                                }}
                                title={`Ubah nama ${cat.name}`}
                                aria-label={`Ubah nama ${cat.name}`}
                                className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && cat.name !== 'Lainnya' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.name)}
                                title={`Hapus kategori ${cat.name}`}
                                aria-label={`Hapus kategori ${cat.name}`}
                                className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ASSIGN ITEMS TO CATEGORIES */}
        {activeTab === 'barang' && (
          <div className="mt-4 space-y-3 overflow-y-auto column-scroll pr-1 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchItem}
                    onChange={(e) => setSearchItem(e.target.value)}
                    placeholder="Cari kode / nama barang..."
                    className={`${inputCls} pl-8 py-1.5`}
                  />
                </div>
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className={`${inputCls} py-1.5`}
                >
                  <option value="ALL">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {canEdit && selectedCount > 0 && (
                <div className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-200 px-3 py-1.5 rounded-xl">
                  <span className="text-[11px] font-semibold text-[#15803D]">
                    {selectedCount} dipilih →
                  </span>
                  <select
                    value={batchCategory}
                    onChange={(e) => setBatchCategory(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleApplyBatchToDraft}
                    className="px-2.5 py-1 rounded-lg bg-[#15803D] text-white text-[11px] font-semibold"
                  >
                    Terapkan
                  </button>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    {canEdit && (
                      <th className="py-2.5 px-3 w-8">
                        <input
                          type="checkbox"
                          aria-label="Pilih semua barang"
                          checked={
                            filteredItems.length > 0 &&
                            filteredItems.every((i) => Boolean(selectedIds[i.ID]))
                          }
                          onChange={(e) => {
                            const checked = e.target.checked;
                            const next: Record<string, boolean> = { ...selectedIds };
                            for (const i of filteredItems) next[i.ID] = checked;
                            setSelectedIds(next);
                          }}
                        />
                      </th>
                    )}
                    <th className="py-2.5 px-3">Kode &amp; Nama Barang</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                    <th className="py-2.5 px-3">Kategori Barang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={canEdit ? 4 : 3} className="py-6 text-center text-slate-400">
                        Tidak ada barang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const currentCategory = draftAssignments[item.ID] || item.Kategori;
                      const changed = currentCategory !== item.Kategori;
                      return (
                        <tr key={item.ID} className="hover:bg-slate-50/70">
                          {canEdit && (
                            <td className="py-2.5 px-3">
                              <input
                                type="checkbox"
                                aria-label={`Pilih ${item.Nama_Barang}`}
                                checked={Boolean(selectedIds[item.ID])}
                                onChange={(e) =>
                                  setSelectedIds((prev) => ({
                                    ...prev,
                                    [item.ID]: e.target.checked,
                                  }))
                                }
                              />
                            </td>
                          )}
                          <td className="py-2.5 px-3">
                            <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
                              {item.Kode_Barang}
                            </p>
                            <p className="font-semibold text-slate-900">{item.Nama_Barang}</p>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {item.Jumlah.toLocaleString('id-ID')} {item.Satuan}
                          </td>
                          <td className="py-2.5 px-3">
                            {canEdit ? (
                              <div className="flex items-center gap-2">
                                <select
                                  value={currentCategory}
                                  onChange={(e) =>
                                    setDraftAssignments((prev) => ({
                                      ...prev,
                                      [item.ID]: e.target.value,
                                    }))
                                  }
                                  aria-label={`Kategori untuk ${item.Nama_Barang}`}
                                  className={`${inputCls} py-1.5 w-full ${
                                    changed ? 'border-[#15803D] bg-emerald-50/40' : ''
                                  }`}
                                >
                                  {categories.map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <span className="font-medium text-slate-700">{currentCategory}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs text-slate-500">
            {pendingChangesCount > 0
              ? `${pendingChangesCount} barang siap diperbarui kategorinya`
              : 'Kategori tersinkron ke filter & formulir barang'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Tutup
            </button>
            {activeTab === 'barang' && canEdit && pendingChangesCount > 0 && (
              <button
                type="button"
                onClick={handleCommitAssignments}
                className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
              >
                Simpan Pengkategorian
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODAL 2: LIHAT SATUAN BARANG (PER-UNIT CONDITION INSPECTION)
 * ============================================================================ */
function LihatSatuanModal({
  target,
  canEdit,
  onClose,
  onSaveYayasan,
  onSaveDapur,
}: {
  target:
    | { kind: 'yayasan'; item: InventoriYayasan }
    | { kind: 'dapur'; item: InventoriDapur };
  canEdit: boolean;
  onClose: () => void;
  onSaveYayasan: (record: Omit<InventoriYayasan, 'ID'> & { ID?: string }) => void;
  onSaveDapur: (record: Omit<InventoriDapur, 'ID'> & { ID?: string }) => void;
}) {
  const { kind, item } = target;
  const totalJumlah = Math.max(0, Math.floor(Number(item.Jumlah) || 0));

  const initialParsed = useMemo(() => {
    const rawRekap = getUnitBreakdown(item, kind);
    const overrides: Record<number, { kondisi: UnitKondisi; catatan?: string }> = {};
    if (item.Rincian_Unit && item.Rincian_Unit.length > 0) {
      item.Rincian_Unit.forEach((u, idx) => {
        const match = u.id.match(/^unit-(\d+)$/);
        const index = match ? Number(match[1]) : idx;
        if (index >= 0 && index < totalJumlah) {
          overrides[index] = { kondisi: u.kondisi, catatan: u.catatan || '' };
        }
      });
    }

    // Reverse-adjust base rekap when sparse Rincian_Unit overrides were saved on >120 items
    const baseRekap: InventoriKondisiRekap = { ...rawRekap };
    if (totalJumlah > 120 && Object.keys(overrides).length > 0) {
      const sortedEntries = Object.entries(overrides)
        .map(([k, v]) => [Number(k), v] as const)
        .sort((a, b) => a[0] - b[0]);

      for (const [idx, ov] of sortedEntries) {
        const curBase: UnitKondisi =
          idx < baseRekap.baik
            ? 'Baik'
            : idx < baseRekap.baik + baseRekap.perluPerbaikan
              ? 'Perlu Perbaikan'
              : 'Rusak';
        if (curBase !== ov.kondisi) {
          if (ov.kondisi === 'Baik' && baseRekap.baik > 0) baseRekap.baik -= 1;
          else if (ov.kondisi === 'Perlu Perbaikan' && baseRekap.perluPerbaikan > 0)
            baseRekap.perluPerbaikan -= 1;
          else if (ov.kondisi === 'Rusak' && baseRekap.rusak > 0) baseRekap.rusak -= 1;

          if (curBase === 'Baik') baseRekap.baik += 1;
          else if (curBase === 'Perlu Perbaikan') baseRekap.perluPerbaikan += 1;
          else baseRekap.rusak += 1;
        }
      }
    }

    return { baseRekap, overrides };
  }, [item, kind, totalJumlah]);

  const [rekap, setRekap] = useState<InventoriKondisiRekap>(initialParsed.baseRekap);
  const [unitOverrides, setUnitOverrides] = useState<
    Record<number, { kondisi: UnitKondisi; catatan?: string }>
  >(initialParsed.overrides);

  const [filterKondisi, setFilterKondisi] = useState<TinjauFilter>('ALL');
  const [searchUnit, setSearchUnit] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  // Determine default condition for index i based on rekap counts
  const getBaseConditionAt = (idx: number, curRekap: InventoriKondisiRekap): UnitKondisi => {
    if (idx < curRekap.baik) return 'Baik';
    if (idx < curRekap.baik + curRekap.perluPerbaikan) return 'Perlu Perbaikan';
    return 'Rusak';
  };

  // For small/medium quantities (<= 500), keep overrides synchronized on individual edits
  // and recompute rekap cleanly whenever overrides change via individual unit toggle
  const getUnitAt = (idx: number): InventoriUnitDetail => {
    const override = unitOverrides[idx];
    const kondisi = override ? override.kondisi : getBaseConditionAt(idx, rekap);
    return {
      id: `unit-${idx}`,
      kodeUnit: `${item.Kode_Barang}-${String(idx + 1).padStart(
        totalJumlah >= 1000 ? 4 : totalJumlah >= 100 ? 3 : 2,
        '0'
      )}`,
      kondisi,
      catatan: override?.catatan || '',
    };
  };

  const effectiveRekap = useMemo<InventoriKondisiRekap>(() => {
    if (totalJumlah === 0) return { baik: 0, perluPerbaikan: 0, rusak: 0 };
    // Count based on base ranges adjusted by explicit overrides
    let baik = rekap.baik;
    let perluPerbaikan = rekap.perluPerbaikan;
    let rusak = rekap.rusak;
    for (const [idxStr, ov] of Object.entries(unitOverrides)) {
      const idx = Number(idxStr);
      if (idx < 0 || idx >= totalJumlah) continue;
      const base = getBaseConditionAt(idx, rekap);
      if (ov.kondisi !== base) {
        if (base === 'Baik') baik -= 1;
        else if (base === 'Perlu Perbaikan') perluPerbaikan -= 1;
        else rusak -= 1;

        if (ov.kondisi === 'Baik') baik += 1;
        else if (ov.kondisi === 'Perlu Perbaikan') perluPerbaikan += 1;
        else rusak += 1;
      }
    }
    return {
      baik: Math.max(0, baik),
      perluPerbaikan: Math.max(0, perluPerbaikan),
      rusak: Math.max(0, rusak),
    };
  }, [rekap, unitOverrides, totalJumlah]);

  const handleBatchDistribution = (field: keyof InventoriKondisiRekap, rawVal: string) => {
    const val = Math.max(0, Math.min(totalJumlah, Math.floor(Number(rawVal) || 0)));
    setUnitOverrides({});
    setRekap((prev) => {
      if (field === 'baik') {
        const rem = totalJumlah - val;
        const pp = Math.min(prev.perluPerbaikan, rem);
        const r = Math.max(0, rem - pp);
        return { baik: val, perluPerbaikan: pp, rusak: r };
      }
      if (field === 'perluPerbaikan') {
        const rem = totalJumlah - val;
        const b = Math.min(prev.baik, rem);
        const r = Math.max(0, rem - b);
        return { baik: b, perluPerbaikan: val, rusak: r };
      }
      const rem = totalJumlah - val;
      const b = Math.min(prev.baik, rem);
      const pp = Math.max(0, rem - b);
      return { baik: b, perluPerbaikan: pp, rusak: val };
    });
    setPage(1);
  };

  const matchingIndices = useMemo(() => {
    const q = searchUnit.trim().toLowerCase();
    const list: number[] = [];
    const pad = totalJumlah >= 1000 ? 4 : totalJumlah >= 100 ? 3 : 2;
    for (let i = 0; i < totalJumlah; i++) {
      const ov = unitOverrides[i];
      const kondisi = ov ? ov.kondisi : getBaseConditionAt(i, rekap);
      if (filterKondisi !== 'ALL' && kondisi !== filterKondisi) continue;
      if (q) {
        const kode = `${item.Kode_Barang}-${String(i + 1).padStart(pad, '0')}`.toLowerCase();
        const numLabel = `#${i + 1}`;
        const note = (ov?.catatan || '').toLowerCase();
        if (!kode.includes(q) && !numLabel.includes(q) && !note.includes(q)) continue;
      }
      list.push(i);
    }
    return list;
  }, [totalJumlah, unitOverrides, rekap, filterKondisi, searchUnit, item.Kode_Barang]);

  const totalPages = Math.max(1, Math.ceil(matchingIndices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageIndices = matchingIndices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSave = () => {
    // Build compact Rincian_Unit: store full list up to 120 units, or overrides+noted units above 120
    const rincian: InventoriUnitDetail[] = [];
    if (totalJumlah <= 120) {
      for (let i = 0; i < totalJumlah; i++) {
        rincian.push(getUnitAt(i));
      }
    } else {
      for (const [idxStr, ov] of Object.entries(unitOverrides)) {
        const idx = Number(idxStr);
        if (idx >= 0 && idx < totalJumlah) {
          rincian.push({
            ...getUnitAt(idx),
            kondisi: ov.kondisi,
            catatan: ov.catatan,
          });
        }
      }
    }

    if (kind === 'yayasan') {
      const nextKondisi = deriveYayasanOverallKondisi(effectiveRekap);
      onSaveYayasan({
        ...target.item,
        Kondisi: nextKondisi,
        Rekap_Kondisi: effectiveRekap,
        Rincian_Unit: rincian,
      });
    } else {
      const nextKondisi = deriveDapurOverallKondisi(
        effectiveRekap,
        Number(target.item.Stok_Minimum) || 0
      );
      onSaveDapur({
        ...target.item,
        Kondisi: nextKondisi,
        Rekap_Kondisi: effectiveRekap,
        Rincian_Unit: rincian,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100 shrink-0 gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#15803D] tabular-nums">
              {item.Kode_Barang} · {item.Kategori}
            </p>
            <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
              Rincian Satuan Barang · {item.Nama_Barang}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {kind === 'yayasan' ? target.item.Lokasi : target.item.Dapur_SPPG} · Total:{' '}
              <span className="font-semibold text-slate-800 tabular-nums">
                {totalJumlah.toLocaleString('id-ID')} {item.Satuan}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup rincian satuan"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary breakdown + quick distribution */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-emerald-700">Satuan Baik</p>
              <p className="font-display text-lg font-bold text-emerald-700 tabular-nums">
                {effectiveRekap.baik.toLocaleString('id-ID')} {item.Satuan}
              </p>
            </div>
            {canEdit && (
              <input
                type="number"
                min={0}
                max={totalJumlah}
                aria-label="Jumlah satuan Baik"
                value={effectiveRekap.baik}
                onChange={(e) => handleBatchDistribution('baik', e.target.value)}
                className="w-20 bg-white border border-emerald-200 rounded-lg px-2 py-1 text-xs font-mono text-right text-slate-900 tabular-nums"
              />
            )}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-amber-700">Perlu Perbaikan</p>
              <p className="font-display text-lg font-bold text-amber-700 tabular-nums">
                {effectiveRekap.perluPerbaikan.toLocaleString('id-ID')} {item.Satuan}
              </p>
            </div>
            {canEdit && (
              <input
                type="number"
                min={0}
                max={totalJumlah}
                aria-label="Jumlah satuan Perlu Perbaikan"
                value={effectiveRekap.perluPerbaikan}
                onChange={(e) => handleBatchDistribution('perluPerbaikan', e.target.value)}
                className="w-20 bg-white border border-amber-200 rounded-lg px-2 py-1 text-xs font-mono text-right text-slate-900 tabular-nums"
              />
            )}
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-rose-700">Satuan Rusak</p>
              <p className="font-display text-lg font-bold text-rose-700 tabular-nums">
                {effectiveRekap.rusak.toLocaleString('id-ID')} {item.Satuan}
              </p>
            </div>
            {canEdit && (
              <input
                type="number"
                min={0}
                max={totalJumlah}
                aria-label="Jumlah satuan Rusak"
                value={effectiveRekap.rusak}
                onChange={(e) => handleBatchDistribution('rusak', e.target.value)}
                className="w-20 bg-white border border-rose-200 rounded-lg px-2 py-1 text-xs font-mono text-right text-slate-900 tabular-nums"
              />
            )}
          </div>
        </div>

        {/* Filter & Search Bar for individual unit list */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            {(['ALL', 'Baik', 'Perlu Perbaikan', 'Rusak'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setFilterKondisi(status);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  filterKondisi === status
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'Semua Satuan' : status}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchUnit}
              onChange={(e) => {
                setSearchUnit(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode unit atau catatan..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
            />
          </div>
        </div>

        {/* Unit Table */}
        <div className="mt-3 border border-slate-200 rounded-xl overflow-y-auto column-scroll flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 z-10">
              <tr>
                <th className="py-2.5 px-3 w-14">No.</th>
                <th className="py-2.5 px-3">Kode Satuan</th>
                <th className="py-2.5 px-3">Satuan Barang</th>
                <th className="py-2.5 px-3">Kondisi</th>
                <th className="py-2.5 px-3">Catatan Pemeriksaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageIndices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Tidak ada satuan barang pada filter ini.
                  </td>
                </tr>
              ) : (
                pageIndices.map((idx) => {
                  const unit = getUnitAt(idx);
                  return (
                    <tr key={unit.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#15803D] tabular-nums whitespace-nowrap">
                        {unit.kodeUnit}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                        1 {item.Satuan} · {item.Nama_Barang}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {canEdit ? (
                          <div className="inline-flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-lg">
                            {(['Baik', 'Perlu Perbaikan', 'Rusak'] as const).map((opt) => {
                              const active = unit.kondisi === opt;
                              const activeCls =
                                opt === 'Baik'
                                  ? 'bg-emerald-600 text-white'
                                  : opt === 'Perlu Perbaikan'
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-rose-600 text-white';
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setUnitOverrides((prev) => ({
                                      ...prev,
                                      [idx]: {
                                        kondisi: opt,
                                        catatan: prev[idx]?.catatan ?? unit.catatan,
                                      },
                                    }))
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                    active ? activeCls : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span
                            className={`font-semibold ${
                              unit.kondisi === 'Baik'
                                ? 'text-emerald-600'
                                : unit.kondisi === 'Perlu Perbaikan'
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                            }`}
                          >
                            {unit.kondisi}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {canEdit ? (
                          <input
                            type="text"
                            value={unit.catatan || ''}
                            onChange={(e) =>
                              setUnitOverrides((prev) => ({
                                ...prev,
                                [idx]: {
                                  kondisi: prev[idx]?.kondisi ?? unit.kondisi,
                                  catatan: e.target.value,
                                },
                              }))
                            }
                            placeholder="Catatan kondisi unit..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-[#15803D]"
                          />
                        ) : (
                          <span className="text-slate-500">{unit.catatan || '—'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Actions */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>
              Menampilkan {matchingIndices.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, matchingIndices.length)} dari{' '}
              {matchingIndices.length.toLocaleString('id-ID')} satuan
            </span>
            {totalPages > 1 && (
              <div className="inline-flex items-center gap-1 ml-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Halaman sebelumnya"
                  className="p-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono font-semibold text-slate-700">
                  {safePage}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Halaman berikutnya"
                  className="p-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Tutup
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
              >
                Simpan Tinjauan Satuan
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODAL 3: TAMBAH / EDIT INVENTORI YAYASAN
 * ============================================================================ */
function InventoriYayasanModal({
  isOpen,
  item,
  categories,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  item: InventoriYayasan | null;
  categories: string[];
  onClose: () => void;
  onSave: (record: Omit<InventoriYayasan, 'ID'> & { ID?: string }) => void;
}) {
  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<KategoriInventoriYayasan>('Peralatan Kantor');
  const [jumlah, setJumlah] = useState('1');
  const [satuan, setSatuan] = useState('Unit');
  const [nilaiSatuan, setNilaiSatuan] = useState('0');
  const [kondisi, setKondisi] = useState<InventoriYayasan['Kondisi']>('Baik');
  const [lokasi, setLokasi] = useState('');
  const [pj, setPj] = useState('');
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setKode(item.Kode_Barang);
      setNama(item.Nama_Barang);
      setKategori(item.Kategori);
      setJumlah(String(item.Jumlah));
      setSatuan(item.Satuan);
      setNilaiSatuan(String(item.Nilai_Satuan));
      setKondisi(item.Kondisi);
      setLokasi(item.Lokasi);
      setPj(item.Penanggung_Jawab);
      setTanggal(item.Tanggal_Perolehan);
      setCatatan(item.Catatan || '');
    } else {
      setKode(`AST-YYS-${String(Math.floor(100 + Math.random() * 900))}`);
      setNama('');
      setKategori(categories[0] || 'Peralatan Kantor');
      setJumlah('1');
      setSatuan('Unit');
      setNilaiSatuan('0');
      setKondisi('Baik');
      setLokasi('Kantor Sekretariat Yayasan');
      setPj('');
      setTanggal(new Date().toISOString().slice(0, 10));
      setCatatan('');
    }
  }, [isOpen, item, categories]);

  if (!isOpen) return null;

  const selectableCategories = categories.includes(kategori)
    ? categories
    : [...categories, kategori];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numJumlah = Number(jumlah) || 0;
    const prevRekap = item ? getUnitBreakdown(item, 'yayasan') : undefined;
    const rekap =
      item && item.Kondisi === kondisi
        ? reconcileBreakdownOnSave(prevRekap, numJumlah, kondisi, 'yayasan')
        : reconcileBreakdownOnSave(undefined, numJumlah, kondisi, 'yayasan');

    onSave({
      ID: item?.ID,
      Kode_Barang: kode.trim(),
      Nama_Barang: nama.trim(),
      Kategori: kategori,
      Jumlah: numJumlah,
      Satuan: satuan.trim() || 'Unit',
      Nilai_Satuan: Number(nilaiSatuan) || 0,
      Kondisi: kondisi,
      Lokasi: lokasi.trim(),
      Penanggung_Jawab: pj.trim(),
      Tanggal_Perolehan: tanggal,
      Catatan: catatan.trim(),
      Rekap_Kondisi: rekap,
      Rincian_Unit: item && item.Jumlah === numJumlah && item.Kondisi === kondisi ? item.Rincian_Unit : undefined,
    });
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  const totalPreview = (Number(jumlah) || 0) * (Number(nilaiSatuan) || 0);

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
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Aset Inventori Yayasan' : 'Tambah Aset Inventori Yayasan'}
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
              Kode Barang / Aset *
            </label>
            <input
              required
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori *</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className={inputCls}
            >
              {selectableCategories.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Barang / Aset Fisik *
            </label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Kendaraan Operasional / Laptop / Tanah & Gedung"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah *</label>
              <input
                type="number"
                min="0"
                required
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan *</label>
              <input
                required
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                placeholder="Unit / Set / Bidang"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nilai Satuan (Rp) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={nilaiSatuan}
              onChange={(e) => setNilaiSatuan(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kondisi *</label>
            <select
              value={kondisi}
              onChange={(e) => setKondisi(e.target.value as InventoriYayasan['Kondisi'])}
              className={inputCls}
            >
              <option value="Baik">Baik</option>
              <option value="Perlu Perawatan">Perlu Perawatan</option>
              <option value="Rusak">Rusak</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Perolehan *
            </label>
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
              Lokasi Penyimpanan *
            </label>
            <input
              required
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penanggung Jawab *
            </label>
            <input
              required
              value={pj}
              onChange={(e) => setPj(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Keterangan tambahan aset..."
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2 rounded-xl bg-[#ECFDF5] px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">
              Total Nilai Aset Fisik (tersinkron ke Keuangan Yayasan)
            </span>
            <span className="font-mono font-bold text-[#15803D] tabular-nums">
              {formatRupiah(totalPreview)}
            </span>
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
              Simpan Aset
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODAL 4: TAMBAH / EDIT INVENTORI DAPUR
 * ============================================================================ */
function InventoriDapurModal({
  isOpen,
  item,
  dapurList,
  categories,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  item: InventoriDapur | null;
  dapurList: DapurComputed[];
  categories: string[];
  onClose: () => void;
  onSave: (record: Omit<InventoriDapur, 'ID'> & { ID?: string }) => void;
}) {
  const [kode, setKode] = useState('');
  const [dapur, setDapur] = useState('');
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<KategoriInventoriDapur>('Peralatan Masak');
  const [jumlah, setJumlah] = useState('1');
  const [stokMin, setStokMin] = useState('1');
  const [satuan, setSatuan] = useState('Unit');
  const [nilaiSatuan, setNilaiSatuan] = useState('0');
  const [kondisi, setKondisi] = useState<InventoriDapur['Kondisi']>('Tersedia');
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setKode(item.Kode_Barang);
      setDapur(item.Dapur_SPPG);
      setNama(item.Nama_Barang);
      setKategori(item.Kategori);
      setJumlah(String(item.Jumlah));
      setStokMin(String(item.Stok_Minimum));
      setSatuan(item.Satuan);
      setNilaiSatuan(String(item.Nilai_Satuan));
      setKondisi(item.Kondisi);
      setTanggal(item.Tanggal_Update);
      setCatatan(item.Catatan || '');
    } else {
      setKode(`DPR-INV-${String(Math.floor(100 + Math.random() * 900))}`);
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setNama('');
      setKategori(categories[0] || 'Peralatan Masak');
      setJumlah('1');
      setStokMin('1');
      setSatuan('Unit');
      setNilaiSatuan('0');
      setKondisi('Tersedia');
      setTanggal(new Date().toISOString().slice(0, 10));
      setCatatan('');
    }
  }, [isOpen, item, dapurList, categories]);

  if (!isOpen) return null;

  const selectableCategories = categories.includes(kategori)
    ? categories
    : [...categories, kategori];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numJumlah = Number(jumlah) || 0;
    const prevRekap = item ? getUnitBreakdown(item, 'dapur') : undefined;
    const rekap =
      item && item.Kondisi === kondisi
        ? reconcileBreakdownOnSave(prevRekap, numJumlah, kondisi, 'dapur')
        : reconcileBreakdownOnSave(undefined, numJumlah, kondisi, 'dapur');

    onSave({
      ID: item?.ID,
      Kode_Barang: kode.trim(),
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Nama_Barang: nama.trim(),
      Kategori: kategori,
      Jumlah: numJumlah,
      Stok_Minimum: Number(stokMin) || 0,
      Satuan: satuan.trim() || 'Unit',
      Nilai_Satuan: Number(nilaiSatuan) || 0,
      Kondisi: kondisi,
      Tanggal_Update: tanggal,
      Catatan: catatan.trim(),
      Rekap_Kondisi: rekap,
      Rincian_Unit: item && item.Jumlah === numJumlah && item.Kondisi === kondisi ? item.Rincian_Unit : undefined,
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
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Inventori Dapur SPPG' : 'Tambah Barang Inventori Dapur'}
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
              Kode Barang *
            </label>
            <input
              required
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Barang / Peralatan *
            </label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Ompreng Stainless / Rice Steamer / Chiller"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori *</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className={inputCls}
            >
              {selectableCategories.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kondisi *</label>
            <select
              value={kondisi}
              onChange={(e) => setKondisi(e.target.value as InventoriDapur['Kondisi'])}
              className={inputCls}
            >
              <option value="Tersedia">Tersedia</option>
              <option value="Menipis">Menipis</option>
              <option value="Rusak">Rusak</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah *</label>
              <input
                type="number"
                min="0"
                required
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stok Min *</label>
              <input
                type="number"
                min="0"
                required
                value={stokMin}
                onChange={(e) => setStokMin(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan *</label>
              <input
                required
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nilai Satuan (Rp) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={nilaiSatuan}
              onChange={(e) => setNilaiSatuan(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Update *
            </label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan kondisi atau pengadaan..."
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
              Simpan Barang
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
