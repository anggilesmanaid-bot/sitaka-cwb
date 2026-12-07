import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { WILAYAH_MAP } from '../../data/cahayaGiziSeed';
import {
  AktifStatus,
  DapurComputed,
  PeranStruktur,
  RelawanSdm,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';

interface RelawanViewProps {
  relawanList: RelawanSdm[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: RelawanSdm | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: RelawanSdm) => void;
  onCloseModal: () => void;
  onSaveRelawan: (record: Omit<RelawanSdm, 'ID' | 'Masuk_Biaya_Operasional'> & { ID?: string }) => void;
  onDeleteRelawan: (id: string) => void;
}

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

export function RelawanView({
  relawanList,
  dapurList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveRelawan,
  onDeleteRelawan,
}: RelawanViewProps) {
  const confirm = useConfirm();
  const [editingId, setEditingId] = useState<string>('');
  const [nik, setNik] = useState('');
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [jk, setJk] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [tglLahir, setTglLahir] = useState('');
  const [tmpLahir, setTmpLahir] = useState('');
  const [nikah, setNikah] = useState<'Belum Menikah' | 'Menikah' | 'Cerai Hidup' | 'Cerai Mati'>(
    'Belum Menikah'
  );
  const [wni, setWni] = useState<'WNI' | 'WNA'>('WNI');
  const [alamat, setAlamat] = useState('');

  // Emsifa API regions state
  const [provinces, setProvinces] = useState<Provinsi[]>([]);
  const [regencies, setRegencies] = useState<Kabupaten[]>([]);
  const [districts, setDistricts] = useState<Kecamatan[]>([]);
  const [villages, setVillages] = useState<Kelurahan[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [selectedRegencyId, setSelectedRegencyId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedVillageName, setSelectedVillageName] = useState('');

  const [peran, setPeran] = useState<PeranStruktur>('Relawan');
  const [dapur, setDapur] = useState(dapurList[0]?.Nama_Dapur || '');
  const [gaji, setGaji] = useState<string>('2200000');
  const [statusAktif, setStatusAktif] = useState<AktifStatus>('Aktif');
  const [ktpUrl, setKtpUrl] = useState('');
  const [ktpFileName, setKtpFileName] = useState('');

  // Table Filters & Preview Modal
  const [search, setSearch] = useState('');
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterPeran, setFilterPeran] = useState('ALL');
  const [previewKtp, setPreviewKtp] = useState<RelawanSdm | null>(null);
  const [viewingItem, setViewingItem] = useState<RelawanSdm | null>(null);

  // Load provinces on mount
  useEffect(() => {
    fetch('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json')
      .then((res) => res.json())
      .then((data: Provinsi[]) => {
        if (Array.isArray(data)) setProvinces(data);
      })
      .catch(() => {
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

  const resetForm = () => {
    setEditingId('');
    setNik('');
    setNama('');
    setTelepon('');
    setJk('Laki-laki');
    setTglLahir('');
    setTmpLahir('');
    setNikah('Belum Menikah');
    setWni('WNI');
    setAlamat('');
    setSelectedProvinceId('');
    setSelectedRegencyId('');
    setSelectedDistrictId('');
    setSelectedVillageName('');
    setPeran('Relawan');
    setDapur(dapurList[0]?.Nama_Dapur || '');
    setGaji('2200000');
    setStatusAktif('Aktif');
    setKtpUrl('');
    setKtpFileName('');
  };

  const handleKtpUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setKtpUrl(reader.result);
        setKtpFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!modalOpen) return;
    if (editingItem) {
      setEditingId(editingItem.ID);
      setNik(editingItem.NIK);
      setNama(editingItem.Nama_Lengkap);
      setTelepon(editingItem.Telepon);
      setJk(editingItem.Jenis_Kelamin);
      setTglLahir(editingItem.Tanggal_Lahir);
      setTmpLahir(editingItem.Tempat_Lahir);
      setNikah(editingItem.Status_Pernikahan);
      setWni(editingItem.Kewarganegaraan);
      setAlamat(editingItem.Alamat);
      setSelectedProvinceId('');
      setSelectedRegencyId('');
      setSelectedDistrictId('');
      setSelectedVillageName(editingItem.Kelurahan || '');
      setPeran(editingItem.Peran_Struktur);
      setDapur(editingItem.Dapur_SPPG);
      setGaji(String(editingItem.Gaji));
      setStatusAktif(editingItem.Status_Aktif);
      setKtpUrl(editingItem.KTP_Url || '');
      setKtpFileName(editingItem.KTP_File_Name || '');
    } else {
      resetForm();
    }
  }, [modalOpen, editingItem, dapurList]);

  const currentProvObj = provinces.find((p) => p.id === selectedProvinceId);
  const currentRegObj = regencies.find((r) => r.id === selectedRegencyId);
  const currentDistObj = districts.find((d) => d.id === selectedDistrictId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const provName = currentProvObj ? currentProvObj.name : editingItem?.Provinsi || 'JAWA BARAT';
    const kabName = currentRegObj ? currentRegObj.name : editingItem?.Kabupaten || 'KABUPATEN GARUT';
    const kecName = currentDistObj ? currentDistObj.name : editingItem?.Kecamatan || '';
    const kelName = selectedVillageName || editingItem?.Kelurahan || '';

    onSaveRelawan({
      ID: editingId || undefined,
      NIK: nik.trim(),
      Nama_Lengkap: nama.trim(),
      Telepon: telepon.trim(),
      Jenis_Kelamin: jk,
      Tanggal_Lahir: tglLahir,
      Tempat_Lahir: tmpLahir.trim(),
      Status_Pernikahan: nikah,
      Kewarganegaraan: wni,
      Alamat: alamat.trim(),
      Provinsi: provName,
      Kabupaten: kabName,
      Kecamatan: kecName,
      Kelurahan: kelName,
      Peran_Struktur: peran,
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Gaji: Number(gaji) || 0,
      KTP_Url: ktpUrl,
      KTP_File_Name: ktpFileName,
      Status_Aktif: statusAktif,
    });
    resetForm();
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return relawanList.filter((r) => {
      if (filterDapur !== 'ALL' && r.Dapur_SPPG !== filterDapur) return false;
      if (filterPeran !== 'ALL' && r.Peran_Struktur !== filterPeran) return false;
      if (!q) return true;
      return (
        r.Nama_Lengkap.toLowerCase().includes(q) ||
        r.NIK.toLowerCase().includes(q) ||
        r.Peran_Struktur.toLowerCase().includes(q) ||
        r.Dapur_SPPG.toLowerCase().includes(q) ||
        r.Telepon.toLowerCase().includes(q)
      );
    });
  }, [relawanList, search, filterDapur, filterPeran]);

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div className="space-y-6">
      {/* Table Relawan & SDM */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">
            Daftar Relawan & SDM Dapur SPPG ({filteredRows.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIK, peran..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
              />
            </div>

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
              value={filterPeran}
              onChange={(e) => setFilterPeran(e.target.value)}
              aria-label="Filter peran"
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
            >
              <option value="ALL">Semua Peran</option>
              <option value="Relawan">Relawan</option>
              <option value="Kepala SPPG">Kepala SPPG</option>
              <option value="Ahli Gizi">Ahli Gizi</option>
              <option value="Akuntan">Akuntan</option>
            </select>

            <ExportMenuButton
              filenameBase="relawan_sdm_cahaya_wirabangsa"
              title="Data Relawan & SDM Dapur SPPG"
              subtitle={`${filteredRows.length} data tersaring`}
              sheetName="Relawan dan SDM"
              buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
              getRows={() =>
                filteredRows.map((r) => ({
                  ID: r.ID,
                  NIK: r.NIK,
                  Nama: r.Nama_Lengkap,
                  Tempat_Lahir: r.Tempat_Lahir,
                  Tanggal_Lahir: r.Tanggal_Lahir,
                  Jenis_Kelamin: r.Jenis_Kelamin,
                  Alamat: `${r.Alamat}, ${r.Kelurahan}, ${r.Kecamatan}, ${r.Kabupaten}, ${r.Provinsi}`,
                  Telepon: r.Telepon,
                  Peran: r.Peran_Struktur,
                  Dapur_SPPG: r.Dapur_SPPG,
                  Gaji: r.Gaji,
                  Masuk_Operasional: r.Masuk_Biaya_Operasional,
                  Status: r.Status_Aktif,
                }))
              }
            />

            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Relawan</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500 whitespace-nowrap">
                <th className="py-3 px-4">NIK</th>
                <th className="py-3 px-4">Nama</th>
                <th className="py-3 px-4">Tempat Lahir</th>
                <th className="py-3 px-4">Tanggal Lahir</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Alamat</th>
                <th className="py-3 px-4">Telepon</th>
                <th className="py-3 px-4">Peran & Dapur</th>
                <th className="py-3 px-4 text-right">Gaji</th>
                <th className="py-3 px-4">KTP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-xs text-slate-400">
                    Tidak ada data relawan yang cocok.{' '}
                    {relawanList.length === 0 && (
                      <button
                        type="button"
                        onClick={onOpenCreate}
                        className="font-semibold text-[#15803D] hover:underline ml-1"
                      >
                        Tambah relawan baru
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr key={r.ID} className="hover:bg-emerald-50/40 transition-colors align-top">
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.NIK}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {r.Nama_Lengkap}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {r.Tempat_Lahir || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.Tanggal_Lahir || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {r.Jenis_Kelamin}
                    </td>
                    <td className="py-3 px-4 text-slate-600 min-w-[210px]">
                      <p className="font-medium text-slate-800">{r.Alamat}</p>
                      <p className="text-[11px] text-slate-500">
                        {r.Kelurahan}, {r.Kecamatan}, {r.Kabupaten}, {r.Provinsi}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.Telepon}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-[#15803D]">{r.Peran_Struktur}</p>
                      <p className="text-[11px] text-slate-500">{r.Dapur_SPPG}</p>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <p className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(r.Gaji)}
                      </p>
                      <p
                        className={`text-[11px] ${
                          r.Masuk_Biaya_Operasional === 'Ya'
                            ? 'text-emerald-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {r.Masuk_Biaya_Operasional === 'Ya'
                          ? 'Masuk Operasional'
                          : 'Non-Operasional'}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {r.KTP_Url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewKtp(r)}
                          className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:text-emerald-800"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat KTP</span>
                        </button>
                      ) : (
                        <span className="text-slate-400">Belum ada</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold">
                      <span
                        className={
                          r.Status_Aktif === 'Aktif' ? 'text-emerald-600' : 'text-slate-500'
                        }
                      >
                        {r.Status_Aktif}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingItem(r)}
                          title="Lihat Detail Data"
                          aria-label={`Lihat detail ${r.Nama_Lengkap}`}
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#15803D] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(r)}
                          title="Edit Data"
                          aria-label={`Edit ${r.Nama_Lengkap}`}
                          className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Hapus Data Relawan & SDM',
                              message: `Hapus data ${r.Nama_Lengkap}?`,
                              confirmLabel: 'Hapus',
                            });
                            if (ok) {
                              onDeleteRelawan(r.ID);
                            }
                          }}
                          title="Hapus Data"
                          aria-label={`Hapus ${r.Nama_Lengkap}`}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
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

      {/* Pop-up Modal Form Tambah / Edit Relawan & SDM */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-relawan-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseModal();
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-3xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2
                  id="modal-relawan-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  {editingId ? 'Edit Data Relawan & SDM' : 'Formulir Tambah Relawan & SDM'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Gaji Relawan masuk biaya operasional dapur; Kepala SPPG, Ahli Gizi & Akuntan
                  tidak masuk biaya operasional dapur.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIK *</label>
                <input
                  type="text"
                  required
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama lengkap"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon *</label>
                <input
                  type="text"
                  required
                  value={telepon}
                  onChange={(e) => setTelepon(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Kelamin *
                </label>
                <select
                  value={jk}
                  onChange={(e) => setJk(e.target.value as 'Laki-laki' | 'Perempuan')}
                  className={inputCls}
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Lahir *
                </label>
                <input
                  type="date"
                  required
                  value={tglLahir}
                  onChange={(e) => setTglLahir(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tempat Lahir *
                </label>
                <input
                  type="text"
                  required
                  value={tmpLahir}
                  onChange={(e) => setTmpLahir(e.target.value)}
                  placeholder="Kota/Kabupaten lahir"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Pernikahan *
                </label>
                <select
                  value={nikah}
                  onChange={(e) =>
                    setNikah(
                      e.target.value as 'Belum Menikah' | 'Menikah' | 'Cerai Hidup' | 'Cerai Mati'
                    )
                  }
                  className={inputCls}
                >
                  <option value="Belum Menikah">Belum Menikah</option>
                  <option value="Menikah">Menikah</option>
                  <option value="Cerai Hidup">Cerai Hidup</option>
                  <option value="Cerai Mati">Cerai Mati</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kewarganegaraan *
                </label>
                <select
                  value={wni}
                  onChange={(e) => setWni(e.target.value as 'WNI' | 'WNA')}
                  className={inputCls}
                >
                  <option value="WNI">WNI</option>
                  <option value="WNA">WNA</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat *</label>
                <input
                  type="text"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Jalan, RT/RW, nomor rumah"
                  className={inputCls}
                />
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
                  <option value="">Pilih Provinsi...</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kabupaten/Kota *</label>
                <select
                  value={selectedRegencyId}
                  onChange={(e) => {
                    setSelectedRegencyId(e.target.value);
                    setSelectedDistrictId('');
                    setSelectedVillageName('');
                  }}
                  disabled={!selectedProvinceId}
                  className={inputCls}
                >
                  <option value="">Pilih Kabupaten/Kota...</option>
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
                  className={inputCls}
                >
                  <option value="">Pilih Kecamatan...</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Desa/Kelurahan *</label>
                <select
                  value={selectedVillageName}
                  onChange={(e) => setSelectedVillageName(e.target.value)}
                  disabled={!selectedDistrictId}
                  className={inputCls}
                >
                  <option value="">Pilih Desa/Kelurahan...</option>
                  {villages.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran di Dapur SPPG *
                </label>
                <select
                  value={peran}
                  onChange={(e) => setPeran(e.target.value as PeranStruktur)}
                  className={inputCls}
                >
                  <option value="Relawan">Relawan</option>
                  <option value="Kepala SPPG">Kepala SPPG</option>
                  <option value="Ahli Gizi">Ahli Gizi</option>
                  <option value="Akuntan">Akuntan</option>
                </select>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gaji (Rp) *</label>
                <input
                  type="number"
                  required
                  value={gaji}
                  onChange={(e) => setGaji(e.target.value)}
                  placeholder="2200000"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Upload KTP</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleKtpUpload}
                  className={`${inputCls} bg-white`}
                />
                {ktpFileName && (
                  <p className="text-[11px] text-emerald-700 mt-1 truncate">{ktpFileName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
                <select
                  value={statusAktif}
                  onChange={(e) => setStatusAktif(e.target.value as AktifStatus)}
                  aria-label="Status aktif"
                  className={inputCls}
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Non-Aktif">Non-Aktif</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Simpan Perubahan Relawan' : 'Simpan Data Relawan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Data Detail Modal */}
      {viewingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-view-relawan-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewingItem(null);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-mono text-[#15803D] font-semibold">
                  {viewingItem.ID} · {viewingItem.Peran_Struktur}
                </p>
                <h3
                  id="modal-view-relawan-title"
                  className="font-display text-lg font-bold text-slate-900 mt-0.5"
                >
                  {viewingItem.Nama_Lengkap}
                </h3>
                <p className="text-xs text-slate-500">{viewingItem.Dapur_SPPG}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                aria-label="Tutup detail"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <dl className="space-y-2">
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">NIK</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums text-right">
                    {viewingItem.NIK}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Telepon</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums text-right">
                    {viewingItem.Telepon}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Tempat, Tanggal Lahir</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {viewingItem.Tempat_Lahir || '-'}, {viewingItem.Tanggal_Lahir || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Jenis Kelamin</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {viewingItem.Jenis_Kelamin}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Status Pernikahan</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {viewingItem.Status_Pernikahan}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5">
                  <dt className="text-slate-500">Kewarganegaraan</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {viewingItem.Kewarganegaraan}
                  </dd>
                </div>
              </dl>

              <dl className="space-y-2">
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Status</dt>
                  <dd
                    className={`font-semibold text-right ${
                      viewingItem.Status_Aktif === 'Aktif'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {viewingItem.Status_Aktif}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Gaji</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums text-right">
                    {formatRupiah(viewingItem.Gaji)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Pembebanan Biaya</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {viewingItem.Masuk_Biaya_Operasional === 'Ya'
                      ? 'Masuk Operasional Dapur'
                      : 'Non-Operasional Dapur'}
                  </dd>
                </div>
                <div className="py-1.5 space-y-1">
                  <dt className="text-slate-500">Alamat Lengkap</dt>
                  <dd className="font-medium text-slate-900 leading-relaxed">
                    {viewingItem.Alamat}
                    <span className="block text-slate-500 font-normal">
                      {viewingItem.Kelurahan}, {viewingItem.Kecamatan}, {viewingItem.Kabupaten},{' '}
                      {viewingItem.Provinsi}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-700">Dokumen KTP</p>
              {viewingItem.KTP_Url ? (
                viewingItem.KTP_Url.startsWith('data:application/pdf') ? (
                  <iframe
                    src={viewingItem.KTP_Url}
                    title={`KTP ${viewingItem.Nama_Lengkap}`}
                    className="w-full h-64 rounded-lg border border-slate-200"
                  />
                ) : (
                  <img
                    src={viewingItem.KTP_Url}
                    alt={`KTP ${viewingItem.Nama_Lengkap}`}
                    className="w-full max-h-64 object-contain rounded-lg bg-slate-50 border border-slate-200"
                  />
                )
              ) : (
                <p className="text-xs text-slate-400">Belum ada dokumen KTP yang diunggah.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingItem;
                  setViewingItem(null);
                  onOpenEdit(target);
                }}
                title="Edit Data"
                aria-label="Edit Data"
                className="inline-flex items-center justify-center p-2 rounded-lg hover:bg-amber-50 text-amber-700 transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KTP Preview Modal */}
      {previewKtp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewKtp(null);
          }}
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-5 border border-slate-200 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-display font-bold text-sm text-slate-900">
                KTP · {previewKtp.Nama_Lengkap}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewKtp(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewKtp.KTP_Url.startsWith('data:application/pdf') ? (
              <iframe
                src={previewKtp.KTP_Url}
                title={`KTP ${previewKtp.Nama_Lengkap}`}
                className="w-full h-96 rounded-lg border border-slate-200"
              />
            ) : (
              <img
                src={previewKtp.KTP_Url}
                alt={`KTP ${previewKtp.Nama_Lengkap}`}
                className="w-full max-h-96 object-contain rounded-lg bg-slate-50"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
