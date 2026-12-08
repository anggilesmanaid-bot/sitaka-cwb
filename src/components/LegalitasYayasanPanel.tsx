import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  FileText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';

export interface LegalitasItem {
  id: string;
  shortLabel: string;
  namaDokumen: string;
  dasarHukum: string;
  nomorDokumen: string;
  penerbit: string;
  tanggalTerbit: string;
  terpenuhi: boolean;
  fileName?: string;
  fileDataUrl?: string;
  fileSizeLabel?: string;
}

interface LegalitasYayasanPanelProps {
  idYayasan: string;
  namaYayasan: string;
  items: LegalitasItem[];
  onSaveItems: (nextItems: LegalitasItem[]) => void;
  onRefreshItems: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

const LEGALITAS_STORAGE_KEY = 'sitaka_legalitas_yayasan_v1';

export const DEFAULT_LEGALITAS_ITEMS: LegalitasItem[] = [
  {
    id: 'akta',
    shortLabel: 'Akta Notaris',
    namaDokumen: 'Akta Pendirian Yayasan',
    dasarHukum: 'UU No. 16 Tahun 2001 jo. UU No. 28 Tahun 2004 (Pembina, Pengurus, Pengawas)',
    nomorDokumen: 'Akta No. 14 / 2024',
    penerbit: 'Notaris & PPAT Kab. Garut',
    tanggalTerbit: '2024-03-18',
    terpenuhi: true,
  },
  {
    id: 'kemenkumham',
    shortLabel: 'SK Kemenkumham',
    namaDokumen: 'SK Pengesahan Badan Hukum',
    dasarHukum: 'Keputusan Menteri Hukum & HAM RI via Sistem AHU Online',
    nomorDokumen: 'AHU-0008412.AH.01.04.Tahun 2024',
    penerbit: 'Kementerian Hukum & HAM RI',
    tanggalTerbit: '2024-04-02',
    terpenuhi: true,
  },
  {
    id: 'npwp',
    shortLabel: 'NPWP Badan',
    namaDokumen: 'Nomor Pokok Wajib Pajak Yayasan',
    dasarHukum: 'Ketentuan Perpajakan Badan Nirlaba (KPP Pratama)',
    nomorDokumen: '94.812.503.7-443.000',
    penerbit: 'KPP Pratama Garut (DJP)',
    tanggalTerbit: '2024-04-15',
    terpenuhi: true,
  },
  {
    id: 'nib',
    shortLabel: 'NIB / OSS',
    namaDokumen: 'Nomor Induk Berusaha (OSS-RBA)',
    dasarHukum: 'PP No. 5 Tahun 2021 · Izin Operasional Lembaga Penyelenggara Gizi',
    nomorDokumen: '',
    penerbit: 'Lembaga OSS - BKPM',
    tanggalTerbit: '',
    terpenuhi: false,
  },
  {
    id: 'domisili',
    shortLabel: 'Domisili',
    namaDokumen: 'Surat Keterangan Domisili Yayasan',
    dasarHukum: 'Keterangan Kedudukan Sekretariat & Terdaftar Kesbangpol Daerah',
    nomorDokumen: '470/118/SKD-LT/2024',
    penerbit: 'Desa Limbangan Tengah / Kesbangpol',
    tanggalTerbit: '2024-04-22',
    terpenuhi: true,
  },
  {
    id: 'rekening',
    shortLabel: 'Rek. Yayasan',
    namaDokumen: 'Rekening Bank Atas Nama Yayasan',
    dasarHukum: 'Pemisahan Kekayaan Yayasan & Transparansi Penyaluran Dana Mitra',
    nomorDokumen: '0139-01-004821-30-9',
    penerbit: 'Bank BRI KC Garut',
    tanggalTerbit: '2024-05-06',
    terpenuhi: true,
  },
];

export function loadLegalitasItems(): LegalitasItem[] {
  try {
    const raw = localStorage.getItem(LEGALITAS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LegalitasItem[];
      if (Array.isArray(parsed) && parsed.length === DEFAULT_LEGALITAS_ITEMS.length) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_LEGALITAS_ITEMS;
}

export function saveLegalitasItems(items: LegalitasItem[]): boolean {
  try {
    localStorage.setItem(LEGALITAS_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function formatFileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LegalitasYayasanPanel({
  idYayasan,
  namaYayasan,
  items,
  onSaveItems,
  onRefreshItems,
  canEdit = true,
  canDelete = true,
}: LegalitasYayasanPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fulfilledCount = useMemo(
    () => items.filter((item) => item.terpenuhi).length,
    [items]
  );
  const totalCount = items.length;
  const pct = totalCount > 0 ? fulfilledCount / totalCount : 0;

  // SVG Donut ring math
  const size = 50;
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  const ringColor =
    fulfilledCount === totalCount
      ? '#15803D'
      : fulfilledCount > 0
        ? '#F59E0B'
        : '#E11D48';

  const handleOpenModal = (itemId: string | null) => {
    setFocusedItemId(itemId);
    setModalOpen(true);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    onRefreshItems();
    window.setTimeout(() => setRefreshing(false), 450);
  };

  return (
    <>
      <section
        aria-label="Legalitas Yayasan"
        className="aisle-card rounded-2xl p-5 sm:p-6 space-y-4"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-emerald-200/80 text-[#15803D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900 truncate">
                Legalitas Yayasan
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Ringkasan kesiapan verifikasi pendirian yayasan di Indonesia
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Periksa ulang status legalitas"
            title="Periksa ulang status legalitas"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#15803D] flex items-center justify-center transition-colors shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#15803D]' : ''}`} />
          </button>
        </div>

        {/* Inner Verification Panel */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/45 p-4 sm:p-5 space-y-3.5">
          {/* Summary Clickable Header Row */}
          <button
            type="button"
            onClick={() => handleOpenModal(null)}
            className="w-full flex items-center justify-between gap-3 text-left group rounded-xl p-1 -m-1 hover:bg-white/70 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {/* Donut Ring */}
              <div className="relative w-[50px] h-[50px] shrink-0 flex items-center justify-center">
                <svg
                  width={size}
                  height={size}
                  viewBox={`0 0 ${size} ${size}`}
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth={strokeWidth}
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute font-display text-sm font-bold text-slate-900 tabular-nums">
                  {fulfilledCount}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-[15px] font-bold text-slate-900 uppercase tracking-tight truncate">
                    {namaYayasan}
                  </span>
                  <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                    {idYayasan}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {fulfilledCount} dari {totalCount} syarat terpenuhi
                </p>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#15803D] transition-colors shrink-0" />
          </button>

          {/* Status Verification Line */}
          <div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                fulfilledCount === totalCount
                  ? 'bg-[#ECFDF5] text-[#15803D]'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {fulfilledCount === totalCount
                  ? 'Semua dokumen legalitas valid'
                  : `${fulfilledCount} dokumen tervalidasi · ${totalCount - fulfilledCount} perlu dilengkapi`}
              </span>
            </span>
          </div>

          {/* 6 Requirement Cards Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenModal(item.id)}
                title={`${item.namaDokumen}${item.nomorDokumen ? ` · ${item.nomorDokumen}` : ' · Belum dilengkapi'}${item.fileName ? ` (${item.fileName})` : ''}`}
                className={`rounded-xl border px-3 py-3 flex flex-col items-center justify-center gap-1.5 transition-colors text-center ${
                  item.terpenuhi
                    ? 'bg-[#ECFDF5]/80 hover:bg-[#ECFDF5] border-emerald-200/80 text-slate-800'
                    : 'bg-rose-50/75 hover:bg-rose-50 border-rose-200/80 text-slate-800'
                }`}
              >
                {item.terpenuhi ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                )}
                <span className="text-xs font-semibold text-slate-800 truncate max-w-full">
                  {item.shortLabel}
                </span>
                {item.fileName && (
                  <span className="text-[10px] font-medium text-[#15803D] truncate max-w-full">
                    Berkas terunggah
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <LegalitasModal
        isOpen={modalOpen}
        items={items}
        focusedItemId={focusedItemId}
        namaYayasan={namaYayasan}
        onClose={() => setModalOpen(false)}
        onSave={(nextItems) => {
          onSaveItems(nextItems);
          setModalOpen(false);
        }}
      />
    </>
  );
}

interface LegalitasModalProps {
  isOpen: boolean;
  items: LegalitasItem[];
  focusedItemId: string | null;
  namaYayasan: string;
  onClose: () => void;
  onSave: (items: LegalitasItem[]) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

function LegalitasModal({
  isOpen,
  items,
  focusedItemId,
  namaYayasan,
  onClose,
  onSave,
  canEdit = true,
  canDelete = true,
}: LegalitasModalProps) {
  const [draft, setDraft] = useState<LegalitasItem[]>(items);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<LegalitasItem | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(items);
      setUploadError(null);
      setPreviewDoc(null);
    }
  }, [isOpen, items]);

  if (!isOpen) return null;

  const updateItem = (id: string, patch: Partial<LegalitasItem>) => {
    setDraft((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleFileUpload = (id: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadError(
        `Ukuran berkas "${file.name}" melebihi batas 2 MB. Kompres atau pilih berkas yang lebih kecil.`
      );
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      updateItem(id, {
        fileName: file.name,
        fileDataUrl: dataUrl,
        fileSizeLabel: formatFileSizeLabel(file.size),
        terpenuhi: true,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  const inputCls =
    'w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-[#15803D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-legalitas-yayasan-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 border border-slate-200/80 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3
              id="modal-legalitas-yayasan-title"
              className="font-display text-base font-bold text-slate-900"
            >
              Detail &amp; Verifikasi Legalitas Yayasan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {namaYayasan} · Persyaratan pendirian badan hukum yayasan di Indonesia
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {uploadError && (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-2">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="text-rose-500 hover:text-rose-800 shrink-0"
              aria-label="Tutup peringatan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {draft.map((item) => {
            const isHighlighted = focusedItemId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  isHighlighted
                    ? 'border-[#15803D] bg-[#ECFDF5]/35'
                    : 'border-slate-200/80 bg-slate-50/45'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-slate-900">{item.namaDokumen}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.dasarHukum}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => canEdit && updateItem(item.id, { terpenuhi: !item.terpenuhi })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-75 ${
                      item.terpenuhi
                        ? 'bg-[#ECFDF5] text-[#15803D] border border-emerald-200'
                        : 'bg-rose-50 text-[#E11D48] border border-rose-200'
                    }`}
                  >
                    {item.terpenuhi ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{item.terpenuhi ? 'Terpenuhi' : 'Belum Lengkap'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nomor Dokumen / Akta / SK
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.nomorDokumen}
                      onChange={(e) => updateItem(item.id, { nomorDokumen: e.target.value })}
                      placeholder="Masukkan nomor dokumen..."
                      className={`${inputCls} tabular-nums disabled:opacity-70`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Instansi Penerbit / Notaris
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.penerbit}
                      onChange={(e) => updateItem(item.id, { penerbit: e.target.value })}
                      placeholder="Instansi penerbit..."
                      className={`${inputCls} disabled:opacity-70`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tanggal Terbit
                    </label>
                    <input
                      type="date"
                      disabled={!canEdit}
                      value={item.tanggalTerbit}
                      onChange={(e) => updateItem(item.id, { tanggalTerbit: e.target.value })}
                      className={`${inputCls} tabular-nums disabled:opacity-70`}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {item.fileName ? (
                      <span className="text-xs font-medium text-slate-700 truncate">
                        {item.fileName}
                        {item.fileSizeLabel ? ` (${item.fileSizeLabel})` : ''}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Belum ada salinan dokumen (PDF/JPG/PNG)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.fileDataUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Lihat</span>
                        </button>
                        <a
                          href={item.fileDataUrl}
                          download={item.fileName || `${item.id}.pdf`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                        >
                          <Download className="w-3 h-3" />
                          <span>Unduh</span>
                        </a>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, {
                                fileName: undefined,
                                fileDataUrl: undefined,
                                fileSizeLabel: undefined,
                              })
                            }
                            aria-label={`Hapus berkas ${item.shortLabel}`}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}

                    {canEdit && (
                      <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#ECFDF5] hover:bg-emerald-100 text-[#15803D] text-[11px] font-semibold cursor-pointer transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>{item.fileName ? 'Ganti File' : 'Upload File'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          onChange={(e) => {
                            handleFileUpload(item.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            {canEdit ? (
              <button
                type="button"
                onClick={() => setDraft(DEFAULT_LEGALITAS_ITEMS)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Kembalikan Default
              </button>
            ) : (
              <span className="text-[11px] text-amber-700 font-semibold">
                Mode Lihat Saja · Hubungi Admin untuk mengubah legalitas
              </span>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                {canEdit ? 'Batal' : 'Tutup'}
              </button>
              {canEdit && (
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                >
                  Simpan Legalitas
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {previewDoc?.fileDataUrl && (
        <LegalitasDocumentPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
}

export function LegalitasDocumentPreviewModal({
  doc,
  onClose,
}: {
  doc: LegalitasItem;
  onClose: () => void;
}) {
  if (!doc.fileDataUrl) return null;
  const isImage = doc.fileDataUrl.startsWith('data:image/');

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full p-5 border border-slate-200 shadow-2xl space-y-3">
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
          <div className="min-w-0">
            <h4 className="font-display text-sm font-bold text-slate-900 truncate">
              {doc.namaDokumen}
            </h4>
            <p className="text-xs text-slate-500 truncate">{doc.fileName}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={doc.fileDataUrl}
              download={doc.fileName || `${doc.id}.pdf`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-slate-100 border border-slate-200 overflow-hidden max-h-[72vh] flex items-center justify-center">
          {isImage ? (
            <img
              src={doc.fileDataUrl}
              alt={doc.namaDokumen}
              className="max-h-[70vh] w-auto object-contain"
            />
          ) : (
            <iframe
              src={doc.fileDataUrl}
              title={doc.namaDokumen}
              className="w-full h-[70vh] bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
