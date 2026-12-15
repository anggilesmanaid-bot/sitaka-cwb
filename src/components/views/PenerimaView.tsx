import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AktifStatus,
  DapurComputed,
  PenerimaManfaat,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { ExportMenuButton } from '../ExportMenuButton';
import { WilayahIndonesiaSelects } from '../WilayahIndonesiaSelects';

interface PenerimaViewProps {
  penerimaList: PenerimaManfaat[];
  sekolahList: SekolahPosyandu[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: PenerimaManfaat | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: PenerimaManfaat) => void;
  onCloseModal: () => void;
  onSavePenerima: (record: Omit<PenerimaManfaat, 'ID'> & { ID?: string }) => void;
  onImportPenerima: (records: Array<Omit<PenerimaManfaat, 'ID'>>) => void;
  onDeletePenerima: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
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
  onSavePenerima,
  onImportPenerima,
  onDeletePenerima,
  canEdit = true,
  canDelete = true,
}: PenerimaViewProps) {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [filterGizi, setFilterGizi] = useState('ALL');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<PenerimaManfaat | null>(null);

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
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-white text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Impor Excel / CSV</span>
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
                  <td
                    colSpan={9}
                    className="py-8 text-center text-xs text-slate-400"
                  >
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
                          onClick={() => setViewingItem(p)}
                          title={`Lihat detail ${p.Nama_Penerima}`}
                          aria-label={`Lihat detail ${p.Nama_Penerima}`}
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onOpenEdit(p)}
                            title={`Edit ${p.Nama_Penerima}`}
                            aria-label={`Edit ${p.Nama_Penerima}`}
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

      <PenerimaModal
        isOpen={modalOpen}
        item={editingItem}
        sekolahList={sekolahList}
        dapurList={dapurList}
        onClose={onCloseModal}
        onSave={onSavePenerima}
      />

      <DataDetailModal
        isOpen={Boolean(viewingItem)}
        title={viewingItem?.Nama_Penerima || 'Detail Penerima Manfaat'}
        subtitle={viewingItem ? `${viewingItem.Kategori} · ${viewingItem.Sekolah_Posyandu}` : undefined}
        badge={
          viewingItem
            ? {
                label: viewingItem.Status,
                className:
                  viewingItem.Status === 'Aktif'
                    ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200',
              }
            : undefined
        }
        onClose={() => setViewingItem(null)}
        onEdit={
          canEdit && viewingItem
            ? () => {
                const target = viewingItem;
                setViewingItem(null);
                onOpenEdit(target);
              }
            : undefined
        }
        fields={
          viewingItem
            ? [
                { label: 'ID Penerima', value: viewingItem.ID, mono: true },
                { label: 'NIK / NIS', value: viewingItem.NIK_NIS, mono: true },
                { label: 'Kategori', value: viewingItem.Kategori },
                { label: 'Status Gizi', value: viewingItem.Status_Gizi },
                { label: 'Sekolah / Posyandu', value: viewingItem.Sekolah_Posyandu },
                { label: 'Dapur SPPG', value: viewingItem.Dapur_SPPG, highlight: 'green' },
                { label: 'Alamat & Wilayah', value: viewingItem.Wilayah, fullWidth: true },
              ]
            : []
        }
      />

      <ImportPenerimaModal
        isOpen={importModalOpen}
        dapurList={dapurList}
        onClose={() => setImportModalOpen(false)}
        onImport={(rows) => {
          onImportPenerima(rows);
          setImportModalOpen(false);
        }}
      />
    </div>
  );
}

interface ImportPenerimaModalProps {
  isOpen: boolean;
  dapurList: DapurComputed[];
  onClose: () => void;
  onImport: (records: Array<Omit<PenerimaManfaat, 'ID'>>) => void;
}

function normalizeHeaderKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function pickColumnValue(row: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const cand of candidates) {
    const target = normalizeHeaderKey(cand);
    for (const [k, v] of entries) {
      if (normalizeHeaderKey(k) === target && v !== undefined && v !== null) {
        const text = String(v).trim();
        if (text) return text;
      }
    }
  }
  return '';
}

function ImportPenerimaModal({
  isOpen,
  dapurList,
  onClose,
  onImport,
}: ImportPenerimaModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState<Array<Omit<PenerimaManfaat, 'ID'>>>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const defaultDapur = dapurList[0]?.Nama_Dapur || 'SPPG Garut Kota 01';

  useEffect(() => {
    if (!isOpen) {
      setFileName('');
      setParsedRows([]);
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownloadTemplate = (format: 'xlsx' | 'csv') => {
    const sampleRows = [
      {
        NIK_NIS: '320501201600001',
        Nama_Penerima: 'Nabila Putri Zahra',
        Kategori: 'Peserta Didik (SD)',
        Sekolah_Posyandu: 'SDN Regol 02',
        Dapur_SPPG: defaultDapur,
        Wilayah: 'Regol, Garut Kota',
        Status_Gizi: 'Normal',
        Status: 'Aktif',
      },
      {
        NIK_NIS: '320501202100008',
        Nama_Penerima: 'Rayyan Alfarezi',
        Kategori: 'Balita',
        Sekolah_Posyandu: 'Posyandu Mawar 01',
        Dapur_SPPG: defaultDapur,
        Wilayah: 'Sukamentri, Garut Kota',
        Status_Gizi: 'Perlu Pantauan',
        Status: 'Aktif',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Penerima');
    if (format === 'csv') {
      XLSX.writeFile(wb, 'template_penerima_manfaat.csv', { bookType: 'csv' });
    } else {
      XLSX.writeFile(wb, 'template_penerima_manfaat.xlsx');
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        setErrorMsg('File tidak memiliki sheet data.');
        setParsedRows([]);
        return;
      }
      const worksheet = workbook.Sheets[firstSheet];
      const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        defval: '',
      });

      const mapped: Array<Omit<PenerimaManfaat, 'ID'>> = [];
      for (const row of rawObjects) {
        const nama = pickColumnValue(row, [
          'Nama_Penerima',
          'Nama Penerima',
          'Nama',
          'Nama Lengkap',
        ]);
        const nik = pickColumnValue(row, ['NIK_NIS', 'NIK/NIS', 'NIK', 'NIS', 'NISN']);
        const sekolah = pickColumnValue(row, [
          'Sekolah_Posyandu',
          'Sekolah / Posyandu',
          'Sekolah',
          'Posyandu',
          'Lembaga',
        ]);
        if (!nama && !nik) continue;

        const kategori =
          pickColumnValue(row, ['Kategori', 'Kelompok']) || 'Peserta Didik (SD)';
        const dapur =
          pickColumnValue(row, ['Dapur_SPPG', 'Dapur SPPG', 'Dapur']) || defaultDapur;
        const wilayah = pickColumnValue(row, ['Wilayah', 'Alamat', 'Kecamatan']) || '-';
        const rawGizi = pickColumnValue(row, ['Status_Gizi', 'Status Gizi', 'Gizi']) || 'Normal';
        const statusGizi =
          rawGizi.toLowerCase().includes('pantau')
            ? 'Perlu Pantauan'
            : rawGizi.toLowerCase().includes('kurang')
              ? 'Gizi Kurang'
              : 'Normal';
        const rawStatus = pickColumnValue(row, ['Status', 'Status_Aktif']) || 'Aktif';
        const status: AktifStatus = rawStatus.toLowerCase().includes('non') ? 'Non-Aktif' : 'Aktif';

        mapped.push({
          Nama_Penerima: nama || `Penerima ${nik}`,
          NIK_NIS: nik || '-',
          Kategori: kategori,
          Sekolah_Posyandu: sekolah || 'Lembaga Umum',
          Dapur_SPPG: dapur,
          Wilayah: wilayah,
          Status_Gizi: statusGizi,
          Status: status,
        });
      }

      if (mapped.length === 0) {
        setErrorMsg(
          'Tidak ditemukan baris penerima yang valid. Pastikan ada kolom Nama dan NIK/NIS.'
        );
        setParsedRows([]);
        return;
      }

      setParsedRows(mapped);
    } catch {
      setErrorMsg('Gagal membaca file Excel/CSV. Pastikan format file valid (.xlsx, .xls, .csv).');
      setParsedRows([]);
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-3xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Impor Data Penerima Manfaat (Excel / CSV)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Unggah file .xlsx, .xls, atau .csv untuk menambahkan banyak penerima sekaligus dan menyinkronkan sekolah/posyandu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Template & Upload Controls */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              1. Gunakan template standar agar kolom otomatis terbaca:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-emerald-50 text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Template Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-emerald-50 text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Template CSV (.csv)</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                2. Pilih file Excel (.xlsx / .xls) atau CSV (.csv):
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Kolom didukung: NIK_NIS, Nama_Penerima, Kategori, Sekolah_Posyandu, Dapur_SPPG, Wilayah, Status_Gizi, Status
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{fileName ? 'Ganti File' : 'Pilih File Excel / CSV'}</span>
              </button>
            </div>
          </div>
          {fileName && (
            <p className="text-xs font-medium text-[#15803D]">
              File dipilih: <span className="font-semibold">{fileName}</span>
            </p>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        {parsedRows.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>{parsedRows.length} baris siap diimpor</span>
              </span>
              <span className="text-[11px] text-slate-500">
                Pratinjau maksimal 8 baris pertama
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                    <th className="py-2 px-3">NIK / NIS</th>
                    <th className="py-2 px-3">Nama</th>
                    <th className="py-2 px-3">Kategori</th>
                    <th className="py-2 px-3">Sekolah / Posyandu</th>
                    <th className="py-2 px-3">Dapur</th>
                    <th className="py-2 px-3">Gizi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedRows.slice(0, 8).map((row, idx) => (
                    <tr key={`${row.NIK_NIS}-${idx}`}>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {row.NIK_NIS}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900">
                        {row.Nama_Penerima}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{row.Kategori}</td>
                      <td className="py-2 px-3 text-[#15803D] font-medium">
                        {row.Sekolah_Posyandu}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{row.Dapur_SPPG}</td>
                      <td className="py-2 px-3 text-slate-700">{row.Status_Gizi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0}
            onClick={() => onImport(parsedRows)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Impor {parsedRows.length > 0 ? `${parsedRows.length} Data` : 'Data'}</span>
          </button>
        </div>
      </div>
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
  const [provinsi, setProvinsi] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kelurahan, setKelurahan] = useState('');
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
      const parts = (item.Wilayah || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      setKelurahan(parts[0]?.replace(/^(Kel\.|Desa)\s+/i, '') || '');
      setKecamatan(parts[1]?.replace(/^Kec\.\s+/i, '') || '');
      setKabupaten(parts[2] || '');
      setProvinsi(parts[3]?.replace(/^Prov\.\s+/i, '') || '');
      setStatusGizi(item.Status_Gizi);
      setStatus(item.Status);
    } else {
      setNama('');
      setNikNis('');
      setKategori('Peserta Didik (SD)');
      setSekolah('');
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setWilayah('');
      setProvinsi('');
      setKabupaten('');
      setKecamatan('');
      setKelurahan('');
      setStatusGizi('Normal');
      setStatus('Aktif');
    }
  }, [isOpen, item, dapurList]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const composedFromSelects = [kelurahan, kecamatan, kabupaten, provinsi]
      .filter(Boolean)
      .join(', ');
    const finalWilayah = composedFromSelects || wilayah.trim();

    onSave({
      ID: item?.ID,
      Nama_Penerima: nama.trim(),
      NIK_NIS: nikNis.trim(),
      Kategori: kategori.trim(),
      Sekolah_Posyandu: sekolah.trim(),
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Wilayah: finalWilayah,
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-2xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ringkasan Wilayah
            </label>
            <input
              value={wilayah}
              onChange={(e) => setWilayah(e.target.value)}
              placeholder="Otomatis dari pilihan wilayah di bawah"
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
              const joined = [next.kelurahan, next.kecamatan, next.kabupaten, next.provinsi]
                .filter(Boolean)
                .join(', ');
              if (joined) setWilayah(joined);
            }}
            inputClassName={inputCls}
            labelClassName="block text-xs font-semibold text-slate-700 mb-1"
            required={!item}
          />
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
