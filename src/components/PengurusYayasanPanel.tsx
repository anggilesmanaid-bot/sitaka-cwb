import React, { useState } from 'react';
import { Pencil, Plus, Trash2, UserCheck, Users, X } from 'lucide-react';

export interface PengurusYayasan {
  id: string;
  nama: string;
  jabatan: 'Pembina' | 'Pengawas' | 'Ketua Yayasan' | 'Sekretaris' | 'Bendahara' | 'Bidang Operasional' | 'Anggota';
  subJabatan: string;
  nik: string;
  telepon: string;
  pendidikan: string;
  status: 'Aktif' | 'Cuti' | 'Non-Aktif';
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

export function savePengurusYayasan(items: PengurusYayasan[]): boolean {
  try {
    localStorage.setItem(PENGURUS_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

interface PengurusYayasanPanelProps {
  namaYayasan: string;
}

export function PengurusYayasanPanel({ namaYayasan }: PengurusYayasanPanelProps) {
  const [pengurusList, setPengurusList] = useState<PengurusYayasan[]>(loadPengurusYayasan);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PengurusYayasan | null>(null);

  const handleSaveRecord = (record: PengurusYayasan) => {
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

  const handleDeleteRecord = (id: string) => {
    if (!window.confirm('Yakin ingin menghapus data pengurus yayasan ini?')) return;
    const next = pengurusList.filter((p) => p.id !== id);
    setPengurusList(next);
    savePengurusYayasan(next);
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: PengurusYayasan) => {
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
                {namaYayasan} · Susunan Pembina, Pengurus Harian, Pengawas, dan Bidang Operasional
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
                <th className="py-3 px-6">Nama &amp; Pendidikan</th>
                <th className="py-3 px-4">Jabatan Yayasan</th>
                <th className="py-3 px-4">Kontak / NIK</th>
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

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#15803D] font-semibold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
                          {initials || 'PY'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{p.nama}</p>
                          <p className="text-[11px] text-slate-400 truncate">{p.pendidikan}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{p.jabatan}</p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[220px]">
                        {p.subJabatan}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                      <p className="font-semibold text-slate-800">{p.telepon}</p>
                      <p className="text-[11px] text-slate-400">NIK: {p.nik}</p>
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
                          onClick={() => openEditModal(p)}
                          title="Edit Pengurus"
                          className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(p.id)}
                          title="Hapus Pengurus"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
  const [jabatan, setJabatan] = useState<PengurusYayasan['jabatan']>(record?.jabatan || 'Ketua Yayasan');
  const [subJabatan, setSubJabatan] = useState(record?.subJabatan || '');
  const [nik, setNik] = useState(record?.nik || '');
  const [telepon, setTelepon] = useState(record?.telepon || '');
  const [pendidikan, setPendidikan] = useState(record?.pendidikan || '');
  const [status, setStatus] = useState<PengurusYayasan['status']>(record?.status || 'Aktif');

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
    });
  };

  const inputCls =
    'w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#15803D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {record ? 'Edit Pengurus Yayasan' : 'Tambah Pengurus Yayasan'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nama Lengkap &amp; Gelar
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Jabatan Utama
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nomor NIK (16 Digit)
              </label>
              <input
                type="text"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="3205xxxxxxxxxxxx"
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="text"
                value={telepon}
                onChange={(e) => setTelepon(e.target.value)}
                placeholder="08xx-xxxx-xxxx"
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Pendidikan / Latar Belakang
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
              className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              Simpan Pengurus
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
