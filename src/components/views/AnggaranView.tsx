import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  AnggaranDapur,
  DapurComputed,
  KategoriAnggaran,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface AnggaranViewProps {
  anggaranList: AnggaranDapur[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: AnggaranDapur | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: AnggaranDapur) => void;
  onCloseModal: () => void;
  onSaveAnggaran: (record: Omit<AnggaranDapur, 'ID'> & { ID?: string }) => void;
  onDeleteAnggaran: (id: string) => void;
}

export function AnggaranView({
  anggaranList,
  dapurList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveAnggaran,
  onDeleteAnggaran,
}: AnggaranViewProps) {
  const confirm = useConfirm();
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterKategori, setFilterKategori] = useState<'ALL' | KategoriAnggaran>('ALL');

  const filtered = useMemo(
    () =>
      anggaranList.filter((a) => {
        if (filterDapur !== 'ALL' && a.Dapur_SPPG !== filterDapur) return false;
        if (filterKategori !== 'ALL' && a.Kategori_Anggaran !== filterKategori) return false;
        return true;
      }),
    [anggaranList, filterDapur, filterKategori]
  );

  const sumByKat = (kat: KategoriAnggaran) => {
    const rows = filtered.filter((a) => a.Kategori_Anggaran === kat);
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

  return (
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
            Termasuk gaji relawan ({formatRupiah(totalGajiRelawan)}) · tanpa Kepala SPPG, Gizi &
            Akuntan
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
              Rincian Anggaran Operasional Dapur SPPG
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
              filenameBase="anggaran_sppg_cahaya_wirabangsa"
              title="Data Anggaran Operasional Dapur SPPG"
              subtitle={`${filtered.length} pos anggaran`}
              sheetName="Anggaran SPPG"
              buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
              getRows={() =>
                filtered.map((a) => ({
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
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    Belum ada data anggaran SPPG.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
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
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenEdit(a)}
                            title={`Edit ${a.Uraian}`}
                            aria-label={`Edit ${a.Uraian}`}
                            className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Hapus Anggaran SPPG',
                                message: `Hapus anggaran ${a.Uraian}?`,
                                confirmLabel: 'Hapus',
                              });
                              if (ok) {
                                onDeleteAnggaran(a.ID);
                              }
                            }}
                            title={`Hapus ${a.Uraian}`}
                            aria-label={`Hapus ${a.Uraian}`}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
            {item ? 'Edit Anggaran SPPG' : 'Tambah Anggaran SPPG'}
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
