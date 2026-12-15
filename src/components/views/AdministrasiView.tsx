import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Inbox,
  Mail,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdministrasiAgenda,
  AdministrasiDokumen,
  AdministrasiSubTab,
  AdministrasiSurat,
  DapurComputed,
  JenisAgendaAdministrasi,
  JenisSuratAdministrasi,
  KategoriDokumenAdministrasi,
  PrioritasSuratAdministrasi,
  StatusAgendaAdministrasi,
  StatusDokumenAdministrasi,
  StatusSuratAdministrasi,
} from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { ExportMenuButton } from '../ExportMenuButton';

interface AdministrasiViewProps {
  activeSubTab: AdministrasiSubTab;
  onChangeSubTab: (sub: AdministrasiSubTab) => void;
  suratList: AdministrasiSurat[];
  dokumenList: AdministrasiDokumen[];
  agendaList: AdministrasiAgenda[];
  dapurList: DapurComputed[];
  onSaveSurat: (record: Omit<AdministrasiSurat, 'ID'> & { ID?: string }) => void;
  onDeleteSurat: (id: string) => void;
  onSaveDokumen: (record: Omit<AdministrasiDokumen, 'ID'> & { ID?: string }) => void;
  onDeleteDokumen: (id: string) => void;
  onSaveAgenda: (record: Omit<AdministrasiAgenda, 'ID'> & { ID?: string }) => void;
  onDeleteAgenda: (id: string) => void;
  onNotify: (msg: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

const MAX_ATTACHMENT_BYTES = 700 * 1024; // ~700 KB safe for localStorage & Firestore 1 MB doc limit

const KATEGORI_DOKUMEN_OPTIONS: KategoriDokumenAdministrasi[] = [
  'SK Pengurus',
  'PKS Mitra',
  'Perizinan BGN',
  'Akta & Legalitas',
  'SOP & Juknis',
  'Lainnya',
];

const STATUS_DOKUMEN_OPTIONS: StatusDokumenAdministrasi[] = [
  'Aktif',
  'Segera Berakhir',
  'Kedaluwarsa',
  'Dalam Proses',
];

const JENIS_AGENDA_OPTIONS: JenisAgendaAdministrasi[] = [
  'Rapat Pengurus',
  'Rapat Koordinasi SPPG',
  'Audit & Evaluasi',
  'Sosialisasi',
  'Lainnya',
];

const STATUS_AGENDA_OPTIONS: StatusAgendaAdministrasi[] = [
  'Terjadwal',
  'Berlangsung',
  'Selesai',
  'Ditunda',
];

const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

function getSuratStatusBadge(status: StatusSuratAdministrasi) {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-50 text-[#15803D] border-emerald-200';
    case 'Diproses':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Diarsipkan':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-200';
  }
}

function getPrioritasBadge(prioritas: PrioritasSuratAdministrasi) {
  switch (prioritas) {
    case 'Segera':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Penting':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

function getDokumenStatusBadge(status: StatusDokumenAdministrasi) {
  switch (status) {
    case 'Aktif':
      return 'bg-emerald-50 text-[#15803D] border-emerald-200';
    case 'Segera Berakhir':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Kedaluwarsa':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-200';
  }
}

function getAgendaStatusBadge(status: StatusAgendaAdministrasi) {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-50 text-[#15803D] border-emerald-200';
    case 'Berlangsung':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Ditunda':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function AdministrasiView({
  activeSubTab,
  onChangeSubTab,
  suratList,
  dokumenList,
  agendaList,
  dapurList,
  onSaveSurat,
  onDeleteSurat,
  onSaveDokumen,
  onDeleteDokumen,
  onSaveAgenda,
  onDeleteAgenda,
  onNotify,
  canEdit = true,
  canDelete = true,
}: AdministrasiViewProps) {
  const confirm = useConfirm();

  const unitTerkaitOptions = useMemo(() => {
    return [
      'Yayasan Pusat',
      'Semua Dapur / Yayasan',
      ...dapurList.map((d) => d.Nama_Dapur),
    ];
  }, [dapurList]);

  // Search & Filter states
  const [searchSurat, setSearchSurat] = useState('');
  const [filterJenisSurat, setFilterJenisSurat] = useState<'ALL' | JenisSuratAdministrasi>('ALL');
  const [filterStatusSurat, setFilterStatusSurat] = useState<'ALL' | StatusSuratAdministrasi>('ALL');

  const [searchDokumen, setSearchDokumen] = useState('');
  const [filterKategoriDokumen, setFilterKategoriDokumen] = useState<
    'ALL' | KategoriDokumenAdministrasi
  >('ALL');
  const [filterStatusDokumen, setFilterStatusDokumen] = useState<
    'ALL' | StatusDokumenAdministrasi
  >('ALL');

  const [searchAgenda, setSearchAgenda] = useState('');
  const [filterJenisAgenda, setFilterJenisAgenda] = useState<'ALL' | JenisAgendaAdministrasi>(
    'ALL'
  );
  const [filterStatusAgenda, setFilterStatusAgenda] = useState<'ALL' | StatusAgendaAdministrasi>(
    'ALL'
  );

  // Modals
  const [suratModal, setSuratModal] = useState<{
    open: boolean;
    editing: AdministrasiSurat | null;
  }>({ open: false, editing: null });

  const [dokumenModal, setDokumenModal] = useState<{
    open: boolean;
    editing: AdministrasiDokumen | null;
  }>({ open: false, editing: null });

  const [agendaModal, setAgendaModal] = useState<{
    open: boolean;
    editing: AdministrasiAgenda | null;
  }>({ open: false, editing: null });

  const [detailSurat, setDetailSurat] = useState<AdministrasiSurat | null>(null);

  const [previewAttachment, setPreviewAttachment] = useState<{
    title: string;
    subtitle: string;
    fileName: string;
    url: string;
  } | null>(null);

  const [detailAgenda, setDetailAgenda] = useState<AdministrasiAgenda | null>(null);

  // KPI Metrics
  const kpi = useMemo(() => {
    const suratMasuk = suratList.filter((s) => s.Jenis === 'Surat Masuk').length;
    const suratKeluar = suratList.filter((s) => s.Jenis === 'Surat Keluar').length;
    const suratDiproses = suratList.filter((s) => s.Status === 'Diproses' || s.Status === 'Draft').length;
    const dokAktif = dokumenList.filter((d) => d.Status === 'Aktif').length;
    const dokPerluPerhatian = dokumenList.filter(
      (d) => d.Status === 'Segera Berakhir' || d.Status === 'Kedaluwarsa'
    ).length;
    const agendaTerjadwal = agendaList.filter(
      (a) => a.Status === 'Terjadwal' || a.Status === 'Berlangsung'
    ).length;

    return {
      totalSurat: suratList.length,
      suratMasuk,
      suratKeluar,
      suratDiproses,
      dokAktif,
      dokPerluPerhatian,
      totalDokumen: dokumenList.length,
      agendaTerjadwal,
      totalAgenda: agendaList.length,
    };
  }, [suratList, dokumenList, agendaList]);

  // Filtered Lists
  const filteredSurat = useMemo(() => {
    const q = searchSurat.trim().toLowerCase();
    return [...suratList]
      .sort((a, b) => (b.Tanggal || '').localeCompare(a.Tanggal || ''))
      .filter((s) => {
        if (filterJenisSurat !== 'ALL' && s.Jenis !== filterJenisSurat) return false;
        if (filterStatusSurat !== 'ALL' && s.Status !== filterStatusSurat) return false;
        if (!q) return true;
        return (
          s.Nomor_Surat.toLowerCase().includes(q) ||
          s.Perihal.toLowerCase().includes(q) ||
          s.Instansi_Pihak.toLowerCase().includes(q) ||
          s.Dapur_Terkait.toLowerCase().includes(q) ||
          s.Penanggung_Jawab.toLowerCase().includes(q)
        );
      });
  }, [suratList, searchSurat, filterJenisSurat, filterStatusSurat]);

  const filteredDokumen = useMemo(() => {
    const q = searchDokumen.trim().toLowerCase();
    return [...dokumenList]
      .sort((a, b) => (a.Tanggal_Berlaku || '').localeCompare(b.Tanggal_Berlaku || ''))
      .filter((d) => {
        if (filterKategoriDokumen !== 'ALL' && d.Kategori !== filterKategoriDokumen) return false;
        if (filterStatusDokumen !== 'ALL' && d.Status !== filterStatusDokumen) return false;
        if (!q) return true;
        return (
          d.Nomor_Dokumen.toLowerCase().includes(q) ||
          d.Nama_Dokumen.toLowerCase().includes(q) ||
          d.Instansi_Penerbit.toLowerCase().includes(q) ||
          d.Dapur_Terkait.toLowerCase().includes(q) ||
          d.Penanggung_Jawab.toLowerCase().includes(q)
        );
      });
  }, [dokumenList, searchDokumen, filterKategoriDokumen, filterStatusDokumen]);

  const filteredAgenda = useMemo(() => {
    const q = searchAgenda.trim().toLowerCase();
    return [...agendaList]
      .sort((a, b) => (b.Tanggal || '').localeCompare(a.Tanggal || ''))
      .filter((a) => {
        if (filterJenisAgenda !== 'ALL' && a.Jenis !== filterJenisAgenda) return false;
        if (filterStatusAgenda !== 'ALL' && a.Status !== filterStatusAgenda) return false;
        if (!q) return true;
        return (
          a.Judul_Kegiatan.toLowerCase().includes(q) ||
          a.Lokasi.toLowerCase().includes(q) ||
          a.Dapur_Terkait.toLowerCase().includes(q) ||
          a.Pemimpin_Rapat.toLowerCase().includes(q) ||
          a.Keputusan_Ringkas.toLowerCase().includes(q)
        );
      });
  }, [agendaList, searchAgenda, filterJenisAgenda, filterStatusAgenda]);

  return (
    <div className="space-y-6">
      {/* Sub-Tab Switcher Bar */}
      <div className="glass-panel rounded-2xl p-2 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sub menu Administrasi"
          className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'surat'}
            onClick={() => onChangeSubTab('surat')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'surat'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Surat Menyurat</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                activeSubTab === 'surat'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-[#15803D]'
              }`}
            >
              {suratList.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'dokumen'}
            onClick={() => onChangeSubTab('dokumen')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'dokumen'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Legalitas &amp; Dokumen</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                activeSubTab === 'dokumen'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-[#15803D]'
              }`}
            >
              {dokumenList.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'agenda'}
            onClick={() => onChangeSubTab('agenda')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'agenda'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Agenda &amp; Notulensi</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                activeSubTab === 'agenda'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-[#15803D]'
              }`}
            >
              {agendaList.length}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="aisle-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Arsip Surat</span>
            <Mail className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {kpi.totalSurat}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {kpi.suratMasuk} masuk · {kpi.suratKeluar} keluar · {kpi.suratDiproses} diproses
          </p>
        </div>

        <div className="aisle-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Dokumen Aktif</span>
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#15803D] tabular-nums">
            {kpi.dokAktif}
            <span className="text-xs font-semibold text-slate-400 ml-1">
              / {kpi.totalDokumen}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">SK, PKS Mitra &amp; Perizinan BGN</p>
        </div>

        <div className="aisle-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Perlu Perpanjangan</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                kpi.dokPerluPerhatian > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold tabular-nums ${
              kpi.dokPerluPerhatian > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {kpi.dokPerluPerhatian}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Segera berakhir / kedaluwarsa</p>
        </div>

        <div className="aisle-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Agenda Berjalan</span>
            <ClipboardList className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {kpi.agendaTerjadwal}
            <span className="text-xs font-semibold text-slate-400 ml-1">
              / {kpi.totalAgenda}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Terjadwal &amp; notulensi rapat</p>
        </div>
      </div>

      {/* TAB 1: SURAT MENYURAT */}
      {activeSubTab === 'surat' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Buku Agenda Surat Masuk &amp; Surat Keluar
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat korespondensi resmi Yayasan Cahaya Wirabangsa dan unit Dapur SPPG beserta lampiran berkas.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ExportMenuButton
                filenameBase="administrasi_surat_sitaka"
                title="Buku Agenda Surat Menyurat Yayasan Cahaya Wirabangsa"
                subtitle={`Total ${filteredSurat.length} arsip surat`}
                sheetName="Surat Menyurat"
                getRows={() =>
                  filteredSurat.map((s) => ({
                    Nomor_Surat: s.Nomor_Surat,
                    Jenis: s.Jenis,
                    Tanggal: s.Tanggal,
                    Perihal: s.Perihal,
                    Instansi_Pihak: s.Instansi_Pihak,
                    Unit_Dapur: s.Dapur_Terkait,
                    Penanggung_Jawab: s.Penanggung_Jawab,
                    Prioritas: s.Prioritas,
                    Status: s.Status,
                    Catatan: s.Catatan || '',
                  }))
                }
              />

              {canEdit && (
                <button
                  type="button"
                  onClick={() => setSuratModal({ open: true, editing: null })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Catat Surat</span>
                </button>
              )}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchSurat}
                onChange={(e) => setSearchSurat(e.target.value)}
                placeholder="Cari nomor surat, perihal, instansi..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <select
              value={filterJenisSurat}
              onChange={(e) =>
                setFilterJenisSurat(e.target.value as 'ALL' | JenisSuratAdministrasi)
              }
              aria-label="Filter jenis surat"
              className={inputCls}
            >
              <option value="ALL">Semua Jenis Surat</option>
              <option value="Surat Masuk">Surat Masuk</option>
              <option value="Surat Keluar">Surat Keluar</option>
            </select>
            <select
              value={filterStatusSurat}
              onChange={(e) =>
                setFilterStatusSurat(e.target.value as 'ALL' | StatusSuratAdministrasi)
              }
              aria-label="Filter status surat"
              className={inputCls}
            >
              <option value="ALL">Semua Status</option>
              <option value="Draft">Draft</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
              <option value="Diarsipkan">Diarsipkan</option>
            </select>
          </div>

          {/* Table */}
          {filteredSurat.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              Belum ada arsip surat yang sesuai dengan filter saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Tanggal &amp; Nomor</th>
                    <th className="py-2.5 px-3">Jenis</th>
                    <th className="py-2.5 px-3">Perihal &amp; Instansi</th>
                    <th className="py-2.5 px-3">Unit / PIC</th>
                    <th className="py-2.5 px-3">Prioritas &amp; Status</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredSurat.map((item) => (
                    <tr key={item.ID} className="hover:bg-white/50 transition-colors">
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <p className="font-mono text-[11px] font-semibold text-slate-900">
                          {item.Nomor_Surat}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.Tanggal}</p>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                            item.Jenis === 'Surat Masuk'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-emerald-50 text-[#15803D] border-emerald-200'
                          }`}
                        >
                          {item.Jenis === 'Surat Masuk' ? (
                            <Inbox className="w-3 h-3" />
                          ) : (
                            <Send className="w-3 h-3" />
                          )}
                          <span>{item.Jenis}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 align-top max-w-xs">
                        <p className="font-semibold text-slate-900 leading-snug">{item.Perihal}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.Instansi_Pihak}</p>
                        {item.Catatan && (
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                            {item.Catatan}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <p className="font-medium text-slate-800">{item.Dapur_Terkait}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          PIC: {item.Penanggung_Jawab}
                        </p>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap space-y-1">
                        <div>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${getSuratStatusBadge(
                              item.Status
                            )}`}
                          >
                            {item.Status}
                          </span>
                        </div>
                        <div>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${getPrioritasBadge(
                              item.Prioritas
                            )}`}
                          >
                            {item.Prioritas}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailSurat(item)}
                            title={`Lihat Detail ${item.Nomor_Surat}`}
                            aria-label={`Lihat Detail ${item.Nomor_Surat}`}
                            className="p-1.5 rounded-lg text-[#15803D] hover:bg-emerald-50 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {item.Lampiran_Url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewAttachment({
                                  title: item.Perihal,
                                  subtitle: `${item.Nomor_Surat} · ${item.Instansi_Pihak}`,
                                  fileName: item.Lampiran_File_Name || 'lampiran_surat',
                                  url: item.Lampiran_Url!,
                                })
                              }
                              title="Lihat Lampiran"
                              aria-label="Lihat Lampiran Surat"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-[#15803D] transition-colors"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setSuratModal({ open: true, editing: item })}
                              title="Edit Surat"
                              aria-label="Edit Surat"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Hapus Arsip Surat',
                                  message: `Hapus surat "${item.Nomor_Surat} - ${item.Perihal}"?`,
                                  confirmLabel: 'Hapus',
                                });
                                if (ok) onDeleteSurat(item.ID);
                              }}
                              title="Hapus Surat"
                              aria-label="Hapus Surat"
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LEGALITAS & DOKUMEN */}
      {activeSubTab === 'dokumen' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Arsip Legalitas, SK Pengurus, PKS Mitra &amp; Perizinan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantau masa berlaku akta, SK, perjanjian kerja sama (PKS), SLHS, dan SOP operasional SPPG.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ExportMenuButton
                filenameBase="administrasi_dokumen_sitaka"
                title="Daftar Dokumen Legalitas & Perizinan Yayasan Cahaya Wirabangsa"
                subtitle={`Total ${filteredDokumen.length} dokumen tercatat`}
                sheetName="Legalitas & Dokumen"
                getRows={() =>
                  filteredDokumen.map((d) => ({
                    Nomor_Dokumen: d.Nomor_Dokumen,
                    Nama_Dokumen: d.Nama_Dokumen,
                    Kategori: d.Kategori,
                    Instansi_Penerbit: d.Instansi_Penerbit,
                    Tanggal_Terbit: d.Tanggal_Terbit,
                    Berlaku_Sampai: d.Tanggal_Berlaku,
                    Unit_Terkait: d.Dapur_Terkait,
                    Penanggung_Jawab: d.Penanggung_Jawab,
                    Status: d.Status,
                    Catatan: d.Catatan || '',
                  }))
                }
              />

              {canEdit && (
                <button
                  type="button"
                  onClick={() => setDokumenModal({ open: true, editing: null })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Dokumen</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchDokumen}
                onChange={(e) => setSearchDokumen(e.target.value)}
                placeholder="Cari nomor SK, PKS, nama dokumen..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <select
              value={filterKategoriDokumen}
              onChange={(e) =>
                setFilterKategoriDokumen(
                  e.target.value as 'ALL' | KategoriDokumenAdministrasi
                )
              }
              aria-label="Filter kategori dokumen"
              className={inputCls}
            >
              <option value="ALL">Semua Kategori Dokumen</option>
              {KATEGORI_DOKUMEN_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <select
              value={filterStatusDokumen}
              onChange={(e) =>
                setFilterStatusDokumen(
                  e.target.value as 'ALL' | StatusDokumenAdministrasi
                )
              }
              aria-label="Filter status dokumen"
              className={inputCls}
            >
              <option value="ALL">Semua Status Masa Berlaku</option>
              {STATUS_DOKUMEN_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {filteredDokumen.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              Belum ada dokumen legalitas atau perizinan yang cocok dengan filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDokumen.map((dok) => (
                <div
                  key={dok.ID}
                  className="aisle-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {dok.Kategori}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${getDokumenStatusBadge(
                            dok.Status
                          )}`}
                        >
                          {dok.Status}
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] text-slate-500 truncate max-w-[160px]">
                        {dok.Nomor_Dokumen}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-900 leading-snug">
                        {dok.Nama_Dokumen}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Penerbit: {dok.Instansi_Penerbit}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-slate-50/80 rounded-xl p-2.5 text-[11px]">
                      <div>
                        <span className="text-slate-400 block">Terbit / Berlaku s.d.</span>
                        <span className="font-semibold text-slate-800">
                          {dok.Tanggal_Terbit || '-'} → {dok.Tanggal_Berlaku || 'Seumur Hidup'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Unit &amp; PIC</span>
                        <span className="font-semibold text-slate-800 truncate block">
                          {dok.Dapur_Terkait} · {dok.Penanggung_Jawab}
                        </span>
                      </div>
                    </div>

                    {dok.Catatan && (
                      <p className="text-[11px] text-slate-500 leading-relaxed">{dok.Catatan}</p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    {dok.Lampiran_Url ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewAttachment({
                            title: dok.Nama_Dokumen,
                            subtitle: `${dok.Nomor_Dokumen} · ${dok.Instansi_Penerbit}`,
                            fileName: dok.Lampiran_File_Name || 'dokumen_legalitas',
                            url: dok.Lampiran_Url!,
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D] hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau Berkas ({dok.Lampiran_File_Name || 'Lampiran'})</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Belum ada berkas terunggah</span>
                      </span>
                    )}

                    <div className="inline-flex items-center gap-1">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setDokumenModal({ open: true, editing: dok })}
                          title="Edit Dokumen"
                          aria-label="Edit Dokumen"
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Hapus Dokumen Legalitas',
                              message: `Hapus dokumen "${dok.Nama_Dokumen}" dari arsip?`,
                              confirmLabel: 'Hapus',
                            });
                            if (ok) onDeleteDokumen(dok.ID);
                          }}
                          title="Hapus Dokumen"
                          aria-label="Hapus Dokumen"
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AGENDA & NOTULENSI */}
      {activeSubTab === 'agenda' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Agenda Kegiatan &amp; Notulensi Rapat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola jadwal rapat pengurus, koordinasi SPPG, audit internal, serta catatan keputusan dan tindak lanjut.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ExportMenuButton
                filenameBase="administrasi_agenda_notulensi_sitaka"
                title="Agenda & Notulensi Rapat Yayasan Cahaya Wirabangsa"
                subtitle={`Total ${filteredAgenda.length} kegiatan tercatat`}
                sheetName="Agenda & Notulensi"
                getRows={() =>
                  filteredAgenda.map((a) => ({
                    Tanggal: a.Tanggal,
                    Waktu: a.Waktu,
                    Judul_Kegiatan: a.Judul_Kegiatan,
                    Jenis: a.Jenis,
                    Lokasi: a.Lokasi,
                    Unit_Terkait: a.Dapur_Terkait,
                    Pemimpin_Rapat: a.Pemimpin_Rapat,
                    Peserta: a.Peserta,
                    Keputusan_Ringkas: a.Keputusan_Ringkas,
                    Tindak_Lanjut: a.Tindak_Lanjut,
                    Status: a.Status,
                  }))
                }
              />

              {canEdit && (
                <button
                  type="button"
                  onClick={() => setAgendaModal({ open: true, editing: null })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Agenda</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchAgenda}
                onChange={(e) => setSearchAgenda(e.target.value)}
                placeholder="Cari judul rapat, lokasi, pemimpin..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <select
              value={filterJenisAgenda}
              onChange={(e) =>
                setFilterJenisAgenda(e.target.value as 'ALL' | JenisAgendaAdministrasi)
              }
              aria-label="Filter jenis agenda"
              className={inputCls}
            >
              <option value="ALL">Semua Jenis Kegiatan</option>
              {JENIS_AGENDA_OPTIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
            <select
              value={filterStatusAgenda}
              onChange={(e) =>
                setFilterStatusAgenda(e.target.value as 'ALL' | StatusAgendaAdministrasi)
              }
              aria-label="Filter status agenda"
              className={inputCls}
            >
              <option value="ALL">Semua Status</option>
              {STATUS_AGENDA_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {filteredAgenda.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              Belum ada agenda atau notulensi rapat yang sesuai dengan filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAgenda.map((item) => (
                <div
                  key={item.ID}
                  className="aisle-card rounded-2xl p-4 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
                        {item.Tanggal} · {item.Waktu}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {item.Jenis}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${getAgendaStatusBadge(
                          item.Status
                        )}`}
                      >
                        {item.Status}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        {item.Judul_Kegiatan}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Lokasi: {item.Lokasi} · Unit: {item.Dapur_Terkait} · Pemimpin:{' '}
                        {item.Pemimpin_Rapat}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 text-xs">
                      <div className="bg-slate-50/80 rounded-xl p-2.5 border border-slate-100">
                        <span className="text-[10.5px] font-semibold text-slate-500 block mb-0.5">
                          Ringkasan Keputusan / Catatan
                        </span>
                        <p className="text-slate-700 leading-relaxed line-clamp-2">
                          {item.Keputusan_Ringkas || '-'}
                        </p>
                      </div>
                      <div className="bg-amber-50/60 rounded-xl p-2.5 border border-amber-100">
                        <span className="text-[10.5px] font-semibold text-amber-800 block mb-0.5">
                          Tindak Lanjut (Action Items)
                        </span>
                        <p className="text-slate-700 leading-relaxed line-clamp-2">
                          {item.Tindak_Lanjut || '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex md:flex-col items-center md:items-end justify-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailAgenda(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detail</span>
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setAgendaModal({ open: true, editing: item })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-[#15803D] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Hapus Agenda & Notulensi',
                            message: `Hapus catatan "${item.Judul_Kegiatan}"?`,
                            confirmLabel: 'Hapus',
                          });
                          if (ok) onDeleteAgenda(item.ID);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Form Surat */}
      {suratModal.open && (
        <SuratFormModal
          editing={suratModal.editing}
          unitOptions={unitTerkaitOptions}
          onClose={() => setSuratModal({ open: false, editing: null })}
          onSave={(rec) => {
            onSaveSurat(rec);
            setSuratModal({ open: false, editing: null });
          }}
          onNotify={onNotify}
        />
      )}

      {/* Modal: Form Dokumen */}
      {dokumenModal.open && (
        <DokumenFormModal
          editing={dokumenModal.editing}
          unitOptions={unitTerkaitOptions}
          onClose={() => setDokumenModal({ open: false, editing: null })}
          onSave={(rec) => {
            onSaveDokumen(rec);
            setDokumenModal({ open: false, editing: null });
          }}
          onNotify={onNotify}
        />
      )}

      {/* Modal: Form Agenda */}
      {agendaModal.open && (
        <AgendaFormModal
          editing={agendaModal.editing}
          unitOptions={unitTerkaitOptions}
          onClose={() => setAgendaModal({ open: false, editing: null })}
          onSave={(rec) => {
            onSaveAgenda(rec);
            setAgendaModal({ open: false, editing: null });
          }}
        />
      )}

      {/* Modal: Detail Notulensi Rapat */}
      {detailAgenda && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailAgenda(null);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full border border-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#15803D] uppercase tracking-wider">
                  {detailAgenda.Jenis} · {detailAgenda.Status}
                </p>
                <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                  {detailAgenda.Judul_Kegiatan}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailAgenda(null)}
                aria-label="Tutup detail agenda"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto column-scroll space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                <div>
                  <span className="text-slate-400 block">Tanggal &amp; Waktu</span>
                  <span className="font-semibold text-slate-900">
                    {detailAgenda.Tanggal} · {detailAgenda.Waktu}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Lokasi</span>
                  <span className="font-semibold text-slate-900">{detailAgenda.Lokasi}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Unit / Dapur Terkait</span>
                  <span className="font-semibold text-slate-900">{detailAgenda.Dapur_Terkait}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Pemimpin Rapat</span>
                  <span className="font-semibold text-slate-900">{detailAgenda.Pemimpin_Rapat}</span>
                </div>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                  Peserta Rapat
                </span>
                <p className="text-slate-800 bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  {detailAgenda.Peserta || '-'}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                  Keputusan / Notulensi Ringkas
                </span>
                <p className="text-slate-800 bg-slate-50 rounded-xl p-3 border border-slate-200/60 whitespace-pre-wrap leading-relaxed">
                  {detailAgenda.Keputusan_Ringkas || '-'}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-amber-800 block mb-1">
                  Tindak Lanjut (Action Items)
                </span>
                <p className="text-slate-800 bg-amber-50/70 rounded-xl p-3 border border-amber-200/70 whitespace-pre-wrap leading-relaxed">
                  {detailAgenda.Tindak_Lanjut || '-'}
                </p>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200/70 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailAgenda(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detail Surat Menyurat */}
      <DataDetailModal
        isOpen={Boolean(detailSurat)}
        title={detailSurat?.Perihal || 'Detail Arsip Surat'}
        subtitle={
          detailSurat
            ? `${detailSurat.Jenis} · ${detailSurat.Nomor_Surat}`
            : undefined
        }
        badge={
          detailSurat
            ? {
                label: `${detailSurat.Status} · ${detailSurat.Prioritas}`,
                className: getSuratStatusBadge(detailSurat.Status),
              }
            : undefined
        }
        onClose={() => setDetailSurat(null)}
        onEdit={
          canEdit && detailSurat
            ? () => {
                const target = detailSurat;
                setDetailSurat(null);
                setSuratModal({ open: true, editing: target });
              }
            : undefined
        }
        footerExtra={
          detailSurat?.Lampiran_Url ? (
            <button
              type="button"
              onClick={() => {
                const target = detailSurat;
                setDetailSurat(null);
                setPreviewAttachment({
                  title: target.Perihal,
                  subtitle: `${target.Nomor_Surat} · ${target.Instansi_Pihak}`,
                  fileName: target.Lampiran_File_Name || 'lampiran_surat',
                  url: target.Lampiran_Url!,
                });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#15803D] border border-emerald-200 text-xs font-semibold transition-colors"
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>Lihat Lampiran</span>
            </button>
          ) : undefined
        }
        fields={
          detailSurat
            ? [
                { label: 'ID Arsip', value: detailSurat.ID, mono: true },
                { label: 'Jenis Surat', value: detailSurat.Jenis },
                { label: 'Nomor Surat', value: detailSurat.Nomor_Surat, mono: true },
                { label: 'Tanggal Surat', value: detailSurat.Tanggal, mono: true },
                {
                  label:
                    detailSurat.Jenis === 'Surat Masuk'
                      ? 'Pengirim / Instansi Asal'
                      : 'Tujuan / Instansi Penerima',
                  value: detailSurat.Instansi_Pihak,
                },
                { label: 'Unit / Dapur Terkait', value: detailSurat.Dapur_Terkait, highlight: 'green' },
                { label: 'Penanggung Jawab', value: detailSurat.Penanggung_Jawab },
                { label: 'Prioritas', value: detailSurat.Prioritas },
                { label: 'Perihal', value: detailSurat.Perihal, fullWidth: true },
                { label: 'Catatan / Ringkasan', value: detailSurat.Catatan || '-', fullWidth: true },
              ]
            : []
        }
      />

      {/* Modal: Pratinjau Lampiran */}
      {previewAttachment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewAttachment(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                  {previewAttachment.title}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  {previewAttachment.subtitle} · {previewAttachment.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewAttachment.url}
                  download={previewAttachment.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  aria-label="Tutup pratinjau lampiran"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[420px]">
              {previewAttachment.url.startsWith('data:image/') ? (
                <img
                  src={previewAttachment.url}
                  alt={previewAttachment.fileName}
                  className="max-w-full max-h-[72vh] object-contain rounded-xl shadow-sm bg-white"
                />
              ) : previewAttachment.url.startsWith('data:application/pdf') ? (
                <iframe
                  src={previewAttachment.url}
                  title={previewAttachment.fileName}
                  className="w-full h-[72vh] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="text-center space-y-2 p-6 bg-white rounded-2xl border border-slate-200">
                  <FileText className="w-8 h-8 text-[#15803D] mx-auto" />
                  <p className="text-xs font-semibold text-slate-800">
                    {previewAttachment.fileName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Pratinjau langsung tidak tersedia untuk format berkas ini. Silakan klik tombol Unduh.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== SUB-MODALS ==================== */

function SuratFormModal({
  editing,
  unitOptions,
  onClose,
  onSave,
  onNotify,
}: {
  editing: AdministrasiSurat | null;
  unitOptions: string[];
  onClose: () => void;
  onSave: (record: Omit<AdministrasiSurat, 'ID'> & { ID?: string }) => void;
  onNotify: (msg: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [nomorSurat, setNomorSurat] = useState(editing?.Nomor_Surat || '');
  const [jenis, setJenis] = useState<JenisSuratAdministrasi>(editing?.Jenis || 'Surat Keluar');
  const [tanggal, setTanggal] = useState(
    editing?.Tanggal || new Date().toISOString().slice(0, 10)
  );
  const [perihal, setPerihal] = useState(editing?.Perihal || '');
  const [instansi, setInstansi] = useState(editing?.Instansi_Pihak || '');
  const [dapurTerkait, setDapurTerkait] = useState(
    editing?.Dapur_Terkait || unitOptions[0] || 'Yayasan Pusat'
  );
  const [pj, setPj] = useState(editing?.Penanggung_Jawab || '');
  const [prioritas, setPrioritas] = useState<PrioritasSuratAdministrasi>(
    editing?.Prioritas || 'Biasa'
  );
  const [status, setStatus] = useState<StatusSuratAdministrasi>(editing?.Status || 'Diproses');
  const [lampiranUrl, setLampiranUrl] = useState(editing?.Lampiran_Url || '');
  const [lampiranName, setLampiranName] = useState(editing?.Lampiran_File_Name || '');
  const [catatan, setCatatan] = useState(editing?.Catatan || '');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      onNotify('Ukuran berkas lampiran maksimal 700 KB agar aman tersinkron ke Cloud.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLampiranUrl(reader.result);
        setLampiranName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorSurat.trim() || !perihal.trim() || !instansi.trim()) {
      onNotify('Nomor surat, perihal, dan instansi/pihak wajib diisi.');
      return;
    }
    onSave({
      ...(editing ? { ID: editing.ID } : {}),
      Nomor_Surat: nomorSurat.trim(),
      Jenis: jenis,
      Tanggal: tanggal,
      Perihal: perihal.trim(),
      Instansi_Pihak: instansi.trim(),
      Dapur_Terkait: dapurTerkait,
      Penanggung_Jawab: pj.trim() || '-',
      Prioritas: prioritas,
      Status: status,
      Lampiran_Url: lampiranUrl || undefined,
      Lampiran_File_Name: lampiranName || undefined,
      Catatan: catatan.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full border border-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-900">
            {editing ? 'Edit Arsip Surat' : 'Catat Surat Masuk / Keluar'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form surat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto column-scroll space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Jenis Surat *
              </label>
              <select
                value={jenis}
                onChange={(e) => setJenis(e.target.value as JenisSuratAdministrasi)}
                className={inputCls}
              >
                <option value="Surat Masuk">Surat Masuk</option>
                <option value="Surat Keluar">Surat Keluar</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nomor Surat *
              </label>
              <input
                type="text"
                required
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                placeholder="016/YCW-ADM/XII/2026"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tanggal Surat *
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Perihal / Subjek Surat *
            </label>
            <input
              type="text"
              required
              value={perihal}
              onChange={(e) => setPerihal(e.target.value)}
              placeholder="Contoh: Permohonan Verifikasi SLHS Dapur SPPG"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {jenis === 'Surat Masuk' ? 'Pengirim / Instansi Asal *' : 'Tujuan / Instansi Penerima *'}
              </label>
              <input
                type="text"
                required
                value={instansi}
                onChange={(e) => setInstansi(e.target.value)}
                placeholder="Contoh: Badan Gizi Nasional (BGN)"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Unit / Dapur Terkait
              </label>
              <select
                value={dapurTerkait}
                onChange={(e) => setDapurTerkait(e.target.value)}
                className={inputCls}
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Penanggung Jawab (PIC)
              </label>
              <input
                type="text"
                value={pj}
                onChange={(e) => setPj(e.target.value)}
                placeholder="Nama pengurus / staf"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Prioritas
              </label>
              <select
                value={prioritas}
                onChange={(e) => setPrioritas(e.target.value as PrioritasSuratAdministrasi)}
                className={inputCls}
              >
                <option value="Biasa">Biasa</option>
                <option value="Penting">Penting</option>
                <option value="Segera">Segera</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Status Tindak Lanjut
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusSuratAdministrasi)}
                className={inputCls}
              >
                <option value="Draft">Draft</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
                <option value="Diarsipkan">Diarsipkan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Lampiran Berkas (PDF / Gambar, maks. 700 KB)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{lampiranName ? 'Ganti Lampiran' : 'Unggah Berkas'}</span>
              </button>
              {lampiranName && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-[#15803D] text-xs font-medium">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[220px]">{lampiranName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLampiranUrl('');
                      setLampiranName('');
                    }}
                    aria-label="Hapus lampiran"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Catatan / Disposisi
            </label>
            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan disposisi atau ringkasan isi surat..."
              className={inputCls}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              Simpan Surat
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DokumenFormModal({
  editing,
  unitOptions,
  onClose,
  onSave,
  onNotify,
}: {
  editing: AdministrasiDokumen | null;
  unitOptions: string[];
  onClose: () => void;
  onSave: (record: Omit<AdministrasiDokumen, 'ID'> & { ID?: string }) => void;
  onNotify: (msg: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [nomorDokumen, setNomorDokumen] = useState(editing?.Nomor_Dokumen || '');
  const [namaDokumen, setNamaDokumen] = useState(editing?.Nama_Dokumen || '');
  const [kategori, setKategori] = useState<KategoriDokumenAdministrasi>(
    editing?.Kategori || 'SK Pengurus'
  );
  const [penerbit, setPenerbit] = useState(editing?.Instansi_Penerbit || '');
  const [tglTerbit, setTglTerbit] = useState(
    editing?.Tanggal_Terbit || new Date().toISOString().slice(0, 10)
  );
  const [tglBerlaku, setTglBerlaku] = useState(editing?.Tanggal_Berlaku || '');
  const [dapurTerkait, setDapurTerkait] = useState(
    editing?.Dapur_Terkait || unitOptions[0] || 'Yayasan Pusat'
  );
  const [pj, setPj] = useState(editing?.Penanggung_Jawab || '');
  const [status, setStatus] = useState<StatusDokumenAdministrasi>(editing?.Status || 'Aktif');
  const [lampiranUrl, setLampiranUrl] = useState(editing?.Lampiran_Url || '');
  const [lampiranName, setLampiranName] = useState(editing?.Lampiran_File_Name || '');
  const [catatan, setCatatan] = useState(editing?.Catatan || '');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      onNotify('Ukuran berkas dokumen maksimal 700 KB agar aman tersinkron ke Cloud.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLampiranUrl(reader.result);
        setLampiranName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorDokumen.trim() || !namaDokumen.trim() || !penerbit.trim()) {
      onNotify('Nomor dokumen, nama dokumen, dan instansi penerbit wajib diisi.');
      return;
    }
    onSave({
      ...(editing ? { ID: editing.ID } : {}),
      Nomor_Dokumen: nomorDokumen.trim(),
      Nama_Dokumen: namaDokumen.trim(),
      Kategori: kategori,
      Instansi_Penerbit: penerbit.trim(),
      Tanggal_Terbit: tglTerbit,
      Tanggal_Berlaku: tglBerlaku,
      Dapur_Terkait: dapurTerkait,
      Penanggung_Jawab: pj.trim() || '-',
      Status: status,
      Lampiran_Url: lampiranUrl || undefined,
      Lampiran_File_Name: lampiranName || undefined,
      Catatan: catatan.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full border border-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-900">
            {editing ? 'Edit Dokumen Legalitas' : 'Tambah Dokumen Legalitas & Perizinan'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form dokumen"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto column-scroll space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Kategori Dokumen *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as KategoriDokumenAdministrasi)}
                className={inputCls}
              >
                {KATEGORI_DOKUMEN_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nomor Dokumen / SK / PKS *
              </label>
              <input
                type="text"
                required
                value={nomorDokumen}
                onChange={(e) => setNomorDokumen(e.target.value)}
                placeholder="SK-009/YCW/XII/2026"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nama / Judul Dokumen *
            </label>
            <input
              type="text"
              required
              value={namaDokumen}
              onChange={(e) => setNamaDokumen(e.target.value)}
              placeholder="Contoh: Sertifikat Laik Higiene Sanitasi Dapur SPPG"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Instansi Penerbit *
              </label>
              <input
                type="text"
                required
                value={penerbit}
                onChange={(e) => setPenerbit(e.target.value)}
                placeholder="Kemenkumham / BGN / Dinas Kesehatan"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Unit / Dapur Terkait
              </label>
              <select
                value={dapurTerkait}
                onChange={(e) => setDapurTerkait(e.target.value)}
                className={inputCls}
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tanggal Terbit
              </label>
              <input
                type="date"
                value={tglTerbit}
                onChange={(e) => setTglTerbit(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Berlaku Sampai
              </label>
              <input
                type="date"
                value={tglBerlaku}
                onChange={(e) => setTglBerlaku(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Penanggung Jawab
              </label>
              <input
                type="text"
                value={pj}
                onChange={(e) => setPj(e.target.value)}
                placeholder="Nama PIC"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusDokumenAdministrasi)}
                className={inputCls}
              >
                {STATUS_DOKUMEN_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Scan Dokumen (PDF / Gambar, maks. 700 KB)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{lampiranName ? 'Ganti Berkas' : 'Unggah Berkas'}</span>
              </button>
              {lampiranName && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-[#15803D] text-xs font-medium">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[220px]">{lampiranName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLampiranUrl('');
                      setLampiranName('');
                    }}
                    aria-label="Hapus berkas"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Catatan
            </label>
            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan penyimpanan fisik atau pengingat perpanjangan..."
              className={inputCls}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              Simpan Dokumen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AgendaFormModal({
  editing,
  unitOptions,
  onClose,
  onSave,
}: {
  editing: AdministrasiAgenda | null;
  unitOptions: string[];
  onClose: () => void;
  onSave: (record: Omit<AdministrasiAgenda, 'ID'> & { ID?: string }) => void;
}) {
  const [tanggal, setTanggal] = useState(
    editing?.Tanggal || new Date().toISOString().slice(0, 10)
  );
  const [waktu, setWaktu] = useState(editing?.Waktu || '09:00 WIB');
  const [judul, setJudul] = useState(editing?.Judul_Kegiatan || '');
  const [jenis, setJenis] = useState<JenisAgendaAdministrasi>(
    editing?.Jenis || 'Rapat Koordinasi SPPG'
  );
  const [lokasi, setLokasi] = useState(editing?.Lokasi || '');
  const [dapurTerkait, setDapurTerkait] = useState(
    editing?.Dapur_Terkait || unitOptions[0] || 'Yayasan Pusat'
  );
  const [pemimpin, setPemimpin] = useState(editing?.Pemimpin_Rapat || '');
  const [peserta, setPeserta] = useState(editing?.Peserta || '');
  const [keputusan, setKeputusan] = useState(editing?.Keputusan_Ringkas || '');
  const [tindakLanjut, setTindakLanjut] = useState(editing?.Tindak_Lanjut || '');
  const [status, setStatus] = useState<StatusAgendaAdministrasi>(editing?.Status || 'Terjadwal');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim() || !lokasi.trim()) return;
    onSave({
      ...(editing ? { ID: editing.ID } : {}),
      Tanggal: tanggal,
      Waktu: waktu.trim() || '09:00 WIB',
      Judul_Kegiatan: judul.trim(),
      Jenis: jenis,
      Lokasi: lokasi.trim(),
      Dapur_Terkait: dapurTerkait,
      Pemimpin_Rapat: pemimpin.trim() || '-',
      Peserta: peserta.trim() || '-',
      Keputusan_Ringkas: keputusan.trim() || '-',
      Tindak_Lanjut: tindakLanjut.trim() || '-',
      Status: status,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full border border-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-900">
            {editing ? 'Edit Agenda & Notulensi' : 'Tambah Agenda / Notulensi Rapat'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form agenda"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto column-scroll space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tanggal Kegiatan *
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Waktu
              </label>
              <input
                type="text"
                value={waktu}
                onChange={(e) => setWaktu(e.target.value)}
                placeholder="09:00 WIB"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusAgendaAdministrasi)}
                className={inputCls}
              >
                {STATUS_AGENDA_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Judul Kegiatan / Agenda Rapat *
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Rapat Koordinasi Evaluasi Mingguan Dapur SPPG"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Jenis Kegiatan
              </label>
              <select
                value={jenis}
                onChange={(e) => setJenis(e.target.value as JenisAgendaAdministrasi)}
                className={inputCls}
              >
                {JENIS_AGENDA_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Unit / Dapur Terkait
              </label>
              <select
                value={dapurTerkait}
                onChange={(e) => setDapurTerkait(e.target.value)}
                className={inputCls}
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Lokasi / Link Meeting *
              </label>
              <input
                type="text"
                required
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="Kantor Sekretariat / Dapur SPPG"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Pemimpin Rapat
              </label>
              <input
                type="text"
                value={pemimpin}
                onChange={(e) => setPemimpin(e.target.value)}
                placeholder="Ketua / Kepala SPPG"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Peserta Rapat
            </label>
            <input
              type="text"
              value={peserta}
              onChange={(e) => setPeserta(e.target.value)}
              placeholder="Contoh: Ketua Yayasan, Sekretaris, Kepala SPPG, Ahli Gizi"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ringkasan Keputusan / Notulensi
            </label>
            <textarea
              rows={3}
              value={keputusan}
              onChange={(e) => setKeputusan(e.target.value)}
              placeholder="Tuliskan poin-poin keputusan hasil rapat..."
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Tindak Lanjut (Action Items)
            </label>
            <textarea
              rows={2}
              value={tindakLanjut}
              onChange={(e) => setTindakLanjut(e.target.value)}
              placeholder="Penugasan & target waktu tindak lanjut..."
              className={inputCls}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              Simpan Agenda
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
