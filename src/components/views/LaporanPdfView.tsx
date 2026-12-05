import React, { useMemo, useRef, useState } from 'react';
import { Download, Eye, Search, Trash2, Upload, X } from 'lucide-react';
import { DapurComputed, LaporanPdf } from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';

interface LaporanPdfViewProps {
  laporanList: LaporanPdf[];
  dapurList: DapurComputed[];
  onUploadPdf: (record: Omit<LaporanPdf, 'ID'>) => void;
  onDeletePdf: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function LaporanPdfView({
  laporanList,
  dapurList,
  onUploadPdf,
  onDeletePdf,
  onNotify,
}: LaporanPdfViewProps) {
  const confirm = useConfirm();
  const [dapur, setDapur] = useState(dapurList[0]?.Nama_Dapur || '');
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [judul, setJudul] = useState('');
  const [catatan, setCatatan] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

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
      const targetDapur = dapur || dapurList[0]?.Nama_Dapur || '-';
      const cleanName = `${tanggal}_${targetDapur.replace(/[^a-zA-Z0-9_-]/g, '_')}_${selectedFile.name}`;

      onUploadPdf({
        Tanggal_Laporan: tanggal,
        Dapur_SPPG: targetDapur,
        Judul_Laporan: judul.trim() || selectedFile.name,
        Nama_File_PDF: cleanName,
        Url_PDF: dataUrl,
        Pengunggah: 'Admin Yayasan Cahaya Wirabangsa',
        Catatan: catatan.trim(),
        Ukuran_Bytes: selectedFile.size,
      });

      setJudul('');
      setCatatan('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploading(false);
    };
    reader.readAsDataURL(selectedFile);
  };

  const filtered = useMemo(() => {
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

  return (
    <div className="space-y-6">
      {/* Upload Form */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="font-display text-base font-bold text-slate-900 mb-1">
          Upload Laporan Harian (PDF)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Unggah dokumen laporan harian berformat .pdf untuk arsip operasional Dapur SPPG.
        </p>

        <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dapur SPPG</label>
            <select
              required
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
              Tanggal Laporan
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Laporan
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Laporan Harian SPPG"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan operasional / distribusi harian"
              className={inputCls}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Mengunggah...' : 'Upload PDF'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Table Laporan PDF */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">
            Arsip Laporan Harian PDF ({filtered.length})
          </h3>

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
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Dapur SPPG</th>
                <th className="py-3 px-4">Judul & File PDF</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    Belum ada laporan harian PDF yang diunggah.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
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
                        className="inline-flex items-center justify-center p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
