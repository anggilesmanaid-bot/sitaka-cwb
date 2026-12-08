import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  AktifStatus,
  DapurComputed,
  JenisLembaga,
  PenerimaManfaat,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface Provinsi {
  id: string;
  name: string;
}
interface Kabupaten {
  id: string;
  province_id: string;
  name: string;
}
interface Kecamatan {
  id: string;
  regency_id: string;
  name: string;
}
interface Kelurahan {
  id: string;
  district_id: string;
  name: string;
}

interface SekolahPosyanduViewProps {
  sekolahList: SekolahPosyandu[];
  penerimaList: PenerimaManfaat[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: SekolahPosyandu | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: SekolahPosyandu) => void;
  onCloseModal: () => void;
  onSaveSekolah: (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => void;
  onDeleteSekolah: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function SekolahPosyanduView({
  sekolahList,
  penerimaList,
  dapurList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveSekolah,
  onDeleteSekolah,
  canEdit = true,
  canDelete = true,
}: SekolahPosyanduViewProps) {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState<'ALL' | JenisLembaga>('ALL');

  const countByLembaga = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of penerimaList) {
      map[p.Sekolah_Posyandu] = (map[p.Sekolah_Posyandu] || 0) + 1;
    }
    return map;
  }, [penerimaList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sekolahList.filter((s) => {
      if (filterJenis !== 'ALL' && s.Jenis_Lembaga !== filterJenis) return false;
      if (!q) return true;
      return (
        s.Nama_Lembaga.toLowerCase().includes(q) ||
        s.Wilayah.toLowerCase().includes(q) ||
        s.Dapur_SPPG.toLowerCase().includes(q) ||
        s.Penanggung_Jawab.toLowerCase().includes(q)
      );
    });
  }, [sekolahList, search, filterJenis]);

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
              placeholder="Cari sekolah atau posyandu..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-white/70 border border-white rounded-xl">
            {(['ALL', 'Sekolah', 'Posyandu'] as const).map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setFilterJenis(j)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  filterJenis === j
                    ? 'bg-white text-[#15803D] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {j === 'ALL' ? 'Semua' : j}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton
            filenameBase="sekolah_posyandu_cahaya_wirabangsa"
            title="Data Sekolah & Posyandu Tersinkron"
            subtitle={`${filtered.length} lembaga tersaring`}
            sheetName="Sekolah dan Posyandu"
            getRows={() =>
              filtered.map((s) => ({
                ID: s.ID,
                Nama_Lembaga: s.Nama_Lembaga,
                Jenis: s.Jenis_Lembaga,
                Wilayah: s.Wilayah,
                Dapur_SPPG: s.Dapur_SPPG,
                Penanggung_Jawab: s.Penanggung_Jawab,
                Penerima_Tersinkron: countByLembaga[s.Nama_Lembaga] || 0,
                Status: s.Status,
              }))
            }
          />

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Sekolah / Posyandu</span>
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Nama Sekolah / Posyandu</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Alamat &amp; Wilayah</th>
                <th className="py-3 px-4">Dapur SPPG</th>
                <th className="py-3 px-4">Penanggung Jawab</th>
                <th className="py-3 px-4 text-right">Penerima</th>
                {(canEdit || canDelete) && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit || canDelete ? 7 : 6}
                    className="py-8 text-center text-xs text-slate-400"
                  >
                    Belum ada data sekolah atau posyandu.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.ID} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.Nama_Lembaga}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-amber-700">
                      {s.Jenis_Lembaga}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{s.Wilayah}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#15803D]">
                      {s.Dapur_SPPG}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{s.Penanggung_Jawab}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {countByLembaga[s.Nama_Lembaga] || 0}
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onOpenEdit(s)}
                              title={`Edit ${s.Nama_Lembaga}`}
                              aria-label={`Edit ${s.Nama_Lembaga}`}
                              className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Hapus Sekolah / Posyandu',
                                  message: `Hapus ${s.Nama_Lembaga}?`,
                                  confirmLabel: 'Hapus',
                                });
                                if (ok) {
                                  onDeleteSekolah(s.ID);
                                }
                              }}
                              title={`Hapus ${s.Nama_Lembaga}`}
                              aria-label={`Hapus ${s.Nama_Lembaga}`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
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

      <SekolahModal
        isOpen={modalOpen}
        item={editingItem}
        dapurList={dapurList}
        onClose={onCloseModal}
        onSave={onSaveSekolah}
      />
    </div>
  );
}

interface SekolahModalProps {
  isOpen: boolean;
  item: SekolahPosyandu | null;
  dapurList: DapurComputed[];
  onClose: () => void;
  onSave: (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => void;
}

function SekolahModal({ isOpen, item, dapurList, onClose, onSave }: SekolahModalProps) {
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<JenisLembaga>('Sekolah');

  // Emsifa API regions state
  const [provinces, setProvinces] = useState<Provinsi[]>([]);
  const [regencies, setRegencies] = useState<Kabupaten[]>([]);
  const [districts, setDistricts] = useState<Kecamatan[]>([]);
  const [villages, setVillages] = useState<Kelurahan[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [selectedRegencyId, setSelectedRegencyId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedVillageName, setSelectedVillageName] = useState('');
  const [detailAlamat, setDetailAlamat] = useState('');

  const [dapur, setDapur] = useState('');
  const [pj, setPj] = useState('');
  const [status, setStatus] = useState<AktifStatus>('Aktif');

  // Load provinces on mount
  useEffect(() => {
    fetch('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json')
      .then((res) => res.json())
      .then((data: Provinsi[]) => {
        if (Array.isArray(data)) setProvinces(data);
      })
      .catch(() => {
        // Fallback default province
        setProvinces([{ id: '32', name: 'JAWA BARAT' }]);
      });
  }, []);

  // Load regencies when province changes
  useEffect(() => {
    if (!selectedProvinceId) {
      setRegencies([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${selectedProvinceId}.json`)
      .then((res) => res.json())
      .then((data: Kabupaten[]) => {
        if (Array.isArray(data)) setRegencies(data);
      })
      .catch(() => setRegencies([]));
  }, [selectedProvinceId]);

  // Load districts when regency changes
  useEffect(() => {
    if (!selectedRegencyId) {
      setDistricts([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${selectedRegencyId}.json`)
      .then((res) => res.json())
      .then((data: Kecamatan[]) => {
        if (Array.isArray(data)) setDistricts(data);
      })
      .catch(() => setDistricts([]));
  }, [selectedRegencyId]);

  // Load villages when district changes
  useEffect(() => {
    if (!selectedDistrictId) {
      setVillages([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedDistrictId}.json`)
      .then((res) => res.json())
      .then((data: Kelurahan[]) => {
        if (Array.isArray(data)) setVillages(data);
      })
      .catch(() => setVillages([]));
  }, [selectedDistrictId]);

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setNama(item.Nama_Lembaga);
      setJenis(item.Jenis_Lembaga);
      setDapur(item.Dapur_SPPG);
      setPj(item.Penanggung_Jawab);
      setStatus(item.Status);
      setDetailAlamat(item.Wilayah || '');
      setSelectedProvinceId('');
      setSelectedRegencyId('');
      setSelectedDistrictId('');
      setSelectedVillageName('');
    } else {
      setNama('');
      setJenis('Sekolah');
      setSelectedProvinceId('');
      setSelectedRegencyId('');
      setSelectedDistrictId('');
      setSelectedVillageName('');
      setDetailAlamat('');
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setPj('');
      setStatus('Aktif');
    }
  }, [isOpen, item, dapurList]);

  if (!isOpen) return null;

  const currentProvObj = provinces.find((p) => p.id === selectedProvinceId);
  const currentRegObj = regencies.find((r) => r.id === selectedRegencyId);
  const currentDistObj = districts.find((d) => d.id === selectedDistrictId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const provName = currentProvObj ? currentProvObj.name : '';
    const kabName = currentRegObj ? currentRegObj.name : '';
    const kecName = currentDistObj ? currentDistObj.name : '';
    const kelName = selectedVillageName;

    const parts = [
      detailAlamat.trim(),
      kelName ? `Kel. ${kelName}` : '',
      kecName ? `Kec. ${kecName}` : '',
      kabName,
      provName ? `Prov. ${provName}` : '',
    ].filter(Boolean);

    const constructedWilayah = parts.length > 0 ? parts.join(', ') : item?.Wilayah || 'Garut, Jawa Barat';

    onSave({
      ID: item?.ID,
      _Old_Nama_Lembaga: item?.Nama_Lembaga,
      Nama_Lembaga: nama.trim(),
      Jenis_Lembaga: jenis,
      Wilayah: constructedWilayah,
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Penanggung_Jawab: pj.trim(),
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
            {item ? 'Edit Sekolah / Posyandu' : 'Tambah Sekolah / Posyandu'}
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
              Nama Sekolah / Posyandu *
            </label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Lembaga *
            </label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisLembaga)}
              className={inputCls}
            >
              <option value="Sekolah">Sekolah</option>
              <option value="Posyandu">Posyandu</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Provinsi *</label>
            <select
              value={selectedProvinceId}
              onChange={(e) => {
                setSelectedProvinceId(e.target.value);
                setSelectedRegencyId('');
                setSelectedDistrictId('');
                setSelectedVillageName('');
              }}
              className={inputCls}
            >
              <option value="">-- Pilih Provinsi --</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kabupaten / Kota *
            </label>
            <select
              value={selectedRegencyId}
              onChange={(e) => {
                setSelectedRegencyId(e.target.value);
                setSelectedDistrictId('');
                setSelectedVillageName('');
              }}
              disabled={!selectedProvinceId}
              className={`${inputCls} disabled:opacity-50`}
            >
              <option value="">-- Pilih Kabupaten / Kota --</option>
              {regencies.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan *</label>
            <select
              value={selectedDistrictId}
              onChange={(e) => {
                setSelectedDistrictId(e.target.value);
                setSelectedVillageName('');
              }}
              disabled={!selectedRegencyId}
              className={`${inputCls} disabled:opacity-50`}
            >
              <option value="">-- Pilih Kecamatan --</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Desa / Kelurahan *
            </label>
            <select
              value={selectedVillageName}
              onChange={(e) => setSelectedVillageName(e.target.value)}
              disabled={!selectedDistrictId}
              className={`${inputCls} disabled:opacity-50`}
            >
              <option value="">-- Pilih Desa / Kelurahan --</option>
              {villages.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap / Jalan *
            </label>
            <input
              required
              value={detailAlamat}
              onChange={(e) => setDetailAlamat(e.target.value)}
              placeholder="Contoh: Jl. Pendidikan No. 45 / RT 02 RW 01"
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
