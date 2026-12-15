import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Calendar,
  Download,
  Eye,
  FileText,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AnggaranDapur,
  DapurComputed,
  InvestorComputed,
  LaporanPdf,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
  RelawanSdm,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import {
  buildDefaultNarrative,
  buildSppgReportData,
  computeDefaultSplitDate,
  formatRupiahPdf,
  formatTanggalIndonesia,
  generateSppgTemplatePdf,
} from '../../utils/sppgPdfReport';
import { useConfirm } from '../ConfirmDialog';
import { DateRangeCalendarPicker } from '../DateRangeCalendarPicker';

interface LaporanPdfViewProps {
  laporanList: LaporanPdf[];
  dapurList: DapurComputed[];
  penerimaList: PenerimaManfaat[];
  sekolahList?: SekolahPosyandu[];
  relawanList: RelawanSdm[];
  anggaranList: AnggaranDapur[];
  investorList: InvestorComputed[];
  porsiHarianList: PorsiHarian[];
  maintenanceList: MaintenanceDapur[];
  periodeSewaList: PeriodeSewaDapur[];
  onUploadPdf: (record: Omit<LaporanPdf, 'ID'>) => void;
  onDeletePdf: (id: string) => void;
  onNotify: (msg: string) => void;
  canDelete?: boolean;
}

type PreviewPageFilter = 'ALL' | '1' | '2' | '3' | '4' | '5' | '6' | '7';

function getMonthBounds(ym: string): { from: string; to: string } {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) {
    const now = new Date();
    const cy = now.getFullYear();
    const cm = String(now.getMonth() + 1).padStart(2, '0');
    const last = new Date(cy, now.getMonth() + 1, 0).getDate();
    return { from: `${cy}-${cm}-01`, to: `${cy}-${cm}-${String(last).padStart(2, '0')}` };
  }
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

export function LaporanPdfView({
  laporanList,
  dapurList,
  penerimaList,
  sekolahList = [],
  relawanList,
  anggaranList,
  investorList,
  porsiHarianList,
  maintenanceList,
  periodeSewaList,
  onUploadPdf,
  onDeletePdf,
  onNotify,
  canDelete = true,
}: LaporanPdfViewProps) {
  const confirm = useConfirm();

  // Generator state: kitchen & period
  const [selectedDapurName, setSelectedDapurName] = useState(
    () => dapurList[0]?.Nama_Dapur || ''
  );

  const selectedDapur = useMemo(
    () =>
      dapurList.find((d) => d.Nama_Dapur === selectedDapurName) || dapurList[0] || null,
    [dapurList, selectedDapurName]
  );

  const dapurDateBounds = useMemo(() => {
    const targetName = selectedDapur?.Nama_Dapur || '';
    const dates = [
      ...porsiHarianList
        .filter((p) => p.Dapur_SPPG === targetName)
        .map((p) => p.Tanggal)
        .filter(Boolean),
      ...maintenanceList
        .filter((m) => m.Dapur_SPPG === targetName)
        .map((m) => m.Tanggal)
        .filter(Boolean),
    ].sort();

    if (dates.length === 0) {
      const now = new Date();
      return getMonthBounds(
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
      );
    }
    return {
      from: dates[0],
      to: dates[dates.length - 1],
    };
  }, [selectedDapur, porsiHarianList, maintenanceList]);

  const [rangeFrom, setRangeFrom] = useState(() => dapurDateBounds.from);
  const [rangeTo, setRangeTo] = useState(() => dapurDateBounds.to);
  const [splitDate, setSplitDate] = useState(() =>
    computeDefaultSplitDate(dapurDateBounds.from, dapurDateBounds.to)
  );
  const [hasCustomDates, setHasCustomDates] = useState(false);

  useEffect(() => {
    if (!hasCustomDates) {
      setRangeFrom(dapurDateBounds.from);
      setRangeTo(dapurDateBounds.to);
      setSplitDate(computeDefaultSplitDate(dapurDateBounds.from, dapurDateBounds.to));
    }
  }, [dapurDateBounds, hasCustomDates]);

  const matchingMaintForNarrative = useMemo(() => {
    if (!selectedDapur) return [];
    return maintenanceList.filter(
      (m) =>
        m.Dapur_SPPG === selectedDapur.Nama_Dapur &&
        m.Tanggal >= rangeFrom &&
        m.Tanggal <= rangeTo
    );
  }, [selectedDapur, maintenanceList, rangeFrom, rangeTo]);

  // Editable editorial & signatory metadata (pre-filled from template + Web App)
  const [showEditor, setShowEditor] = useState(false);
  const [judulDokumen, setJudulDokumen] = useState('LAPORAN BULANAN');
  const [alamatYayasanBaris1, setAlamatYayasanBaris1] = useState(
    'Jl. Inpres No. 28 Desa Limbangan Tengah, Kecamatan BL. Limbangan'
  );
  const [alamatYayasanBaris2, setAlamatYayasanBaris2] = useState(
    'Kabupaten Garut, Jawa Barat 44186'
  );
  const [kontakYayasan, setKontakYayasan] = useState(
    'Email : wirabangsacahaya@gmail.com   Telp. 085220835798'
  );

  const [kendalaText, setKendalaText] = useState('');
  const [solusiText, setSolusiText] = useState('');
  const [catatanText, setCatatanText] = useState('');
  const [narrativeDirty, setNarrativeDirty] = useState(false);

  const [kotaTtd, setKotaTtd] = useState('Garut');
  const [tanggalTtd, setTanggalTtd] = useState(() => formatTanggalIndonesia(rangeTo));
  const [ttdDirty, setTtdDirty] = useState(false);
  const [namaKetua, setNamaKetua] = useState('R. RIZAL ALAM ARSYAD, S.H.');
  const [jabatanKetua, setJabatanKetua] = useState('KETUA');
  const [sertakanStempelTtd, setSertakanStempelTtd] = useState(true);

  useEffect(() => {
    if (!selectedDapur || narrativeDirty) return;
    const def = buildDefaultNarrative(selectedDapur, matchingMaintForNarrative);
    setKendalaText(def.kendala);
    setSolusiText(def.solusi);
    setCatatanText(def.catatan);
  }, [selectedDapur, matchingMaintForNarrative, narrativeDirty]);

  useEffect(() => {
    if (!ttdDirty) {
      setTanggalTtd(formatTanggalIndonesia(rangeTo));
    }
  }, [rangeTo, ttdDirty]);

  const handleResetNarrative = () => {
    if (!selectedDapur) return;
    const def = buildDefaultNarrative(selectedDapur, matchingMaintForNarrative);
    setKendalaText(def.kendala);
    setSolusiText(def.solusi);
    setCatatanText(def.catatan);
    setNarrativeDirty(false);
    setTanggalTtd(formatTanggalIndonesia(rangeTo));
    setTtdDirty(false);
    onNotify('Redaksi Kendala, Solusi & Catatan disinkronkan ulang dari data Web App.');
  };

  const reportData = useMemo(() => {
    if (!selectedDapur) return null;
    const defNarrative = buildDefaultNarrative(selectedDapur, matchingMaintForNarrative);
    return buildSppgReportData({
      config: {
        dapur: selectedDapur,
        rangeFrom,
        rangeTo: rangeTo >= rangeFrom ? rangeTo : rangeFrom,
        splitDate,
        judulDokumen: judulDokumen.trim() || 'LAPORAN BULANAN',
        alamatYayasanBaris1,
        alamatYayasanBaris2,
        kontakYayasan,
        kendalaText: kendalaText || defNarrative.kendala,
        solusiText: solusiText || defNarrative.solusi,
        catatanText: catatanText || defNarrative.catatan,
        kotaTtd: kotaTtd.trim() || 'Garut',
        tanggalTtd: tanggalTtd.trim() || formatTanggalIndonesia(rangeTo),
        namaKetua: namaKetua.trim() || 'R. RIZAL ALAM ARSYAD, S.H.',
        jabatanKetua: jabatanKetua.trim() || 'KETUA',
        sertakanStempelTtd,
      },
      penerimaList,
      sekolahList,
      relawanList,
      anggaranList,
      investorList,
      porsiHarianList,
      maintenanceList,
      periodeSewaList,
    });
  }, [
    selectedDapur,
    rangeFrom,
    rangeTo,
    splitDate,
    judulDokumen,
    alamatYayasanBaris1,
    alamatYayasanBaris2,
    kontakYayasan,
    kendalaText,
    solusiText,
    catatanText,
    kotaTtd,
    tanggalTtd,
    namaKetua,
    jabatanKetua,
    sertakanStempelTtd,
    matchingMaintForNarrative,
    penerimaList,
    sekolahList,
    relawanList,
    anggaranList,
    investorList,
    porsiHarianList,
    maintenanceList,
    periodeSewaList,
  ]);

  const [generating, setGenerating] = useState(false);
  const [previewPage, setPreviewPage] = useState<PreviewPageFilter>('ALL');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const handleDownloadTemplatePdf = async () => {
    if (!reportData) {
      onNotify('Pilih Dapur SPPG terlebih dahulu.');
      return;
    }
    setGenerating(true);
    try {
      const { filename } = await generateSppgTemplatePdf(reportData, 'download');
      onNotify(`Laporan PDF berhasil diunduh: ${filename}`);
    } catch {
      onNotify('Gagal membuat file PDF laporan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGeneratedToArchive = async () => {
    if (!reportData || !selectedDapur) return;
    setGenerating(true);
    try {
      const res = await generateSppgTemplatePdf(reportData, 'dataUrl');
      if (res.url) {
        onUploadPdf({
          Tanggal_Laporan: rangeTo,
          Dapur_SPPG: selectedDapur.Nama_Dapur,
          Judul_Laporan: `${judulDokumen || 'Laporan Bulanan'} (${reportData.periodeHeaderLabel})`,
          Nama_File_PDF: res.filename,
          Url_PDF: res.url,
          Pengunggah: 'Generator Laporan SITAKA',
          Catatan: `Total Porsi: ${reportData.opsTotal.totalPorsi.toLocaleString('id-ID')} · Pendapatan Bersih: ${formatRupiah(reportData.finTotal.pendapatanBersihAktual)}`,
          Ukuran_Bytes: Math.round((res.url.length * 3) / 4),
        });
      }
    } catch {
      onNotify('Gagal menyimpan PDF ke arsip.');
    } finally {
      setGenerating(false);
    }
  };

  // Manual Archive Upload state (existing feature preserved)
  const [uploadDapur, setUploadDapur] = useState(dapurList[0]?.Nama_Dapur || '');
  const [uploadTanggal, setUploadTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [uploadJudul, setUploadJudul] = useState('');
  const [uploadCatatan, setUploadCatatan] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showArchiveUpload, setShowArchiveUpload] = useState(false);

  const [search, setSearch] = useState('');
  const [filterDapur, setFilterDapur] = useState('ALL');
  const [previewPdf, setPreviewPdf] = useState<LaporanPdf | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onNotify('Pilih file PDF terlebih dahulu.');
      return;
    }
    if (!/\.pdf$/i.test(selectedFile.name) && selectedFile.type !== 'application/pdf') {
      onNotify('Hanya file format PDF (.pdf) yang diperbolehkan.');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const targetDapur = uploadDapur || dapurList[0]?.Nama_Dapur || '-';
      const cleanName = `${uploadTanggal}_${targetDapur.replace(/[^a-zA-Z0-9_-]/g, '_')}_${selectedFile.name}`;

      onUploadPdf({
        Tanggal_Laporan: uploadTanggal,
        Dapur_SPPG: targetDapur,
        Judul_Laporan: uploadJudul.trim() || selectedFile.name,
        Nama_File_PDF: cleanName,
        Url_PDF: dataUrl,
        Pengunggah: 'Admin Yayasan Cahaya Wirabangsa',
        Catatan: uploadCatatan.trim(),
        Ukuran_Bytes: selectedFile.size,
      });

      setUploadJudul('');
      setUploadCatatan('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploading(false);
    };
    reader.readAsDataURL(selectedFile);
  };

  const filteredArchive = useMemo(() => {
    const q = search.trim().toLowerCase();
    return laporanList.filter((item) => {
      if (filterDapur !== 'ALL' && item.Dapur_SPPG !== filterDapur) return false;
      if (!q) return true;
      return (
        item.Judul_Laporan.toLowerCase().includes(q) ||
        item.Nama_File_PDF.toLowerCase().includes(q) ||
        item.Dapur_SPPG.toLowerCase().includes(q) ||
        item.Catatan.toLowerCase().includes(q)
      );
    });
  }, [laporanList, search, filterDapur]);

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  const fmtInt = (n: number) => Math.round(n).toLocaleString('id-ID');
  const showPage = (pageNum: Exclude<PreviewPageFilter, 'ALL'>) =>
    previewPage === 'ALL' || previewPage === pageNum;

  return (
    <div className="space-y-6">
      {/* 1. Generator Laporan Bulanan SPPG */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#15803D]" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Cetak &amp; Unduh Laporan Resmi SPPG (Template PDF)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Pilih Dapur SPPG dan periode laporan. Seluruh data operasional, realisasi anggaran, sewa, maintenance, dan bagi hasil mitra/yayasan otomatis diambil dari data Web App.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              disabled={!reportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-[#15803D] disabled:opacity-50 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Dokumen</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEditor(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Redaksi &amp; Pengesahan</span>
            </button>

            <button
              type="button"
              onClick={handleSaveGeneratedToArchive}
              disabled={generating || !reportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-900 disabled:opacity-50 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Simpan ke Arsip</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTemplatePdf}
              disabled={generating || !reportData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{generating ? 'Menyiapkan PDF...' : 'Unduh Laporan PDF'}</span>
            </button>
          </div>
        </div>

        {/* Selectors Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/70">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Pilih Dapur SPPG
            </label>
            <select
              value={selectedDapur?.Nama_Dapur || ''}
              onChange={(e) => {
                setSelectedDapurName(e.target.value);
                setHasCustomDates(false);
                setNarrativeDirty(false);
              }}
              aria-label="Pilih Dapur SPPG"
              className={`${inputCls} bg-white font-semibold`}
            >
              {dapurList.map((d) => (
                <option key={d.ID} value={d.Nama_Dapur}>
                  {d.Nama_Dapur}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-semibold text-slate-600">
                Periode Laporan (Dari – Sampai)
              </label>
              {hasCustomDates && (
                <button
                  type="button"
                  onClick={() => setHasCustomDates(false)}
                  className="text-[10.5px] font-semibold text-[#15803D] hover:underline"
                >
                  Semua Tanggal
                </button>
              )}
            </div>
            <DateRangeCalendarPicker
              from={rangeFrom}
              to={rangeTo}
              isCustom={hasCustomDates}
              onReset={() => setHasCustomDates(false)}
              onChange={(nextFrom, nextTo) => {
                setRangeFrom(nextFrom);
                setRangeTo(nextTo);
                setSplitDate(computeDefaultSplitDate(nextFrom, nextTo));
                setHasCustomDates(true);
              }}
              ariaLabel="Pilih periode laporan dari tanggal ke tanggal"
            />
          </div>
        </div>

        {/* Live Data Sync Summary Strip */}
        {reportData && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-[#ECFDF5]/70 border border-emerald-200/70 rounded-xl p-3">
              <span className="text-[10.5px] font-semibold text-[#15803D] block">
                Total Porsi / PM
              </span>
              <span className="font-display text-base font-bold text-slate-900 tabular-nums">
                {fmtInt(reportData.opsTotal.totalPorsi)}
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                {reportData.opsTotal.hariOperasional} hari operasional ·{' '}
                {reportData.registeredCounts.total} PM terdaftar
              </span>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-3">
              <span className="text-[10.5px] font-semibold text-slate-500 block">
                Total Realisasi Anggaran
              </span>
              <span className="font-display text-base font-bold text-slate-900 tabular-nums">
                {formatRupiah(reportData.finTotal.totalRealisasiAnggaran)}
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                Bahan + Ops + Sewa
              </span>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-3">
              <span className="text-[10.5px] font-semibold text-slate-500 block">
                Pendapatan Kotor Sewa
              </span>
              <span className="font-display text-base font-bold text-[#15803D] tabular-nums">
                {formatRupiah(reportData.finTotal.pendapatanSewaKotor)}
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                Tarif {formatRupiah(reportData.tarifSewa)}/porsi
              </span>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-3">
              <span className="text-[10.5px] font-semibold text-slate-500 block">
                Biaya Maintenance
              </span>
              <span className="font-display text-base font-bold text-rose-600 tabular-nums">
                {formatRupiah(reportData.finTotal.totalBiayaMaintenance)}
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                {reportData.registeredCounts.maintenanceCount} catatan pemeliharaan
              </span>
            </div>

            <div className="bg-amber-50/80 border border-amber-200/70 rounded-xl p-3">
              <span className="text-[10.5px] font-semibold text-amber-900 block">
                Pendapatan Bersih
              </span>
              <span className="font-display text-base font-bold text-slate-900 tabular-nums">
                {formatRupiah(reportData.finTotal.pendapatanBersihAktual)}
              </span>
              <span className="block text-[10px] text-amber-800 mt-0.5">
                Yayasan 20% ({formatRupiah(reportData.yayasanRow.total)})
              </span>
            </div>
          </div>
        )}

      </div>

      {/* Pop-up Modal: Redaksi & Pengesahan */}
      {showEditor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowEditor(false);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-4xl w-full border border-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2 bg-white">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Redaksi Laporan, Alamat Yayasan &amp; Pengesahan
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Sesuaikan narasi Kendala, Solusi, Catatan, serta identitas penandatangan laporan.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetNarrative}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Sinkron Ulang Teks Otomatis</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditor(false)}
                  aria-label="Tutup modal redaksi"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto column-scroll space-y-4 bg-slate-50/60">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Judul Laporan (Sampul)
                  </label>
                  <input
                    type="text"
                    value={judulDokumen}
                    onChange={(e) => setJudulDokumen(e.target.value)}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Batas Akhir Tahap 1 (Tabel)
                  </label>
                  <input
                    type="date"
                    value={splitDate}
                    min={rangeFrom}
                    max={rangeTo}
                    onChange={(e) => setSplitDate(e.target.value)}
                    className={`${inputCls} bg-white font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Alamat Yayasan Baris 1
                  </label>
                  <input
                    type="text"
                    value={alamatYayasanBaris1}
                    onChange={(e) => setAlamatYayasanBaris1(e.target.value)}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Alamat Baris 2 &amp; Kontak
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <input
                      type="text"
                      value={alamatYayasanBaris2}
                      onChange={(e) => setAlamatYayasanBaris2(e.target.value)}
                      placeholder="Kabupaten / Provinsi / Kode Pos"
                      className={`${inputCls} bg-white`}
                    />
                    <input
                      type="text"
                      value={kontakYayasan}
                      onChange={(e) => setKontakYayasan(e.target.value)}
                      placeholder="Email & Telepon"
                      className={`${inputCls} bg-white`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    IV. Kendala Operasional
                  </label>
                  <textarea
                    rows={4}
                    value={kendalaText}
                    onChange={(e) => {
                      setKendalaText(e.target.value);
                      setNarrativeDirty(true);
                    }}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    IV. Solusi Penanganan
                  </label>
                  <textarea
                    rows={4}
                    value={solusiText}
                    onChange={(e) => {
                      setSolusiText(e.target.value);
                      setNarrativeDirty(true);
                    }}
                    className={`${inputCls} bg-white`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  V. Catatan Atas Laporan Bulanan
                </label>
                <textarea
                  rows={4}
                  value={catatanText}
                  onChange={(e) => {
                    setCatatanText(e.target.value);
                    setNarrativeDirty(true);
                  }}
                  className={`${inputCls} bg-white`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Kota Penandatanganan
                  </label>
                  <input
                    type="text"
                    value={kotaTtd}
                    onChange={(e) => setKotaTtd(e.target.value)}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tanggal Pengesahan
                  </label>
                  <input
                    type="text"
                    value={tanggalTtd}
                    onChange={(e) => {
                      setTanggalTtd(e.target.value);
                      setTtdDirty(true);
                    }}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nama Ketua Yayasan
                  </label>
                  <input
                    type="text"
                    value={namaKetua}
                    onChange={(e) => setNamaKetua(e.target.value)}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sertakanStempelTtd}
                      onChange={(e) => setSertakanStempelTtd(e.target.checked)}
                      className="accent-[#15803D]"
                    />
                    <span>Stempel &amp; TTD Digital</span>
                  </label>
                  <input
                    type="text"
                    value={jabatanKetua}
                    onChange={(e) => setJabatanKetua(e.target.value)}
                    aria-label="Jabatan"
                    className="w-20 text-right text-xs font-semibold text-slate-700 border-b border-slate-200 focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200/70 bg-white flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  setShowPreviewModal(true);
                }}
                disabled={!reportData}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Terapkan &amp; Pratinjau Laporan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Pop-up Modal: Pratinjau 7-Halaman Dokumen Laporan (A4) */}
      {showPreviewModal && reportData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 md:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPreviewModal(false);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-[96vw] xl:max-w-[1220px] max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/70 bg-white space-y-3 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Printer className="w-4 h-4 text-[#15803D]" />
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Pratinjau Dokumen Laporan ({reportData.config.dapur.Nama_Dapur})
                    </h3>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-[#15803D]" />
                      <span>
                        Periode {reportData.periodeHeaderLabel} · Kertas A4 (210 × 297 mm) · 7 Halaman · Font Arial
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPreviewModal(false);
                      setShowEditor(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Redaksi &amp; Pengesahan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTemplatePdf}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{generating ? 'Menyiapkan PDF...' : 'Unduh PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(false)}
                    aria-label="Tutup pratinjau dokumen"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'Semua (7 Hal.)' },
                    { id: '1', label: '1. Sampul' },
                    { id: '2', label: '2. Ringkasan' },
                    { id: '3', label: '3. Operasional' },
                    { id: '4', label: '4. Keuangan' },
                    { id: '5', label: '5. Maintenance' },
                    { id: '6', label: '6. Kendala & Catatan' },
                    { id: '7', label: '7. Penutup' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewPage(tab.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                      previewPage === tab.id
                        ? 'bg-[#15803D] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 bg-slate-200/80 p-4 md:p-6 space-y-6 overflow-auto column-scroll">
              {/* HALAMAN 1: SAMPUL */}
              {showPage('1') && (
                <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[22mm] py-[24mm] flex flex-col justify-between text-slate-900 font-report border border-slate-200 shrink-0">
                <div className="text-center space-y-4 pt-4">
                  <div className="space-y-1">
                    <h1 className="text-base md:text-lg font-bold tracking-wide uppercase">
                      SATUAN PELAYANAN PEMENUHAN GIZI (SPPG)
                    </h1>
                    <h2 className="text-base md:text-lg font-bold uppercase">
                      {reportData.config.dapur.Nama_Dapur}
                    </h2>
                  </div>
                  <div className="pt-2 space-y-0.5 text-sm">
                    <p className="uppercase">{reportData.config.judulDokumen}</p>
                    <p>Periode {reportData.periodeHeaderLabel}</p>
                  </div>
                </div>

                <div className="flex items-center justify-center py-8">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg"
                    alt="Logo Yayasan Cahaya Wirabangsa"
                    className="w-60 h-60 md:w-72 md:h-72 object-contain"
                  />
                </div>

                <div className="text-center space-y-1 text-xs md:text-sm pb-2">
                  <p className="font-bold uppercase text-sm md:text-base">
                    {reportData.namaYayasan}
                  </p>
                  <p>{reportData.config.alamatYayasanBaris1}</p>
                  <p>{reportData.config.alamatYayasanBaris2}</p>
                  <p className="pt-2">{reportData.config.kontakYayasan}</p>
                </div>
              </div>
            )}

            {/* HALAMAN 2: RINGKASAN EKSEKUTIF */}
            {showPage('2') && (
              <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[22mm] py-[24mm] text-slate-900 font-report border border-slate-200 space-y-5 text-[13px] leading-relaxed shrink-0">
                <div className="pl-6 space-y-4">
                  <div>
                    <h3 className="font-bold uppercase text-sm mb-1.5">RINGKASAN EKSEKUTIF</h3>
                    <p>
                      Laporan Bulanan Satuan Pelayanan Pemenuhan Gizi (SPPG){' '}
                      {reportData.namaDapurShort} {reportData.namaYayasan} ini telah disusun dan
                      disajikan sesuai dengan Kegiatan Operasional SPPG berdasarkan kaidah-kaidah
                      pengelolaan SPPG yang sehat. Laporan Bulanan ini meliputi:
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="font-bold">1. &nbsp;&nbsp;KINERJA OPERASIONAL</p>
                      <p className="pl-6 mt-1">
                        Kinerja Operasional menggambarkan kegiatan operasional SPPG yang berakhir
                        sampai dengan {reportData.tanggalAkhirLabel}.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold">2. &nbsp;&nbsp;KINERJA KEUANGAN</p>
                      <p className="pl-6 mt-1">
                        Kinerja Keuangan menggambarkan posisi keuangan yang diperoleh dari Nilai
                        Insentif atau Pendapatan Sewa pada Periode sampai dengan{' '}
                        {reportData.tanggalAkhirLabel}.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold">3. &nbsp;&nbsp;LAPORAN MAINTENANCE</p>
                      <p className="pl-6 mt-1">
                        Laporan Maintenance menyajikan rincian kegiatan pemeliharaan gedung,
                        peralatan masak, pendingin, instalasi, serta biaya perawatan SPPG untuk
                        periode sampai dengan {reportData.tanggalAkhirLabel}.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold">4. &nbsp;&nbsp;KENDALA DAN SOLUSI</p>
                      <p className="pl-6 mt-1">
                        Kendala dan Solusi menyajikan berbagai Kendala yang terjadi beserta solusi
                        untuk kendala untuk periode sampai dengan {reportData.tanggalAkhirLabel}.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold">5. &nbsp;&nbsp;CATATAN ATAS LAPORAN BULANAN</p>
                      <p className="pl-6 mt-1">
                        Catatan atas Laporan Bulanan menyajikan informasi tentang penjelasan atau
                        daftar terinci atau analisis atas nilai suatu pos yang disajikan dalam
                        Kinerja Operasional, Kinerja Keuangan, Laporan Maintenance, dan Kendala dan
                        Solusi yang berakhir sampai dengan tanggal {reportData.tanggalAkhirLabel}.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* HALAMAN 3: I. KINERJA OPERASIONAL */}
            {showPage('3') && (
              <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[20mm] py-[22mm] text-slate-900 font-report border border-slate-200 space-y-4 text-[12.5px] shrink-0">
                <div className="flex items-start gap-4">
                  <span className="font-bold">I.</span>
                  <div>
                    <h3 className="font-bold uppercase">KINERJA OPERASIONAL</h3>
                    <p className="mt-0.5 leading-snug">
                      Satuan Pelayanan Pemenuhan Gizi (SPPG) {reportData.config.dapur.Nama_Dapur},
                      Kinerja operasional untuk periode yang berakhir {reportData.tanggalAkhirLabel}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-[11.5px]">
                    <thead>
                      <tr className="font-bold text-center bg-white">
                        <th className="border border-slate-800 px-2 py-2 w-[34%]">URAIAN</th>
                        <th className="border border-slate-800 px-2 py-2 w-[14%]">CATATAN</th>
                        <th className="border border-slate-800 px-2 py-2 w-[17%]">
                          {reportData.p1HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[17%]">
                          {reportData.p2HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[18%]">
                          {reportData.totalHeaderLabel}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          PENERIMA MANFAAT
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Sekolah</td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.sekolah > 0
                            ? `${reportData.registeredCounts.sekolah} org`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.sekolah)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.sekolah)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.sekolah)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">B-3</td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.b3 > 0
                            ? `${reportData.registeredCounts.b3} org`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.b3)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.b3)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.b3)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Lainnya</td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.lainnya > 0
                            ? `${reportData.registeredCounts.lainnya} org`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.lainnya)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.lainnya)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.lainnya)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Jumlah Penerima Manfaat
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.total > 0
                            ? `${reportData.registeredCounts.total} aktif`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.totalPm)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.totalPm)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.totalPm)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          PORSI
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Porsi Besar</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.porsiBesar)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.porsiBesar)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.porsiBesar)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Porsi Kecil</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP1.porsiKecil)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsP2.porsiKecil)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {fmtInt(reportData.opsTotal.porsiKecil)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1.5 pl-5">Jumlah Porsi</td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center">
                          {reportData.opsTotal.hariOperasional} hari
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center">
                          {fmtInt(reportData.opsP1.totalPorsi)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center">
                          {fmtInt(reportData.opsP2.totalPorsi)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center">
                          {fmtInt(reportData.opsTotal.totalPorsi)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* HALAMAN 4: II. KINERJA KEUANGAN (LANDSCAPE A4) */}
            {showPage('4') && (
              <div className="bg-white shadow-md mx-auto w-[297mm] min-h-[210mm] px-[20mm] py-[18mm] text-slate-900 font-report border border-slate-200 space-y-3 text-[12px] shrink-0">
                <div className="flex items-start gap-4">
                  <span className="font-bold">II.</span>
                  <div>
                    <h3 className="font-bold uppercase">KINERJA KEUANGAN</h3>
                    <p className="mt-0.5">
                      Satuan Pelayanan Pemenuhan Gizi (SPPG) {reportData.config.dapur.Nama_Dapur}{' '}
                      periode {reportData.periodeHeaderLabel}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-[11px]">
                    <thead>
                      <tr className="font-bold text-center">
                        <th className="border border-slate-800 px-2 py-2 w-[36%]">URAIAN</th>
                        <th className="border border-slate-800 px-2 py-2 w-[10%]">CATATAN</th>
                        <th className="border border-slate-800 px-2 py-2 w-[18%]">
                          {reportData.p1HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[18%]">
                          {reportData.p2HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[18%]">
                          {reportData.totalHeaderLabel}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          REALISASI ANGGARAN BAHAN MAKANAN
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Bahan Makanan</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.bahanMakanan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.bahanMakanan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.bahanMakanan)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Jumlah Realisasi Anggaran Bahan Makanan
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.bahanMakanan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.bahanMakanan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.bahanMakanan)}
                        </td>
                      </tr>

                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          REALISASI ANGGARAN OPERASIONAL
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Biaya Relawan</td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.relawanAktif > 0
                            ? `${reportData.registeredCounts.relawanAktif} SDM`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.biayaRelawan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.biayaRelawan)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.biayaRelawan)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Biaya Operasional lainnya
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.biayaOperasionalLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.biayaOperasionalLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.biayaOperasionalLain)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">Jumlah Biaya</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.totalOperasional)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.totalOperasional)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.totalOperasional)}
                        </td>
                      </tr>

                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          REALISASI ANGGARAN SEWA / INSENTIF
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          SEWA (Rp. {reportData.tarifSewa.toLocaleString('id-ID')},- x PM x Jumlah
                          Hari)
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.anggaranSewa)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.anggaranSewa)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.anggaranSewa)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Jumlah Realisasi Anggaran Sewa/Insentif
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.anggaranSewa)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.anggaranSewa)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.anggaranSewa)}
                        </td>
                      </tr>

                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1">
                          TOTAL REALISASI ANGGARAN
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.totalRealisasiAnggaran)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.totalRealisasiAnggaran)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.totalRealisasiAnggaran)}
                        </td>
                      </tr>

                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          PENDAPATAN SEWA/INSENTIF
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          SEWA (Rp. {reportData.tarifSewa.toLocaleString('id-ID')},- x PM x Jumlah
                          Hari)
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pendapatanSewaKotor)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pendapatanSewaKotor)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pendapatanSewaKotor)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Jumlah Pendapatan Kotor
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pendapatanSewaKotor)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pendapatanSewaKotor)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pendapatanSewaKotor)}
                        </td>
                      </tr>

                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          BIAYA-BIAYA
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Pemeliharaan Gedung dan Operasional
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.registeredCounts.maintenanceCount > 0
                            ? `${reportData.registeredCounts.maintenanceCount} catatan`
                            : ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pemeliharaanGedungOps)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pemeliharaanGedungOps)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pemeliharaanGedungOps)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5">Biaya Lainnya</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.biayaMaintenanceLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.biayaMaintenanceLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.biayaMaintenanceLain)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">Jumlah Biaya</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.totalBiayaMaintenance)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.totalBiayaMaintenance)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.totalBiayaMaintenance)}
                        </td>
                      </tr>

                      <tr>
                        <td colSpan={5} className="border border-slate-800 px-2 py-1 font-bold">
                          PENDAPATAN BERSIH
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">
                          Pendapatan Bersih
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pendapatanBersihAktual)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pendapatanBersihAktual)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pendapatanBersihAktual)}
                        </td>
                      </tr>

                      <tr>
                        <td className="border border-slate-800 px-2 py-1 font-bold">
                          PEMBAGIAN PENDAPATAN
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pendapatanBersihDistribusi)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pendapatanBersihDistribusi)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pendapatanBersihDistribusi)}
                        </td>
                      </tr>

                      {reportData.mitraRows.map((m) => (
                        <tr key={m.id}>
                          <td className="border border-slate-800 px-2 py-1 pl-5 uppercase">
                            {m.nama}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-center">
                            {m.persenEfektifLabel}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(m.p1)}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(m.p2)}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(m.total)}
                          </td>
                        </tr>
                      ))}

                      <tr>
                        <td className="border border-slate-800 px-2 py-1 pl-5 uppercase">
                          {reportData.yayasanRow.nama}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-center">
                          {reportData.yayasanRow.labelPersen}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.yayasanRow.p1)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.yayasanRow.p2)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.yayasanRow.total)}
                        </td>
                      </tr>

                      {reportData.sisaYayasanRow && (
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 pl-5">
                            {reportData.sisaYayasanRow.label}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-center" />
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(reportData.sisaYayasanRow.p1)}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(reportData.sisaYayasanRow.p2)}
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-right">
                            {formatRupiahPdf(reportData.sisaYayasanRow.total)}
                          </td>
                        </tr>
                      )}

                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1 pl-5">Jumlah</td>
                        <td className="border border-slate-800 px-2 py-1 text-center" />
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.totalPembagian.p1)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.totalPembagian.p2)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.totalPembagian.total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* HALAMAN 5: III. LAPORAN MAINTENANCE */}
            {showPage('5') && (
              <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[20mm] py-[22mm] text-slate-900 font-report border border-slate-200 space-y-5 text-[12px] shrink-0">
                <div className="flex items-start gap-4">
                  <span className="font-bold">III.</span>
                  <div>
                    <h3 className="font-bold uppercase">LAPORAN MAINTENANCE</h3>
                    <p className="mt-0.5 leading-snug">
                      Satuan Pelayanan Pemenuhan Gizi (SPPG) {reportData.config.dapur.Nama_Dapur},
                      rincian pemeliharaan sarana dan peralatan dapur periode{' '}
                      {reportData.periodeHeaderLabel}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-[11px]">
                    <thead>
                      <tr className="font-bold text-center bg-white">
                        <th className="border border-slate-800 px-2 py-2 w-[6%]">NO</th>
                        <th className="border border-slate-800 px-2 py-2 w-[15%]">TANGGAL</th>
                        <th className="border border-slate-800 px-2 py-2 w-[17%]">KATEGORI</th>
                        <th className="border border-slate-800 px-2 py-2 w-[26%]">
                          URAIAN PEKERJAAN
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[14%]">
                          TEKNISI / VENDOR
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[9%]">STATUS</th>
                        <th className="border border-slate-800 px-2 py-2 w-[13%]">BIAYA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.maintenanceItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="border border-slate-800 px-3 py-4 text-center italic text-slate-600"
                          >
                            Tidak ada catatan pemeliharaan / maintenance pada periode ini.
                          </td>
                        </tr>
                      ) : (
                        [...reportData.maintenanceItems]
                          .sort((a, b) => a.Tanggal.localeCompare(b.Tanggal))
                          .map((item, idx) => (
                            <tr key={item.ID}>
                              <td className="border border-slate-800 px-2 py-1.5 text-center">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5 text-center">
                                {formatTanggalIndonesia(item.Tanggal)}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5">
                                {item.Kategori}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5">
                                <span>{item.Uraian}</span>
                                {item.Catatan && (
                                  <span className="block text-[10px] text-slate-600 mt-0.5">
                                    Catatan: {item.Catatan}
                                  </span>
                                )}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5">
                                {item.Teknisi_Vendor || '-'}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5 text-center">
                                {item.Status}
                              </td>
                              <td className="border border-slate-800 px-2 py-1.5 text-right">
                                {formatRupiahPdf(item.Biaya)}
                              </td>
                            </tr>
                          ))
                      )}
                      <tr className="font-bold">
                        <td colSpan={6} className="border border-slate-800 px-2 py-1.5">
                          Total Biaya Maintenance ({reportData.maintenanceItems.length} catatan)
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-right">
                          {formatRupiahPdf(reportData.finTotal.totalBiayaMaintenance)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-[11px]">
                    <thead>
                      <tr className="font-bold text-center">
                        <th className="border border-slate-800 px-2 py-2 w-[40%]">
                          REKAPITULASI MAINTENANCE
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[20%]">
                          {reportData.p1HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[20%]">
                          {reportData.p2HeaderLabel}
                        </th>
                        <th className="border border-slate-800 px-2 py-2 w-[20%]">
                          {reportData.totalHeaderLabel}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1">
                          Pemeliharaan Gedung dan Operasional
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.pemeliharaanGedungOps)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.pemeliharaanGedungOps)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.pemeliharaanGedungOps)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1">Biaya Lainnya</td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP1.biayaMaintenanceLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finP2.biayaMaintenanceLain)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right">
                          {formatRupiahPdf(reportData.finTotal.biayaMaintenanceLain)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td className="border border-slate-800 px-2 py-1.5">
                          Jumlah Biaya Maintenance
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-right">
                          {formatRupiahPdf(reportData.finP1.totalBiayaMaintenance)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-right">
                          {formatRupiahPdf(reportData.finP2.totalBiayaMaintenance)}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-right">
                          {formatRupiahPdf(reportData.finTotal.totalBiayaMaintenance)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* HALAMAN 6: IV. KENDALA DAN SOLUSI & V. CATATAN */}
            {showPage('6') && (
              <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[22mm] py-[24mm] text-slate-900 font-report border border-slate-200 space-y-8 text-[13px] leading-relaxed shrink-0">
                <div className="space-y-3">
                  <div className="flex items-start gap-4">
                    <span className="font-bold">IV.</span>
                    <h3 className="font-bold uppercase">KENDALA DAN SOLUSI</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-8">
                    <div>
                      <h4 className="font-bold uppercase mb-1.5">KENDALA</h4>
                      <p className="text-justify whitespace-pre-line">
                        {reportData.config.kendalaText}
                      </p>
                    </div>
                    <div>
                      <h4 className="font-bold uppercase mb-1.5">SOLUSI</h4>
                      <p className="text-justify whitespace-pre-line">
                        {reportData.config.solusiText}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-start gap-4">
                    <span className="font-bold">V.</span>
                    <h3 className="font-bold uppercase">CATATAN ATAS LAPORAN BULANAN</h3>
                  </div>
                  <p className="pl-8 text-justify indent-8 whitespace-pre-line">
                    {reportData.config.catatanText}
                  </p>
                </div>
              </div>
            )}

            {/* HALAMAN 7: PENUTUP */}
            {showPage('7') && (
              <div className="bg-white shadow-md mx-auto w-[210mm] min-h-[297mm] px-[22mm] py-[24mm] text-slate-900 font-report border border-slate-200 space-y-8 text-[13px] leading-relaxed shrink-0">
                <div className="pl-8 space-y-2">
                  <h3 className="font-bold uppercase">PENUTUP</h3>
                  <p className="text-justify">
                    Demikian laporan bulanan dapur Satuan Pelayanan Pemenuhan Gizi (SPPG){' '}
                    {reportData.config.dapur.Nama_Dapur} ini dibuat dan ditandatangani oleh Ketua{' '}
                    {reportData.namaYayasan}.
                  </p>
                </div>

                <div className="flex justify-end pt-4 pr-4">
                  <div className="text-center w-64 space-y-1">
                    <p>
                      {reportData.config.kotaTtd}, {reportData.config.tanggalTtd}
                    </p>
                    <p className="uppercase">{reportData.namaYayasan}</p>

                    <div className="h-24 flex items-center justify-center relative my-1">
                      {reportData.config.sertakanStempelTtd && (
                        <div className="relative flex items-center justify-center select-none">
                          <span className="text-emerald-700/65 font-bold text-sm leading-tight -rotate-6">
                            Cahaya Wirabangsa
                          </span>
                          <svg
                            viewBox="0 0 200 70"
                            className="w-44 h-16 absolute inset-0 m-auto pointer-events-none"
                            aria-hidden="true"
                          >
                            <path
                              d="M 28 48 C 52 12, 85 10, 72 34 C 58 58, 20 62, 30 50 C 48 34, 130 14, 168 24 C 180 27, 182 35, 170 40"
                              fill="none"
                              stroke="#1e293b"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                      )}
                    </div>

                    <p className="font-bold uppercase underline decoration-slate-900 underline-offset-2">
                      {reportData.config.namaKetua}
                    </p>
                    <p className="font-bold uppercase">{reportData.config.jabatanKetua}</p>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Arsip Laporan PDF (Existing Archive & Optional Upload) */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Arsip Laporan PDF ({filteredArchive.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul atau catatan..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <select
              value={filterDapur}
              onChange={(e) => setFilterDapur(e.target.value)}
              aria-label="Filter dapur arsip"
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#15803D]"
            >
              <option value="ALL">Semua Dapur</option>
              {dapurList.map((d) => (
                <option key={d.ID} value={d.Nama_Dapur}>
                  {d.Nama_Dapur}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowArchiveUpload((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Manual</span>
            </button>
          </div>
        </div>

        {showArchiveUpload && (
          <form
            onSubmit={handleUpload}
            className="p-4 bg-slate-50/70 border-b border-slate-200/60 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dapur SPPG
              </label>
              <select
                required
                value={uploadDapur}
                onChange={(e) => setUploadDapur(e.target.value)}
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
                Tanggal Laporan
              </label>
              <input
                type="date"
                required
                value={uploadTanggal}
                onChange={(e) => setUploadTanggal(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Laporan
              </label>
              <input
                type="text"
                required
                value={uploadJudul}
                onChange={(e) => setUploadJudul(e.target.value)}
                placeholder="Laporan SPPG"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                File PDF (.pdf)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                required
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className={`${inputCls} bg-white`}
              />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <input
                type="text"
                value={uploadCatatan}
                onChange={(e) => setUploadCatatan(e.target.value)}
                placeholder="Catatan operasional / distribusi"
                className={inputCls}
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Mengunggah...' : 'Simpan PDF'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Dapur SPPG</th>
                <th className="py-3 px-4">Judul &amp; File PDF</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredArchive.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    Belum ada laporan PDF tersimpan di arsip. Gunakan tombol &ldquo;Simpan ke
                    Arsip&rdquo; atau &ldquo;Upload Manual&rdquo; untuk mengarsipkan.
                  </td>
                </tr>
              ) : (
                filteredArchive.map((item) => (
                  <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {item.Tanggal_Laporan}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#15803D]">
                      {item.Dapur_SPPG}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 text-xs">{item.Judul_Laporan}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {item.Nama_File_PDF}
                        {item.Ukuran_Bytes
                          ? ` · ${(item.Ukuran_Bytes / 1024).toFixed(0)} KB`
                          : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{item.Catatan || '-'}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {item.Url_PDF && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewPdf(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#15803D]"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Buka</span>
                          </button>
                          <a
                            href={item.Url_PDF}
                            download={item.Nama_File_PDF}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800"
                          >
                            <Download className="w-3 h-3" />
                            <span>Unduh</span>
                          </a>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Hapus Laporan PDF',
                              message: `Hapus laporan PDF "${item.Judul_Laporan}"?`,
                              confirmLabel: 'Hapus',
                            });
                            if (ok) {
                              onDeletePdf(item.ID);
                            }
                          }}
                          title={`Hapus ${item.Judul_Laporan}`}
                          aria-label={`Hapus ${item.Judul_Laporan}`}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors align-middle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PDF Viewer Modal */}
      {previewPdf && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewPdf(null);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-4xl w-full p-5 border border-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-display font-bold text-sm text-slate-900">
                  {previewPdf.Judul_Laporan}
                </h4>
                <p className="text-xs text-slate-500 font-mono">
                  {previewPdf.Dapur_SPPG} · {previewPdf.Tanggal_Laporan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPdf(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              src={previewPdf.Url_PDF}
              title={previewPdf.Judul_Laporan}
              className="w-full h-[70vh] rounded-lg border border-slate-200 bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
}
