import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  AktifStatus,
  DapurComputed,
  PenerimaManfaat,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface PenerimaViewProps {
  penerimaList: PenerimaManfaat[];
  sekolahList: SekolahPosyandu[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: PenerimaManfaat | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: PenerimaManfaat) => void;
  onCloseModal: () => void;
  onOpenCreateSekolah: () => void;
  onSavePenerima: (record: Omit<PenerimaManfaat, 'ID'> & { ID?: string }) => void;
  onDeletePenerima: (id: string) => void;
}

export function PenerimaView({
  penerimaList,
  sekolahList,
  dapurList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onOpenCreateSekolah,
  onSavePenerima,
  onDeletePenerima,
}: PenerimaViewProps) {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterGizi, setFilterGizi] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return penerimaList.filter((p) => {
      if (filterDapur !== 'ALL' && p.Dapur_SPPG !== filterDapur) return false;
      if (filterGizi !== 'ALL' && p.Status_Gizi !== filterGizi) return false;
      if (!q) return true;
      return (
        p.Nama_Penerima.toLowerCase().includes(q) ||
        p.NIK_NIS.toLowerCase().includes(q) ||
        p.Sekolah_Posyandu.toLowerCase().includes(q) ||
        p.Kategori.toLowerCase().includes(q)
      );
    });
  }, [penerimaList, search, filterDapur, filterGizi]);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari penerima manfaat / sekolah / posyandu..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <select
            value={filterDapur}
            onChange={(e) => setFilterDapur(e.target.value)}
            aria-label="Filter dapur"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">Semua Dapur</option>
            {dapurList.map((d) => (
              <option key={d.ID} value={d.Nama_Dapur}>
                {d.Nama_Dapur}
              </option>
            ))}
          </select>

          <select
            value={filterGizi}
            onChange={(e) => setFilterGizi(e.target.value)}
            aria-label="Filter status gizi"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">Semua Status Gizi</option>
            <option value="Normal">Normal</option>
            <option value="Perlu Pantauan">Perlu Pantauan</option>
            <option value="Gizi Kurang">Gizi Kurang</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportMenuButton
            filenameBase="penerima_manfaat_cahaya_wirabangsa"
            title="Data Penerima Manfaat"
            subtitle={`${filtered.length} penerima tersaring`}
            sheetName="Penerima Manfaat"
            getRows={() =>
              filtered.map((p) => ({
                ID: p.ID,
                NIK_NIS: p.NIK_NIS,
                Nama: p.Nama_Penerima,
                Kategori: p.Kategori,
                Sekolah_Posyandu: p.Sekolah_Posyandu,
                Dapur_SPPG: p.Dapur_SPPG,
                Wilayah: p.Wilayah,
                Status_Gizi: p.Status_Gizi,
                Status: p.Status,
              }))
            }
          />

          <button
            type="button"
            onClick={onOpenCreateSekolah}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100/90 hover:bg-amber-200 text-amber-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Sekolah / Posyandu</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Penerima Manfaat</span>
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500 whitespace-nowrap">
                <th className="py-3 px-4">NIK / NIS</th>
                <th className="py-3 px-4">Nama</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Sekolah / Posyandu</th>
                <th className="py-3 px-4">Dapur SPPG</th>
                <th className="py-3 px-4">Wilayah</th>
                <th className="py-3 px-4">Status Gizi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-xs text-slate-400">
                    Belum ada penerima manfaat yang cocok.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.ID} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {p.NIK_NIS}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {p.Nama_Penerima}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{p.Kategori}</td>
                    <td className="py-3 px-4 font-semibold text-[#15803D] whitespace-nowrap">
                      {p.Sekolah_Posyandu}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{p.Dapur_SPPG}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {p.Wilayah || '-'}
                    </td>
                    <td className="py-3 px-4 font-semibold whitespace-nowrap">
                      <span
                        className={
                          p.Status_Gizi === 'Normal'
                            ? 'text-emerald-600'
                            : p.Status_Gizi === 'Perlu Pantauan'
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }
                      >
                        {p.Status_Gizi}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold whitespace-nowrap">
                      <span
                        className={p.Status === 'Aktif' ? 'text-emerald-600' : 'text-slate-500'}
                      >
                        {p.Status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(p)}
                          title={`Edit ${p.Nama_Penerima}`}
                          aria-label={`Edit ${p.Nama_Penerima}`}
                          className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Hapus Penerima Manfaat',
                              message: `Hapus ${p.Nama_Penerima}?`,
                              confirmLabel: 'Hapus',
                            });
                            if (ok) {
                              onDeletePenerima(p.ID);
                            }
                          }}
                          title={`Hapus ${p.Nama_Penerima}`}
                          aria-label={`Hapus ${p.Nama_Penerima}`}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PenerimaModal
        isOpen={modalOpen}
        item={editingItem}
        sekolahList={sekolahList}
        dapurList={dapurList}
        onClose={onCloseModal}
        onSave={onSavePenerima}
      />
    </div>
  );
}

interface PenerimaModalProps {
  isOpen: boolean;
  item: PenerimaManfaat | null;
  sekolahList: SekolahPosyandu[];
  dapurList: DapurComputed[];
  onClose: () => void;
  onSave: (record: Omit<PenerimaManfaat, 'ID'> & { ID?: string }) => void;
}

function PenerimaModal({
  isOpen,
  item,
  sekolahList,
  dapurList,
  onClose,
  onSave,
}: PenerimaModalProps) {
  const [nama, setNama] = useState('');
  const [nikNis, setNikNis] = useState('');
  const [kategori, setKategori] = useState('Peserta Didik (SD)');
  const [sekolah, setSekolah] = useState('');
  const [dapur, setDapur] = useState('');
  const [wilayah, setWilayah] = useState('');
  const [statusGizi, setStatusGizi] = useState('Normal');
  const [status, setStatus] = useState<AktifStatus>('Aktif');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setNama(item.Nama_Penerima);
      setNikNis(item.NIK_NIS);
      setKategori(item.Kategori);
      setSekolah(item.Sekolah_Posyandu);
      setDapur(item.Dapur_SPPG);
      setWilayah(item.Wilayah);
      setStatusGizi(item.Status_Gizi);
      setStatus(item.Status);
    } else {
      setNama('');
      setNikNis('');
      setKategori('Peserta Didik (SD)');
      setSekolah('');
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setWilayah('');
      setStatusGizi('Normal');
      setStatus('Aktif');
    }
  }, [isOpen, item, dapurList]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: item?.ID,
      Nama_Penerima: nama.trim(),
      NIK_NIS: nikNis.trim(),
      Kategori: kategori.trim(),
      Sekolah_Posyandu: sekolah.trim(),
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Wilayah: wilayah.trim(),
      Status_Gizi: statusGizi,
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Penerima Manfaat' : 'Tambah Penerima Manfaat'}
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
              Nama Penerima *
            </label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NIK / NIS *</label>
            <input
              required
              value={nikNis}
              onChange={(e) => setNikNis(e.target.value)}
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
              <option value="Peserta Didik (SD)">Peserta Didik (SD)</option>
              <option value="Peserta Didik (SMP)">Peserta Didik (SMP)</option>
              <option value="Peserta Didik (PAUD/TK)">Peserta Didik (PAUD/TK)</option>
              <option value="Ibu Hamil">Ibu Hamil</option>
              <option value="Ibu Menyusui">Ibu Menyusui</option>
              <option value="Balita">Balita</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sekolah / Posyandu (Sinkron) *
            </label>
            <input
              list="dl-sekolah-cahaya"
              required
              value={sekolah}
              onChange={(e) => setSekolah(e.target.value)}
              placeholder="Ketik atau pilih..."
              className={inputCls}
            />
            <datalist id="dl-sekolah-cahaya">
              {sekolahList.map((s) => (
                <option key={s.ID} value={s.Nama_Lembaga}>
                  {s.Nama_Lembaga} ({s.Jenis_Lembaga})
                </option>
              ))}
            </datalist>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Wilayah *</label>
            <input
              required
              value={wilayah}
              onChange={(e) => setWilayah(e.target.value)}
              placeholder="Kelurahan / Kecamatan"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status Gizi *
            </label>
            <select
              value={statusGizi}
              onChange={(e) => setStatusGizi(e.target.value)}
              className={inputCls}
            >
              <option value="Normal">Normal</option>
              <option value="Perlu Pantauan">Perlu Pantauan</option>
              <option value="Gizi Kurang">Gizi Kurang</option>
            </select>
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
