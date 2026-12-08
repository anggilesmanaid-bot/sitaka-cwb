import React, { useEffect, useState } from 'react';
import { Eye, FileText, Pencil, Plus, Trash2, Upload, UserCheck, Users, X } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';
import { WilayahIndonesiaSelects } from './WilayahIndonesiaSelects';

export interface PengurusYayasan {
  id: string;
  nama: string;
  jabatan:
    | 'Pembina'
    | 'Pengawas'
    | 'Ketua Yayasan'
    | 'Sekretaris'
    | 'Bendahara'
    | 'Bidang Operasional'
    | 'Anggota';
  subJabatan: string;
  nik: string;
  telepon: string;
  pendidikan: string;
  status: 'Aktif' | 'Cuti' | 'Non-Aktif';
  // Data Lengkap Sesuai e-KTP
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin?: 'Laki-laki' | 'Perempuan';
  golonganDarah?: '-' | 'A' | 'B' | 'AB' | 'O';
  agama?: string;
  statusPerkawinan?: 'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati';
  pekerjaan?: string;
  kewarganegaraan?: 'WNI' | 'WNA';
  alamatKtp?: string;
  rtRw?: string;
  provinsi?: string;
  kabupaten?: string;
  kecamatan?: string;
  kelurahan?: string;
  berlakuHingga?: string;
  ktpUrl?: string;
  ktpFileName?: string;
}

export const DEFAULT_PENGURUS_YAYASAN: PengurusYayasan[] = [
  {
    id: 'p-1',
    nama: 'Dr. H. Dadang Mulyana',
    jabatan: 'Pembina',
    subJabatan: 'Ketua Dewan Pembina',
    nik: '3205123456780001',
    telepon: '0812-2345-6789',
    pendidikan: 'S3 Ilmu Sosial / Manajemen',
    status: 'Aktif',
    tempatLahir: 'Garut',
    tanggalLahir: '1968-04-12',
    jenisKelamin: 'Laki-laki',
    golonganDarah: 'O',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Dosen / Konsultan Manajemen',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Jl. Pembangunan No. 18',
    rtRw: '002/004',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN GARUT',
    kecamatan: 'TAROGONG KIDUL',
    kelurahan: 'JAYAWARAS',
    berlakuHingga: 'SEUMUR HIDUP',
  },
  {
    id: 'p-2',
    nama: 'Drs. Asep Saepudin',
    jabatan: 'Pengawas',
    subJabatan: 'Ketua Dewan Pengawas',
    nik: '3205123456780002',
    telepon: '0813-3456-7890',
    pendidikan: 'S2 Hukum Administrasi',
    status: 'Aktif',
    tempatLahir: 'Bandung',
    tanggalLahir: '1970-09-21',
    jenisKelamin: 'Laki-laki',
    golonganDarah: 'A',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Wiraswasta',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Jl. Merdeka No. 45',
    rtRw: '001/003',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN GARUT',
    kecamatan: 'GARUT KOTA',
    kelurahan: 'PAKUWON',
    berlakuHingga: 'SEUMUR HIDUP',
  },
  {
    id: 'p-3',
    nama: 'R. Rizal Alam Arsyad, S.H.',
    jabatan: 'Ketua Yayasan',
    subJabatan: 'Ketua Umum / Penanggung Jawab SPPG',
    nik: '3205123456780003',
    telepon: '0852-2083-5798',
    pendidikan: 'S1 Ilmu Hukum',
    status: 'Aktif',
    tempatLahir: 'Garut',
    tanggalLahir: '1984-06-15',
    jenisKelamin: 'Laki-laki',
    golonganDarah: 'B',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Ketua Yayasan / Advokat',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Jl. Inpres No. 28',
    rtRw: '003/002',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN GARUT',
    kecamatan: 'BL. LIMBANGAN',
    kelurahan: 'LIMBANGAN TENGAH',
    berlakuHingga: 'SEUMUR HIDUP',
  },
  {
    id: 'p-4',
    nama: 'Hj. Siti Aminah, S.Pd.',
    jabatan: 'Sekretaris',
    subJabatan: 'Sekretaris Yayasan & Administrasi',
    nik: '3205123456780004',
    telepon: '0812-8765-4321',
    pendidikan: 'S1 Pendidikan Pendirian',
    status: 'Aktif',
    tempatLahir: 'Garut',
    tanggalLahir: '1980-11-08',
    jenisKelamin: 'Perempuan',
    golonganDarah: 'O',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Tenaga Pendidik',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Kp. Kaum Kidul No. 11',
    rtRw: '002/001',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN GARUT',
    kecamatan: 'BL. LIMBANGAN',
    kelurahan: 'LIMBANGAN TIMUR',
    berlakuHingga: 'SEUMUR HIDUP',
  },
  {
    id: 'p-5',
    nama: 'H. Dasep Suryana, S.E.',
    jabatan: 'Bendahara',
    subJabatan: 'Bendahara Umum / Keuangan Yayasan',
    nik: '3205123456780005',
    telepon: '0813-9876-5432',
    pendidikan: 'S1 Akuntansi & Keuangan',
    status: 'Aktif',
    tempatLahir: 'Tasikmalaya',
    tanggalLahir: '1979-02-19',
    jenisKelamin: 'Laki-laki',
    golonganDarah: 'AB',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Akuntan',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Jl. Raya Limbangan No. 72',
    rtRw: '004/005',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN GARUT',
    kecamatan: 'BL. LIMBANGAN',
    kelurahan: 'LIMBANGAN BARAT',
    berlakuHingga: 'SEUMUR HIDUP',
  },
  {
    id: 'p-6',
    nama: 'Ir. Ridwan Kamil Fauzi',
    jabatan: 'Bidang Operasional',
    subJabatan: 'Koordinator Teknis Dapur & Logistik SPPG',
    nik: '3205123456780006',
    telepon: '0878-1122-3344',
    pendidikan: 'S1 Teknik Industri',
    status: 'Aktif',
    tempatLahir: 'Bandung',
    tanggalLahir: '1987-08-24',
    jenisKelamin: 'Laki-laki',
    golonganDarah: 'A',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Konsultan Operasional',
    kewarganegaraan: 'WNI',
    alamatKtp: 'Komplek Bumi Asri Blok C4',
    rtRw: '005/002',
    provinsi: 'JAWA BARAT',
    kabupaten: 'KABUPATEN BANDUNG',
    kecamatan: 'CILEUNYI',
    kelurahan: 'CIBIRU HILIR',
    berlakuHingga: 'SEUMUR HIDUP',
  },
];

const PENGURUS_STORAGE_KEY = 'sitaka_pengurus_yayasan_v1';

export function loadPengurusYayasan(): PengurusYayasan[] {
  try {
    const raw = localStorage.getItem(PENGURUS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PengurusYayasan[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return DEFAULT_PENGURUS_YAYASAN;
}

export function savePengurusYayasan(
  items: PengurusYayasan[],
  options?: { silent?: boolean }
): boolean {
  try {
    localStorage.setItem(PENGURUS_STORAGE_KEY, JSON.stringify(items));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(options?.silent ? 'sitaka-pengurus-synced' : 'sitaka-pengurus-updated')
      );
    }
    return true;
  } catch {
    return false;
  }
}

interface PengurusYayasanPanelProps {
  namaYayasan: string;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function PengurusYayasanPanel({
  namaYayasan,
  canEdit = true,
  canDelete = true,
}: PengurusYayasanPanelProps) {
  const confirm = useConfirm();
  const [pengurusList, setPengurusList] = useState<PengurusYayasan[]>(loadPengurusYayasan);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PengurusYayasan | null>(null);
  const [viewingRecord, setViewingRecord] = useState<PengurusYayasan | null>(null);

  useEffect(() => {
    const handleSynced = () => {
      setPengurusList(loadPengurusYayasan());
    };
    window.addEventListener('sitaka-pengurus-synced', handleSynced);
    return () => {
      window.removeEventListener('sitaka-pengurus-synced', handleSynced);
    };
  }, []);

  const handleSaveRecord = (record: PengurusYayasan) => {
    if (editingRecord && !canEdit) return;
    let next: PengurusYayasan[];
    if (editingRecord) {
      next = pengurusList.map((p) => (p.id === record.id ? record : p));
    } else {
      next = [{ ...record, id: `p-${Date.now()}` }, ...pengurusList];
    }
    setPengurusList(next);
    savePengurusYayasan(next);
    setModalOpen(false);
    setEditingRecord(null);
  };

  const handleDeleteRecord = async (item: PengurusYayasan) => {
    if (!canDelete) return;
    const ok = await confirm({
      title: 'Hapus Pengurus Yayasan',
      message: `Yakin ingin menghapus data pengurus "${item.nama}"?`,
      confirmLabel: 'Hapus',
    });
    if (!ok) return;
    const next = pengurusList.filter((p) => p.id !== item.id);
    setPengurusList(next);
    savePengurusYayasan(next);
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: PengurusYayasan) => {
    if (!canEdit) return;
    setEditingRecord(rec);
    setModalOpen(true);
  };

  const activeCount = pengurusList.filter((p) => p.status === 'Aktif').length;

  return (
    <>
      <section
        aria-label="Data Pengurus Yayasan"
        className="aisle-card rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-emerald-200/80 text-[#15803D] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900 truncate">
                Data Pengurus Yayasan
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {namaYayasan} · Susunan Pembina, Pengurus Harian, Pengawas &amp; Identitas KTP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="px-2.5 py-1 rounded-xl bg-[#ECFDF5] text-[#15803D] text-xs font-semibold tabular-nums">
              {activeCount} Pengurus Aktif
            </span>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pengurus</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Nama &amp; Identitas KTP</th>
                <th className="py-3 px-4">Jabatan Yayasan</th>
                <th className="py-3 px-4">Kontak / NIK</th>
                <th className="py-3 px-4">Domisili KTP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pengurusList.map((p) => {
                const initials = p.nama
                  .replace(/^(Dr\.|Drs\.|Ir\.|H\.|Hj\.)\s*/g, '')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                const wilayahRingkas = [p.kelurahan, p.kecamatan, p.kabupaten]
                  .filter(Boolean)
                  .join(', ');

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#15803D] font-semibold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
                          {initials || 'PY'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{p.nama}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {p.pendidikan || '-'}
                            {p.tempatLahir || p.tanggalLahir
                              ? ` · ${p.tempatLahir || ''}${p.tanggalLahir ? `, ${p.tanggalLahir}` : ''}`
                              : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{p.jabatan}</p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                        {p.subJabatan}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                      <p className="font-semibold text-slate-800">{p.telepon}</p>
                      <p className="text-[11px] text-slate-400">NIK: {p.nik}</p>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 max-w-[210px]">
                      <p className="text-[11.5px] font-medium text-slate-800 truncate">
                        {p.alamatKtp || '-'}
                      </p>
                      <p className="text-[10.5px] text-slate-400 truncate">
                        {wilayahRingkas || p.provinsi || 'Data alamat KTP'}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          p.status === 'Aktif'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'Cuti'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        <UserCheck className="w-3 h-3" />
                        <span>{p.status}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingRecord(p)}
                          title="Lihat Detail KTP Pengurus"
                          aria-label={`Lihat Detail KTP ${p.nama}`}
                          className="p-1.5 rounded-lg text-[#15803D] hover:bg-emerald-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="Edit Pengurus"
                            aria-label={`Edit ${p.nama}`}
                            className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(p)}
                            title="Hapus Pengurus"
                            aria-label={`Hapus ${p.nama}`}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <PengurusModal
          record={editingRecord}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveRecord}
        />
      )}

      {viewingRecord && (
        <PengurusDetailModal
          record={viewingRecord}
          canEdit={canEdit}
          onClose={() => setViewingRecord(null)}
          onEdit={() => {
            const target = viewingRecord;
            setViewingRecord(null);
            openEditModal(target);
          }}
        />
      )}
    </>
  );
}

interface PengurusModalProps {
  record: PengurusYayasan | null;
  onClose: () => void;
  onSave: (record: PengurusYayasan) => void;
}

function PengurusModal({ record, onClose, onSave }: PengurusModalProps) {
  const [nama, setNama] = useState(record?.nama || '');
  const [jabatan, setJabatan] = useState<PengurusYayasan['jabatan']>(
    record?.jabatan || 'Ketua Yayasan'
  );
  const [subJabatan, setSubJabatan] = useState(record?.subJabatan || '');
  const [nik, setNik] = useState(record?.nik || '');
  const [telepon, setTelepon] = useState(record?.telepon || '');
  const [pendidikan, setPendidikan] = useState(record?.pendidikan || '');
  const [status, setStatus] = useState<PengurusYayasan['status']>(record?.status || 'Aktif');

  // e-KTP fields
  const [tempatLahir, setTempatLahir] = useState(record?.tempatLahir || '');
  const [tanggalLahir, setTanggalLahir] = useState(record?.tanggalLahir || '');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>(
    record?.jenisKelamin || 'Laki-laki'
  );
  const [golonganDarah, setGolonganDarah] = useState<'-' | 'A' | 'B' | 'AB' | 'O'>(
    record?.golonganDarah || '-'
  );
  const [agama, setAgama] = useState(record?.agama || 'Islam');
  const [statusPerkawinan, setStatusPerkawinan] = useState<
    'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati'
  >(record?.statusPerkawinan || 'Kawin');
  const [pekerjaan, setPekerjaan] = useState(record?.pekerjaan || '');
  const [kewarganegaraan, setKewarganegaraan] = useState<'WNI' | 'WNA'>(
    record?.kewarganegaraan || 'WNI'
  );
  const [alamatKtp, setAlamatKtp] = useState(record?.alamatKtp || '');
  const [rtRw, setRtRw] = useState(record?.rtRw || '');
  const [provinsi, setProvinsi] = useState(record?.provinsi || '');
  const [kabupaten, setKabupaten] = useState(record?.kabupaten || '');
  const [kecamatan, setKecamatan] = useState(record?.kecamatan || '');
  const [kelurahan, setKelurahan] = useState(record?.kelurahan || '');
  const [berlakuHingga, setBerlakuHingga] = useState(record?.berlakuHingga || 'SEUMUR HIDUP');
  const [ktpUrl, setKtpUrl] = useState(record?.ktpUrl || '');
  const [ktpFileName, setKtpFileName] = useState(record?.ktpFileName || '');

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
    if (!nama.trim()) return;
    onSave({
      id: record ? record.id : `p-${Date.now()}`,
      nama: nama.trim(),
      jabatan,
      subJabatan: subJabatan.trim(),
      nik: nik.trim(),
      telepon: telepon.trim(),
      pendidikan: pendidikan.trim(),
      status,
      tempatLahir: tempatLahir.trim(),
      tanggalLahir,
      jenisKelamin,
      golonganDarah,
      agama,
      statusPerkawinan,
      pekerjaan: pekerjaan.trim(),
      kewarganegaraan,
      alamatKtp: alamatKtp.trim(),
      rtRw: rtRw.trim(),
      provinsi,
      kabupaten,
      kecamatan,
      kelurahan,
      berlakuHingga: berlakuHingga.trim() || 'SEUMUR HIDUP',
      ktpUrl,
      ktpFileName,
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
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 border border-slate-200 shadow-2xl max-h-[92vh] overflow-y-auto column-scroll space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {record ? 'Edit Pengurus Yayasan (Data KTP)' : 'Tambah Pengurus Yayasan (Data Lengkap KTP)'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Lengkapi struktur jabatan yayasan beserta identitas lengkap sesuai e-KTP.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Bagian 1: Identitas Sesuai KTP */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              1. Identitas Lengkap Sesuai e-KTP
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nomor Induk Kependudukan (NIK 16 Digit) *
                </label>
                <input
                  type="text"
                  required
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="3205xxxxxxxxxxxx"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nama Lengkap (Sesuai KTP &amp; Gelar) *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: R. Rizal Alam Arsyad, S.H."
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tempat Lahir *
                </label>
                <input
                  type="text"
                  required
                  value={tempatLahir}
                  onChange={(e) => setTempatLahir(e.target.value)}
                  placeholder="Contoh: Garut"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tanggal Lahir *
                </label>
                <input
                  type="date"
                  required
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jenis Kelamin *
                  </label>
                  <select
                    value={jenisKelamin}
                    onChange={(e) =>
                      setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')
                    }
                    className={inputCls}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Gol. Darah
                  </label>
                  <select
                    value={golonganDarah}
                    onChange={(e) =>
                      setGolonganDarah(e.target.value as '-' | 'A' | 'B' | 'AB' | 'O')
                    }
                    className={inputCls}
                  >
                    <option value="-">-</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="O">O</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Agama *
                </label>
                <select value={agama} onChange={(e) => setAgama(e.target.value)} className={inputCls}>
                  <option value="Islam">Islam</option>
                  <option value="Kristen">Kristen</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Status Perkawinan *
                </label>
                <select
                  value={statusPerkawinan}
                  onChange={(e) =>
                    setStatusPerkawinan(
                      e.target.value as 'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati'
                    )
                  }
                  className={inputCls}
                >
                  <option value="Belum Kawin">Belum Kawin</option>
                  <option value="Kawin">Kawin</option>
                  <option value="Cerai Hidup">Cerai Hidup</option>
                  <option value="Cerai Mati">Cerai Mati</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pekerjaan (Sesuai KTP) *
                </label>
                <input
                  type="text"
                  required
                  value={pekerjaan}
                  onChange={(e) => setPekerjaan(e.target.value)}
                  placeholder="Contoh: Wiraswasta / Advokat"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Kewarganegaraan *
                </label>
                <select
                  value={kewarganegaraan}
                  onChange={(e) => setKewarganegaraan(e.target.value as 'WNI' | 'WNA')}
                  className={inputCls}
                >
                  <option value="WNI">WNI</option>
                  <option value="WNA">WNA</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Berlaku Hingga
                </label>
                <input
                  type="text"
                  value={berlakuHingga}
                  onChange={(e) => setBerlakuHingga(e.target.value)}
                  placeholder="SEUMUR HIDUP"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  RT / RW *
                </label>
                <input
                  type="text"
                  required
                  value={rtRw}
                  onChange={(e) => setRtRw(e.target.value)}
                  placeholder="Contoh: 003/002"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Alamat Lengkap (Jalan / Kampung / Nomor Rumah sesuai KTP) *
              </label>
              <input
                type="text"
                required
                value={alamatKtp}
                onChange={(e) => setAlamatKtp(e.target.value)}
                placeholder="Contoh: Jl. Inpres No. 28"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              />
            </div>
          </div>

          {/* Bagian 2: Jabatan Yayasan, Kontak & Upload KTP */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              2. Jabatan di Yayasan &amp; Berkas KTP
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Jabatan Utama *
                </label>
                <select
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value as PengurusYayasan['jabatan'])}
                  className={inputCls}
                >
                  <option value="Pembina">Pembina</option>
                  <option value="Pengawas">Pengawas</option>
                  <option value="Ketua Yayasan">Ketua Yayasan</option>
                  <option value="Sekretaris">Sekretaris</option>
                  <option value="Bendahara">Bendahara</option>
                  <option value="Bidang Operasional">Bidang Operasional</option>
                  <option value="Anggota">Anggota</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Sub-Jabatan / Spesialisasi
                </label>
                <input
                  type="text"
                  value={subJabatan}
                  onChange={(e) => setSubJabatan(e.target.value)}
                  placeholder="Contoh: Ketua Dewan Pembina"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nomor Telepon / WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={telepon}
                  onChange={(e) => setTelepon(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pendidikan Terakhir
                </label>
                <input
                  type="text"
                  value={pendidikan}
                  onChange={(e) => setPendidikan(e.target.value)}
                  placeholder="Contoh: S1 Ilmu Hukum"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Status Keaktifan
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PengurusYayasan['status'])}
                  className={inputCls}
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Cuti">Cuti</option>
                  <option value="Non-Aktif">Non-Aktif</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Upload Foto / Scan KTP
                </label>
                <label className="flex items-center justify-between gap-2 w-full bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 cursor-pointer transition-colors">
                  <span className="truncate">
                    {ktpFileName || 'Pilih file JPG/PNG/PDF...'}
                  </span>
                  <Upload className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleKtpUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs"
            >
              Simpan Data Pengurus
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PengurusDetailModal({
  record,
  canEdit,
  onClose,
  onEdit,
}: {
  record: PengurusYayasan;
  canEdit: boolean;
  onClose: () => void;
  onEdit: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-[#15803D]">
              {record.jabatan} · {record.subJabatan || 'Pengurus Yayasan'}
            </p>
            <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">{record.nama}</h3>
            <p className="text-xs font-mono text-slate-500 tabular-nums">NIK: {record.nik}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <dl className="space-y-2">
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Tempat, Tgl Lahir</dt>
              <dd className="font-medium text-slate-900 text-right">
                {record.tempatLahir || '-'}, {record.tanggalLahir || '-'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Jenis Kelamin / Gol. Darah</dt>
              <dd className="font-medium text-slate-900 text-right">
                {record.jenisKelamin || '-'} · Gol. {record.golonganDarah || '-'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Agama</dt>
              <dd className="font-medium text-slate-900 text-right">{record.agama || '-'}</dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Status Perkawinan</dt>
              <dd className="font-medium text-slate-900 text-right">
                {record.statusPerkawinan || '-'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-slate-500">Pekerjaan</dt>
              <dd className="font-medium text-slate-900 text-right">{record.pekerjaan || '-'}</dd>
            </div>
          </dl>

          <dl className="space-y-2">
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Kewarganegaraan</dt>
              <dd className="font-medium text-slate-900 text-right">
                {record.kewarganegaraan || 'WNI'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Berlaku Hingga</dt>
              <dd className="font-medium text-slate-900 text-right">
                {record.berlakuHingga || 'SEUMUR HIDUP'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
              <dt className="text-slate-500">Telepon / WhatsApp</dt>
              <dd className="font-mono font-semibold text-slate-900 text-right">
                {record.telepon}
              </dd>
            </div>
            <div className="py-1.5 space-y-1">
              <dt className="text-slate-500">Alamat Lengkap KTP</dt>
              <dd className="font-medium text-slate-900 leading-relaxed">
                {record.alamatKtp || '-'} {record.rtRw ? `RT/RW ${record.rtRw}` : ''}
                <span className="block text-slate-500 font-normal">
                  {[record.kelurahan, record.kecamatan, record.kabupaten, record.provinsi]
                    .filter(Boolean)
                    .join(', ') || '-'}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <FileText className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Salinan e-KTP</span>
          </div>
          {record.ktpUrl ? (
            record.ktpUrl.startsWith('data:application/pdf') ? (
              <iframe
                src={record.ktpUrl}
                title={`KTP ${record.nama}`}
                className="w-full h-64 rounded-xl border border-slate-200"
              />
            ) : (
              <img
                src={record.ktpUrl}
                alt={`KTP ${record.nama}`}
                className="w-full max-h-64 object-contain rounded-xl bg-slate-50 border border-slate-200"
              />
            )
          ) : (
            <p className="text-xs text-slate-400">Belum ada berkas KTP yang diunggah.</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Data KTP</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
