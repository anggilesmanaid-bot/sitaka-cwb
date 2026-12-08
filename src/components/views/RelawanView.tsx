import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { createInitialDatabase } from '../../data/cahayaGiziSeed';
import {
  AktifStatus,
  AppDatabase,
  DapurComputed,
  DapurSppg,
  PeranStruktur,
  RelawanSdm,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { ExportMenuButton } from '../ExportMenuButton';
import { WilayahIndonesiaSelects } from '../WilayahIndonesiaSelects';

const STORAGE_KEY = 'cahaya_gizi_wirabangsa_v1';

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
  onOpenPublicForm?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

interface RelawanFormFieldsProps {
  initialItem: RelawanSdm | null;
  dapurNames: string[];
  onSubmitRecord: (
    record: Omit<RelawanSdm, 'ID' | 'Masuk_Biaya_Operasional'> & { ID?: string }
  ) => void;
  onCancel?: () => void;
  submitLabel?: string;
  isPublicMode?: boolean;
}

function RelawanFormFields({
  initialItem,
  dapurNames,
  onSubmitRecord,
  onCancel,
  submitLabel,
  isPublicMode = false,
}: RelawanFormFieldsProps) {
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
  const [provinsi, setProvinsi] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kelurahan, setKelurahan] = useState('');
  const [peran, setPeran] = useState<PeranStruktur>('Relawan');
  const [dapur, setDapur] = useState(dapurNames[0] || '');
  const [gaji, setGaji] = useState<string>('2200000');
  const [statusAktif, setStatusAktif] = useState<AktifStatus>('Aktif');
  const [ktpUrl, setKtpUrl] = useState('');
  const [ktpFileName, setKtpFileName] = useState('');

  useEffect(() => {
    if (initialItem) {
      setEditingId(initialItem.ID);
      setNik(initialItem.NIK);
      setNama(initialItem.Nama_Lengkap);
      setTelepon(initialItem.Telepon);
      setJk(initialItem.Jenis_Kelamin);
      setTglLahir(initialItem.Tanggal_Lahir);
      setTmpLahir(initialItem.Tempat_Lahir);
      setNikah(initialItem.Status_Pernikahan);
      setWni(initialItem.Kewarganegaraan);
      setAlamat(initialItem.Alamat);
      setProvinsi(initialItem.Provinsi || '');
      setKabupaten(initialItem.Kabupaten || '');
      setKecamatan(initialItem.Kecamatan || '');
      setKelurahan(initialItem.Kelurahan || '');
      setPeran(initialItem.Peran_Struktur);
      setDapur(initialItem.Dapur_SPPG || dapurNames[0] || '');
      setGaji(String(initialItem.Gaji));
      setStatusAktif(initialItem.Status_Aktif);
      setKtpUrl(initialItem.KTP_Url || '');
      setKtpFileName(initialItem.KTP_File_Name || '');
    } else {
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
      setProvinsi('');
      setKabupaten('');
      setKecamatan('');
      setKelurahan('');
      setPeran('Relawan');
      setDapur(dapurNames[0] || '');
      setGaji('2200000');
      setStatusAktif('Aktif');
      setKtpUrl('');
      setKtpFileName('');
    }
  }, [initialItem, dapurNames]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitRecord({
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
      Provinsi: provinsi || initialItem?.Provinsi || 'JAWA BARAT',
      Kabupaten: kabupaten || initialItem?.Kabupaten || 'KABUPATEN GARUT',
      Kecamatan: kecamatan || initialItem?.Kecamatan || '',
      Kelurahan: kelurahan || initialItem?.Kelurahan || '',
      Peran_Struktur: peran,
      Dapur_SPPG: dapur || dapurNames[0] || '',
      Gaji: Number(gaji) || 0,
      KTP_Url: ktpUrl,
      KTP_File_Name: ktpFileName,
      Status_Aktif: isPublicMode ? 'Aktif' : statusAktif,
    });
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
        <input
          type="text"
          required
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Nama lengkap sesuai KTP"
          className={inputCls}
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon / WhatsApp *</label>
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin *</label>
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir *</label>
        <input
          type="date"
          required
          value={tglLahir}
          onChange={(e) => setTglLahir(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir *</label>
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Status Pernikahan *</label>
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Kewarganegaraan *</label>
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
        <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap *</label>
        <input
          type="text"
          required
          value={alamat}
          onChange={(e) => setAlamat(e.target.value)}
          placeholder="Jalan, RT/RW, nomor rumah"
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
        }}
        inputClassName={inputCls}
        required={!editingId}
      />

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
        <select value={dapur} onChange={(e) => setDapur(e.target.value)} className={inputCls}>
          {dapurNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Estimasi / Gaji (Rp) *
        </label>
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

      {!isPublicMode && (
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
      )}

      <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-3 border-t border-slate-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>
            {submitLabel ||
              (editingId ? 'Simpan Perubahan Relawan' : 'Simpan Data Relawan')}
          </span>
        </button>
      </div>
    </form>
  );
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
  onOpenPublicForm,
  canEdit = true,
  canDelete = true,
}: RelawanViewProps) {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterPeran, setFilterPeran] = useState('ALL');
  const [previewKtp, setPreviewKtp] = useState<RelawanSdm | null>(null);
  const [viewingItem, setViewingItem] = useState<RelawanSdm | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const publicFormLink = useMemo(() => {
    if (typeof window === 'undefined') return '?form=relawan';
    return `${window.location.origin}/?form=relawan`;
  }, []);

  const dapurNames = useMemo(() => dapurList.map((d) => d.Nama_Dapur), [dapurList]);

  const handleCopyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(publicFormLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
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

  return (
    <div className="space-y-5">
      {/* Link Formulir Pendaftaran Relawan & SDM Sinkron */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#15803D] flex items-center justify-center shrink-0">
            <Link2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-display font-bold text-slate-900 text-xs sm:text-sm">
              Link Formulir Pendaftaran Relawan &amp; SDM
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Bagikan tautan formulir publik untuk calon relawan. Setiap pengisian otomatis masuk &amp; tersinkron ke daftar Relawan &amp; SDM.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 max-w-full sm:max-w-[260px] truncate">
            {publicFormLink}
          </div>
          <button
            type="button"
            onClick={handleCopyPublicLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-white text-xs font-semibold text-slate-700 transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenPublicForm) {
                onOpenPublicForm();
              } else {
                onOpenCreate();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold text-[#15803D] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Buka Formulir Relawan</span>
          </button>
        </div>
      </div>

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
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onOpenEdit(r)}
                            title="Edit Data"
                            aria-label={`Edit ${r.Nama_Lengkap}`}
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
                  {editingItem ? 'Edit Data Relawan & SDM' : 'Formulir Tambah Relawan & SDM'}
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

            <RelawanFormFields
              initialItem={editingItem}
              dapurNames={dapurNames}
              onSubmitRecord={onSaveRelawan}
              onCancel={onCloseModal}
            />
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
              {canEdit && (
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
              )}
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

interface PublicRelawanFormPageProps {
  onBackToApp: () => void;
  onSyncedSubmit?: (record: RelawanSdm) => void;
}

export function PublicRelawanFormPage({
  onBackToApp,
  onSyncedSubmit,
}: PublicRelawanFormPageProps) {
  const [submittedRecord, setSubmittedRecord] = useState<RelawanSdm | null>(null);
  const [formKey, setFormKey] = useState(0);

  const dapurNames = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppDatabase>;
        if (Array.isArray(parsed.dapur) && parsed.dapur.length > 0) {
          return (parsed.dapur as DapurSppg[]).map((d) => d.Nama_Dapur);
        }
      }
    } catch {
      // Fallback
    }
    return createInitialDatabase().dapur.map((d) => d.Nama_Dapur);
  }, []);

  const handlePublicSubmit = (
    record: Omit<RelawanSdm, 'ID' | 'Masuk_Biaya_Operasional'> & { ID?: string }
  ) => {
    const masukOps: 'Ya' | 'Tidak' = record.Peran_Struktur === 'Relawan' ? 'Ya' : 'Tidak';
    const newRelawan: RelawanSdm = {
      ...record,
      ID: `RLW-${String(Date.now()).slice(-6)}`,
      Masuk_Biaya_Operasional: masukOps,
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const baseDb: AppDatabase = raw
        ? ({ ...createInitialDatabase(), ...JSON.parse(raw) } as AppDatabase)
        : createInitialDatabase();
      const updatedDb: AppDatabase = {
        ...baseDb,
        relawan: [newRelawan, ...(baseDb.relawan || [])],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedDb));
    } catch {
      // Ignore storage error
    }

    onSyncedSubmit?.(newRelawan);
    setSubmittedRecord(newRelawan);
  };

  return (
    <div className="min-h-screen aisle-canvas py-8 px-4 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-emerald-200 bg-white shadow-xs shrink-0">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg"
                alt="Yayasan Cahaya Wirabangsa"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                SITAKA · Yayasan Cahaya Wirabangsa
              </p>
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                Formulir Pendaftaran Relawan &amp; SDM Dapur SPPG
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Sistem SITAKA</span>
          </button>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-xl">
          {submittedRecord ? (
            <div className="py-8 text-center max-w-lg mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-[#15803D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Pendaftaran Relawan Berhasil Disimpan!
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Data atas nama <strong>{submittedRecord.Nama_Lengkap}</strong> ({submittedRecord.Peran_Struktur} ·{' '}
                  {submittedRecord.Dapur_SPPG}) telah langsung tersinkron ke daftar Relawan &amp; SDM SITAKA dengan ID{' '}
                  <span className="font-mono font-semibold text-[#15803D]">{submittedRecord.ID}</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRecord(null);
                    setFormKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Daftarkan Relawan Lainnya</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToApp}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                >
                  Masuk ke Dashboard SITAKA
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="pb-3 border-b border-slate-100">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Lengkapi Biodata Calon Relawan / SDM
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Isi data diri sesuai KTP. Setelah dikirim, data Anda otomatis masuk ke manajemen SDM Dapur SPPG.
                </p>
              </div>
              <RelawanFormFields
                key={formKey}
                initialItem={null}
                dapurNames={dapurNames}
                onSubmitRecord={handlePublicSubmit}
                submitLabel="Kirim Formulir Pendaftaran"
                isPublicMode
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
