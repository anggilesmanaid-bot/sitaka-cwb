import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  DapurComputed,
  DapurSppg,
  DapurStatus,
  InvestorComputed,
  KelolaDapurSubTab,
  KategoriMaintenance,
  MaintenanceDapur,
  PorsiHarian,
  RelawanSdm,
  SekolahPosyandu,
  StatusMaintenance,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { WilayahIndonesiaSelects } from '../WilayahIndonesiaSelects';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { ExportMenuButton } from '../ExportMenuButton';

interface KelolaDapurViewProps {
  kelolaDapurSubTab?: KelolaDapurSubTab;
  dapurList: DapurComputed[];
  relawanList: RelawanSdm[];
  sekolahList: SekolahPosyandu[];
  investorList: InvestorComputed[];
  porsiHarianList: PorsiHarian[];
  maintenanceList: MaintenanceDapur[];
  modalOpen: boolean;
  editingDapur: DapurSppg | null;
  onOpenCreate: () => void;
  onOpenEdit: (dapur: DapurSppg) => void;
  onCloseModal: () => void;
  onSaveDapur: (record: Omit<DapurSppg, 'ID'> & { ID?: string }) => void;
  onDeleteDapur: (id: string) => void;
  onSavePorsiHarian: (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => void;
  onDeletePorsiHarian: (id: string) => void;
  onSaveMaintenance: (record: Omit<MaintenanceDapur, 'ID'> & { ID?: string }) => void;
  onDeleteMaintenance: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function KelolaDapurView({
  kelolaDapurSubTab = 'profil',
  dapurList,
  relawanList,
  sekolahList,
  investorList,
  porsiHarianList,
  maintenanceList,
  modalOpen,
  editingDapur,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveDapur,
  onDeleteDapur,
  onSavePorsiHarian,
  onDeletePorsiHarian,
  onSaveMaintenance,
  onDeleteMaintenance,
  canEdit = true,
  canDelete = true,
}: KelolaDapurViewProps) {
  const confirm = useConfirm();
  const [selectedId, setSelectedId] = useState<string>(dapurList[0]?.ID || '');
  const [viewingDapur, setViewingDapur] = useState<DapurComputed | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string; name?: string } | null>(
    null
  );

  useEffect(() => {
    if (!dapurList.some((d) => d.ID === selectedId)) {
      setSelectedId(dapurList[0]?.ID || '');
    }
  }, [dapurList, selectedId]);

  const selected = dapurList.find((d) => d.ID === selectedId) || dapurList[0] || null;

  const relawanDapur = selected
    ? relawanList.filter((r) => r.Dapur_SPPG === selected.Nama_Dapur)
    : [];
  const kelompokDapur = selected
    ? sekolahList.filter((s) => s.Dapur_SPPG === selected.Nama_Dapur)
    : [];
  const investorDapur = selected
    ? investorList.filter((inv) => inv.Dapur_SPPG === selected.Nama_Dapur)
    : [];

  return (
    <div className="space-y-6">
      {/* Selector & Toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <label htmlFor="sel-profil-dapur" className="text-xs font-semibold text-slate-600">
            Profil Dapur SPPG:
          </label>
          <select
            id="sel-profil-dapur"
            value={selected?.ID || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-white/90 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#15803D]"
          >
            {dapurList.map((d) => (
              <option key={d.ID} value={d.ID}>
                {d.Kode_SPPG} · {d.Nama_Dapur}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Dapur</span>
          </button>
        </div>
      </div>

      {/* Main Profile Panel */}
      {!selected ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600">Belum ada data Dapur SPPG.</p>
          <button
            type="button"
            onClick={onOpenCreate}
            className="px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold"
          >
            Tambah Dapur Pertama
          </button>
        </div>
      ) : kelolaDapurSubTab === 'legalitas' ? (
        <div className="glass-panel rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display font-bold text-slate-900 text-base">
                Legalitas &amp; Dokumen Resmi · {selected.Nama_Dapur}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sertifikasi, Perjanjian Kerja Sama (PKS), SLHS, Halal, dan dokumen perizinan dapur SPPG
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => onOpenEdit(selected)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-[#15803D] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Kelola / Unggah Dokumen</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Perjanjian Kerja Sama (PKS)',
                no: `PKS/${selected.Kode_SPPG}/2026`,
                desc: 'Surat perjanjian kerja sama operasional dapur dengan yayasan & mitra terkait.',
                hasFile: Boolean(selected.PKS_Url),
                fileName: selected.PKS_File_Name,
                url: selected.PKS_Url,
              },
              {
                title: 'Sertifikat Laik Higiene (SLHS)',
                no: 'SLHS-DINKES/2026/089',
                desc: 'Sertifikasi kelaikan higiene sanitasi pengelolaan makanan dan minuman.',
                hasFile: Boolean(selected.SLHS_Url),
                fileName: selected.SLHS_File_Name,
                url: selected.SLHS_Url,
              },
              {
                title: 'Sertifikat Halal Dapur',
                no: 'ID3211000982731',
                desc: 'Sertifikasi halal jaminan produk halal dari BPJPH / MUI.',
                hasFile: Boolean(selected.Halal_Url),
                fileName: selected.Halal_File_Name,
                url: selected.Halal_Url,
              },
              {
                title: 'Proposal & Anggaran Dapur',
                no: `PROP-${selected.Kode_SPPG}`,
                desc: 'Dokumen proposal perencanaan menu, kapasitas gizi, dan anggaran dapur.',
                hasFile: Boolean(selected.Proposal_Url),
                fileName: selected.Proposal_File_Name,
                url: selected.Proposal_Url,
              },
              {
                title: 'Sertifikat Kompetensi Chef / Juru Masak',
                no: 'SK-CHEF/2026/01',
                desc: 'Sertifikat pelatihan tata boga & standar gizi chef penanggung jawab.',
                hasFile: Boolean(selected.Chef_Url),
                fileName: selected.Chef_File_Name,
                url: selected.Chef_Url,
              },
            ].map((doc, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {doc.no}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        doc.hasFile
                          ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {doc.hasFile ? '✓ Terunggah' : 'Belum Ada File'}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-slate-900 text-sm">
                    {doc.title}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {doc.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono truncate max-w-[140px]">
                    {doc.fileName || 'Tidak ada file scan'}
                  </span>
                  {doc.url ? (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ label: doc.title, url: doc.url!, name: doc.fileName })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#15803D] text-xs font-semibold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat Dokumen</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">Belum diunggah</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row gap-6 items-stretch">
            <div className="relative w-full md:w-56 h-48 md:h-auto rounded-2xl bg-[#ECFDF5] border border-emerald-200/70 overflow-hidden flex items-center justify-center shrink-0">
              {selected.Foto_Dapur_Url ? (
                <img
                  src={selected.Foto_Dapur_Url}
                  alt={`Foto ${selected.Nama_Dapur}`}
                  className="md:absolute md:inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4 text-[#15803D]">
                  <ImageIcon className="w-8 h-8 mx-auto mb-1.5 opacity-70" />
                  <p className="text-xs font-semibold">Foto Dapur SPPG</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Unggah melalui tombol Edit Profil
                  </p>
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                    <span className="font-semibold text-[#15803D]">{selected.Kode_SPPG}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        selected.Status === 'Beroperasi'
                          ? 'text-emerald-600 font-semibold'
                          : 'text-amber-600 font-semibold'
                      }
                    >
                      {selected.Status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Diperbarui {selected.Update_Terakhir}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                    {selected.Nama_Dapur}
                  </h2>
                  <p className="text-xs font-semibold text-[#15803D]">
                    {selected.Nama_Yayasan}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 text-left">
                    {selected.Alamat_Lengkap}, {selected.Kelurahan}, {selected.Kecamatan},{' '}
                    {selected.Kabupaten}, {selected.Provinsi}
                  </p>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingDapur(selected)}
                      title={`Lihat Detail ${selected.Nama_Dapur}`}
                      aria-label={`Lihat Detail ${selected.Nama_Dapur}`}
                      className="p-2 rounded-xl hover:bg-emerald-50 text-[#15803D] transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onOpenEdit(selected)}
                        title={`Edit Profil & Legalitas ${selected.Nama_Dapur}`}
                        aria-label={`Edit Profil & Legalitas ${selected.Nama_Dapur}`}
                        className="p-2 rounded-xl hover:bg-amber-50 text-amber-700 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {canDelete && dapurList.length > 1 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Hapus Dapur SPPG',
                            message: `Hapus ${selected.Nama_Dapur}?`,
                            confirmLabel: 'Hapus',
                          });
                          if (ok) {
                            onDeleteDapur(selected.ID);
                          }
                        }}
                        title={`Hapus ${selected.Nama_Dapur}`}
                        aria-label={`Hapus ${selected.Nama_Dapur}`}
                        className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[#ECFDF5]">
                  <p className="text-[11px] font-semibold text-[#15803D]">Penerima Manfaat</p>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {selected.Jumlah_Penerima}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500">SDM & Relawan</p>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {selected.Jumlah_SDM}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({selected.Jumlah_Relawan} relawan)
                    </span>
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500">Sekolah / Posyandu</p>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {selected.Jumlah_Kelompok}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-100">
                  <p className="text-[11px] font-semibold text-amber-950">Sewa ke Yayasan</p>
                  <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatRupiah(selected.Pendapatan_Sewa_Yayasan)}
                  </p>
                  <p className="text-[11px] font-mono text-amber-900/80 tabular-nums mt-0.5">
                    {formatRupiah(selected.Tarif_Sewa_Per_Penerima || 2000)} ×{' '}
                    {selected.Total_Porsi.toLocaleString('id-ID')} porsi
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2-Column Structured Details separated by clean dividers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100 text-sm">
            <div className="space-y-2.5">
              <h3 className="font-display text-xs font-bold text-slate-500">
                Penanggung Jawab Utama Dapur
              </h3>
              <dl className="space-y-1.5 text-[13.5px]">
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">PIC</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.PIC || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Kepala SPPG</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Kepala_SPPG || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Ahli Gizi</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Ahli_Gizi || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Akuntan</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Akuntan || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Asisten Lapangan</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Asisten_Lapangan || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Admin</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Admin_Dapur || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-slate-500">Chef</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selected.Chef_Dapur || '-'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-xs font-bold text-slate-500">
                Sertifikasi &amp; Legalitas SPPG (Dokumen PDF)
              </h3>
              <dl className="space-y-1.5 text-xs">
                {[
                  {
                    label: 'Perjanjian Kerja Sama (PKS)',
                    url: selected.PKS_Url,
                    name: selected.PKS_File_Name,
                  },
                  {
                    label: 'Proposal',
                    url: selected.Proposal_Url,
                    name: selected.Proposal_File_Name,
                  },
                  {
                    label: 'Sertifikasi Laik Higiene Sanitasi (SLHS)',
                    url: selected.SLHS_Url || (selected.Status_Laik_Higiene ? 'default' : undefined),
                    name: selected.SLHS_File_Name || (selected.Status_Laik_Higiene ? selected.Status_Laik_Higiene : undefined),
                  },
                  {
                    label: 'Sertifikat Halal',
                    url: selected.Halal_Url,
                    name: selected.Halal_File_Name,
                  },
                  {
                    label: 'Sertifikat Chef',
                    url: selected.Chef_Url,
                    name: selected.Chef_File_Name,
                  },
                ].map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-1 border-b border-slate-100 gap-2"
                  >
                    <dt className="text-slate-600 font-medium">{doc.label}</dt>
                    <dd className="flex items-center gap-1.5 text-right">
                      {doc.url ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          {doc.url === 'default' ? (
                            <span className="text-emerald-700 font-semibold">Tersedia</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  label: doc.label,
                                  url: doc.url!,
                                  name: doc.name,
                                })
                              }
                              className="text-[#15803D] font-semibold hover:underline truncate max-w-[140px]"
                              title={doc.name || 'Lihat dokumen PDF'}
                            >
                              {doc.name || 'Lihat PDF'}
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          <span className="text-slate-400 italic">Belum diunggah</span>
                        </>
                      )}
                    </dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 py-1 pt-1">
                  <dt className="text-slate-500">Bangunan & Koordinat</dt>
                  <dd className="text-slate-800 text-right">
                    <span className="font-semibold">{selected.Status_Kepemilikan_Bangunan}</span>
                    {selected.Koordinat ? ` (${selected.Koordinat})` : ''}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Financial & Sync Footer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5 border-t border-slate-100 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-slate-900">
                Sekolah & Posyandu Tersinkron ({kelompokDapur.length})
              </p>
              <p className="text-slate-600 leading-relaxed">
                {kelompokDapur
                  .map((k) => `${k.Nama_Lembaga} (${k.Jenis_Lembaga})`)
                  .join(' · ') || 'Belum ada lembaga tersinkron'}
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-bold text-slate-900">Mitra & Bagi Hasil Sewa</p>
              <p className="text-slate-600 leading-relaxed tabular-nums">
                {investorDapur
                  .map(
                    (i) =>
                      `${i.Nama} (${i.Persentase_Bagian}% · Bersih ${formatRupiah(i.Bagi_Hasil_Bersih)})`
                  )
                  .join(' · ') || 'Belum ada mitra terdaftar'}
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-bold text-slate-900">Struktur Biaya Dapur & Yayasan</p>
              <p className="text-slate-600 leading-relaxed font-mono tabular-nums">
                Bahan Baku: {formatRupiah(selected.Anggaran_Bahan_Baku)} · Operasional Total:{' '}
                {formatRupiah(selected.Total_Operasional)} · Laba Bersih Sewa:{' '}
                {formatRupiah(selected.Laba_Bersih_Sewa)} ({selected.Persen_Laba_Bersih_Sewa}%)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tambah & Riwayat Data Penerima Manfaat Harian */}
      {selected && (
        <PenerimaHarianSection
          dapur={selected}
          porsiHarianList={porsiHarianList}
          onSave={onSavePorsiHarian}
          onDelete={onDeletePorsiHarian}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      )}

      {/* Papan Data Maintenance Dapur */}
      {selected && (
        <MaintenanceDapurSection
          dapur={selected}
          maintenanceList={maintenanceList}
          onSave={onSaveMaintenance}
          onDelete={onDeleteMaintenance}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      )}

      {/* Modal Form Tambah / Edit Dapur */}
      <DapurModal
        isOpen={modalOpen}
        dapur={editingDapur}
        onClose={onCloseModal}
        onSave={onSaveDapur}
      />

      {/* Modal Detail Profil Dapur */}
      <DataDetailModal
        isOpen={Boolean(viewingDapur)}
        title={viewingDapur?.Nama_Dapur || 'Detail Dapur SPPG'}
        subtitle={
          viewingDapur ? `${viewingDapur.Kode_SPPG} · ${viewingDapur.Nama_Yayasan}` : undefined
        }
        badge={
          viewingDapur
            ? {
                label: viewingDapur.Status,
                className:
                  viewingDapur.Status === 'Beroperasi'
                    ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                    : viewingDapur.Status === 'Verifikasi BGN'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200',
              }
            : undefined
        }
        onClose={() => setViewingDapur(null)}
        onEdit={
          canEdit && viewingDapur
            ? () => {
                const target = viewingDapur;
                setViewingDapur(null);
                onOpenEdit(target);
              }
            : undefined
        }
        fields={
          viewingDapur
            ? [
                {
                  label: 'Alamat & Wilayah',
                  value: `${viewingDapur.Alamat_Lengkap}, ${viewingDapur.Kelurahan}, ${viewingDapur.Kecamatan}, ${viewingDapur.Kabupaten}, ${viewingDapur.Provinsi}`,
                  fullWidth: true,
                },
                { label: 'Titik Koordinat', value: viewingDapur.Koordinat, mono: true },
                { label: 'Kepemilikan Bangunan', value: viewingDapur.Status_Kepemilikan_Bangunan },
                { label: 'Kepala SPPG', value: viewingDapur.Kepala_SPPG },
                { label: 'Ahli Gizi', value: viewingDapur.Ahli_Gizi },
                { label: 'Akuntan', value: viewingDapur.Akuntan },
                { label: 'Asisten Lapangan', value: viewingDapur.Asisten_Lapangan },
                { label: 'Admin Dapur', value: viewingDapur.Admin_Dapur },
                { label: 'Chef Dapur', value: viewingDapur.Chef_Dapur },
                { label: 'Sertifikasi BGN', value: viewingDapur.Sertifikasi_BGN },
                { label: 'Status Laik Higiene', value: viewingDapur.Status_Laik_Higiene },
                { label: 'Legalitas Mitra', value: viewingDapur.Legalitas_Mitra, fullWidth: true },
                {
                  label: 'Penerima Manfaat',
                  value: `${viewingDapur.Jumlah_Penerima.toLocaleString('id-ID')} orang (${viewingDapur.Jumlah_Kelompok} lembaga)`,
                  highlight: 'green',
                  mono: true,
                },
                {
                  label: 'Total Porsi Tersalurkan',
                  value: `${viewingDapur.Total_Porsi.toLocaleString('id-ID')} porsi`,
                  highlight: 'green',
                  mono: true,
                },
                {
                  label: 'Tarif Sewa / Porsi',
                  value: formatRupiah(viewingDapur.Tarif_Sewa_Per_Penerima),
                  mono: true,
                },
                {
                  label: 'Anggaran Bahan Baku',
                  value: formatRupiah(viewingDapur.Anggaran_Bahan_Baku),
                  mono: true,
                },
                {
                  label: 'Operasional Total',
                  value: formatRupiah(viewingDapur.Total_Operasional),
                  mono: true,
                },
                {
                  label: 'Laba Bersih Sewa',
                  value: `${formatRupiah(viewingDapur.Laba_Bersih_Sewa)} (${viewingDapur.Persen_Laba_Bersih_Sewa}%)`,
                  highlight: 'amber',
                  mono: true,
                },
              ]
            : []
        }
      />

      {/* In-App Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 border border-slate-200 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-display font-bold text-sm text-slate-900">
                  {previewDoc.label}
                </h4>
                <p className="text-[11px] text-slate-500">{previewDoc.name || 'Dokumen Legalitas'}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Tutup pratinjau"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewDoc.url.startsWith('data:image/') ? (
              <img
                src={previewDoc.url}
                alt={previewDoc.label}
                className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-50"
              />
            ) : (
              <iframe
                src={previewDoc.url}
                title={previewDoc.label}
                className="w-full h-[72vh] rounded-xl border border-slate-200"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface PenerimaHarianSectionProps {
  dapur: DapurComputed;
  porsiHarianList: PorsiHarian[];
  onSave: (record: Omit<PorsiHarian, 'ID'> & { ID?: string }) => void;
  onDelete: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

function PenerimaHarianSection({
  dapur,
  porsiHarianList,
  onSave,
  onDelete,
  canEdit = true,
  canDelete = true,
}: PenerimaHarianSectionProps) {
  const confirm = useConfirm();
  const dapurRecords = useMemo(
    () =>
      porsiHarianList
        .filter((p) => p.Dapur_SPPG === dapur.Nama_Dapur)
        .sort((a, b) => b.Tanggal.localeCompare(a.Tanggal)),
    [porsiHarianList, dapur.Nama_Dapur]
  );

  const defaultTarget = useMemo(() => {
    const latest = dapurRecords[0];
    if (latest && latest.Target_Porsi > 0) return String(latest.Target_Porsi);
    return String(dapur.Jumlah_Penerima || 0);
  }, [dapurRecords, dapur.Jumlah_Penerima]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<PorsiHarian | null>(null);
  const [editingId, setEditingId] = useState('');
  const [tanggal, setTanggal] = useState(getTodayIso);
  const [jumlahTerlayani, setJumlahTerlayani] = useState('');
  const [targetHarian, setTargetHarian] = useState(defaultTarget);
  const [cadangan, setCadangan] = useState('25');
  const [menuHarian, setMenuHarian] = useState('');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    setIsModalOpen(false);
    setEditingId('');
    setTanggal(getTodayIso());
    setJumlahTerlayani('');
    setTargetHarian(defaultTarget);
    setCadangan('25');
    setMenuHarian('');
    setCatatan('');
  }, [dapur.ID, defaultTarget]);

  const existingSameDate = useMemo(
    () => dapurRecords.find((r) => r.Tanggal === tanggal && r.ID !== editingId),
    [dapurRecords, tanggal, editingId]
  );

  const resetForm = () => {
    setEditingId('');
    setTanggal(getTodayIso());
    setJumlahTerlayani('');
    setTargetHarian(defaultTarget);
    setCadangan('25');
    setMenuHarian('');
    setCatatan('');
  };

  const handleOpenCreate = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleEdit = (item: PorsiHarian) => {
    setEditingId(item.ID);
    setTanggal(item.Tanggal);
    setJumlahTerlayani(String(item.Porsi_Tersalurkan));
    setTargetHarian(String(item.Target_Porsi));
    setCadangan(String(item.Porsi_Cadangan));
    setMenuHarian(item.Menu_Harian);
    setCatatan(item.Catatan || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: editingId || existingSameDate?.ID || undefined,
      Tanggal: tanggal,
      Dapur_SPPG: dapur.Nama_Dapur,
      Target_Porsi: Number(targetHarian) || 0,
      Porsi_Tersalurkan: Number(jumlahTerlayani) || 0,
      Porsi_Cadangan: Number(cadangan) || 0,
      Menu_Harian: menuHarian.trim(),
      Catatan: catatan.trim(),
    });
    handleCloseModal();
  };

  const previewCount = Number(jumlahTerlayani) || 0;
  const previewTarget = Number(targetHarian) || 0;
  const previewPct =
    previewTarget > 0 ? Math.min(100, Math.round((previewCount / previewTarget) * 100)) : 0;
  const tarifSewa = Number(dapur.Tarif_Sewa_Per_Penerima) || 2000;
  const previewSewaHarian = previewCount * tarifSewa;

  const totalTerlayaniTercatat = dapurRecords.reduce(
    (s, r) => s + (Number(r.Porsi_Tersalurkan) || 0),
    0
  );

  const inputCls =
    'w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <>
      {/* Riwayat Penerima Manfaat Harian per Dapur + Tombol Tindakan */}
      <section
        aria-label="Riwayat Penerima Manfaat Harian"
        className="glass-panel rounded-2xl overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                Penerima Manfaat Harian · {dapur.Nama_Dapur} ({dapurRecords.length} hari)
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                Akumulasi penerima manfaat tercatat: {totalTerlayaniTercatat.toLocaleString('id-ID')}{' '}
                porsi/orang · sinkron ke Ringkasan & Statistik Harian
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dapurRecords.length > 0 && (
              <ExportMenuButton
                filenameBase={`penerima_harian_${dapur.Kode_SPPG.toLowerCase()}`}
                title={`Penerima Manfaat Harian · ${dapur.Nama_Dapur}`}
                subtitle={`${dapur.Kode_SPPG} · ${dapurRecords.length} catatan`}
                sheetName="Penerima Harian"
                buttonClassName="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/85 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                getRows={() =>
                  dapurRecords.map((r) => ({
                    Tanggal: r.Tanggal,
                    Dapur_SPPG: r.Dapur_SPPG,
                    Target_Harian: r.Target_Porsi,
                    Penerima_Terlayani: r.Porsi_Tersalurkan,
                    Porsi_Cadangan: r.Porsi_Cadangan,
                    Sewa_Harian_Rp: r.Porsi_Tersalurkan * tarifSewa,
                    Menu_Harian: r.Menu_Harian,
                    Catatan: r.Catatan || '',
                  }))
                }
              />
            )}

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Data Penerima Manfaat Harian</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4 text-right">Penerima Harian</th>
                <th className="py-3 px-4 text-right">Sewa Harian</th>
                <th className="py-3 px-4">Menu & Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dapurRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    Belum ada catatan penerima manfaat harian untuk {dapur.Nama_Dapur}.
                  </td>
                </tr>
              ) : (
                dapurRecords.map((item) => {
                  const sewaHari = item.Porsi_Tersalurkan * tarifSewa;
                  return (
                    <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-900 text-xs">
                          {formatReadableDate(item.Tanggal)}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {item.Tanggal}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-xs font-bold text-[#15803D] tabular-nums">
                        {item.Porsi_Tersalurkan.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-amber-800 tabular-nums whitespace-nowrap">
                        {formatRupiah(sewaHari)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                        <p className="font-medium text-slate-800 line-clamp-1">{item.Menu_Harian}</p>
                        {item.Catatan && (
                          <p className="text-[11px] text-slate-400 line-clamp-1">{item.Catatan}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingItem(item)}
                            title={`Lihat detail tanggal ${item.Tanggal}`}
                            aria-label={`Lihat detail tanggal ${item.Tanggal}`}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              title={`Edit data tanggal ${item.Tanggal}`}
                              aria-label={`Edit data tanggal ${item.Tanggal}`}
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
                                  title: 'Hapus Penerima Manfaat Harian',
                                  message: `Hapus data harian tanggal ${item.Tanggal}?`,
                                  confirmLabel: 'Hapus',
                                });
                                if (ok) {
                                  onDelete(item.ID);
                                }
                              }}
                              title={`Hapus data tanggal ${item.Tanggal}`}
                              aria-label={`Hapus data tanggal ${item.Tanggal}`}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <DataDetailModal
        isOpen={Boolean(viewingItem)}
        title={`Data Porsi Harian · ${viewingItem ? formatReadableDate(viewingItem.Tanggal) : ''}`}
        subtitle={viewingItem ? `${viewingItem.Dapur_SPPG} · ${viewingItem.Tanggal}` : undefined}
        onClose={() => setViewingItem(null)}
        onEdit={
          canEdit && viewingItem
            ? () => {
                const target = viewingItem;
                setViewingItem(null);
                handleEdit(target);
              }
            : undefined
        }
        fields={
          viewingItem
            ? [
                { label: 'Tanggal', value: formatReadableDate(viewingItem.Tanggal) },
                { label: 'Dapur SPPG', value: viewingItem.Dapur_SPPG, highlight: 'green' },
                {
                  label: 'Target Porsi Harian',
                  value: `${viewingItem.Target_Porsi.toLocaleString('id-ID')} porsi`,
                  mono: true,
                },
                {
                  label: 'Porsi Tersalurkan',
                  value: `${viewingItem.Porsi_Tersalurkan.toLocaleString('id-ID')} porsi`,
                  highlight: 'green',
                  mono: true,
                },
                {
                  label: 'Porsi Cadangan',
                  value: `${viewingItem.Porsi_Cadangan.toLocaleString('id-ID')} porsi`,
                  mono: true,
                },
                {
                  label: 'Estimasi Sewa Harian',
                  value: formatRupiah(viewingItem.Porsi_Tersalurkan * tarifSewa),
                  highlight: 'amber',
                  mono: true,
                },
                { label: 'Menu Harian', value: viewingItem.Menu_Harian, fullWidth: true },
                { label: 'Catatan', value: viewingItem.Catatan || '-', fullWidth: true },
              ]
            : []
        }
      />

      {/* Pop-up Modal Form Tambah / Edit Data Penerima Manfaat Harian */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-pmh-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 id="modal-pmh-title" className="font-display text-base font-bold text-slate-900">
                  {editingId
                    ? 'Edit Data Penerima Manfaat Harian'
                    : 'Tambah Data Penerima Manfaat Harian'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {dapur.Nama_Dapur} ({dapur.Kode_SPPG})
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="pmh-tanggal"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tanggal *
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    id="pmh-tanggal"
                    type="date"
                    required
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className={`${inputCls} pl-8 font-mono`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pmh-jumlah"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Jumlah Penerima Manfaat Harian *
                </label>
                <input
                  id="pmh-jumlah"
                  type="number"
                  min="0"
                  required
                  value={jumlahTerlayani}
                  onChange={(e) => setJumlahTerlayani(e.target.value)}
                  placeholder="Contoh: 2840"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="pmh-target"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Target Penerima Harian *
                </label>
                <input
                  id="pmh-target"
                  type="number"
                  min="0"
                  required
                  value={targetHarian}
                  onChange={(e) => setTargetHarian(e.target.value)}
                  placeholder="2850"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="pmh-cadangan"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Porsi Cadangan *
                </label>
                <input
                  id="pmh-cadangan"
                  type="number"
                  min="0"
                  required
                  value={cadangan}
                  onChange={(e) => setCadangan(e.target.value)}
                  placeholder="25"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="pmh-menu"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Menu Harian *
                </label>
                <input
                  id="pmh-menu"
                  type="text"
                  required
                  value={menuHarian}
                  onChange={(e) => setMenuHarian(e.target.value)}
                  placeholder="Nasi, Ayam Teriyaki, Tumis Brokoli, Jeruk"
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="pmh-catatan"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Catatan Distribusi
                </label>
                <input
                  id="pmh-catatan"
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Distribusi sekolah & posyandu..."
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                  <span className="text-slate-600">
                    Capaian: <strong className="text-emerald-700">{previewPct}%</strong>
                  </span>
                  <span className="text-slate-600">
                    Estimasi Sewa Harian ({formatRupiah(tarifSewa)} ×{' '}
                    {previewCount.toLocaleString('id-ID')}):{' '}
                    <strong className="text-amber-900">{formatRupiah(previewSewaHarian)}</strong>
                  </span>
                </div>
                {existingSameDate && !editingId && (
                  <p className="text-amber-700 font-medium">
                    Tanggal {tanggal} sudah tercatat — menyimpan akan memperbarui data tanggal
                    tersebut.
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Simpan Perubahan' : 'Simpan Data Harian'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

const KATEGORI_MAINTENANCE: KategoriMaintenance[] = [
  'Peralatan Masak',
  'Chiller & Pendingin',
  'Instalasi Gas & Air',
  'Bangunan & Sanitasi',
  'Kendaraan Distribusi',
  'Lainnya',
];

interface MaintenanceDapurSectionProps {
  dapur: DapurComputed;
  maintenanceList: MaintenanceDapur[];
  onSave: (record: Omit<MaintenanceDapur, 'ID'> & { ID?: string }) => void;
  onDelete: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

function MaintenanceDapurSection({
  dapur,
  maintenanceList,
  onSave,
  onDelete,
  canEdit = true,
  canDelete = true,
}: MaintenanceDapurSectionProps) {
  const confirm = useConfirm();
  const dapurRecords = useMemo(
    () =>
      maintenanceList
        .filter((m) => m.Dapur_SPPG === dapur.Nama_Dapur)
        .sort((a, b) => b.Tanggal.localeCompare(a.Tanggal)),
    [maintenanceList, dapur.Nama_Dapur]
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<MaintenanceDapur | null>(null);
  const [editingId, setEditingId] = useState('');
  const [tanggal, setTanggal] = useState(getTodayIso);
  const [kategori, setKategori] = useState<KategoriMaintenance>('Peralatan Masak');
  const [uraian, setUraian] = useState('');
  const [biaya, setBiaya] = useState('');
  const [teknisi, setTeknisi] = useState('');
  const [status, setStatus] = useState<StatusMaintenance>('Selesai');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    setIsModalOpen(false);
    setEditingId('');
    setTanggal(getTodayIso());
    setKategori('Peralatan Masak');
    setUraian('');
    setBiaya('');
    setTeknisi('');
    setStatus('Selesai');
    setCatatan('');
  }, [dapur.ID]);

  const resetForm = () => {
    setEditingId('');
    setTanggal(getTodayIso());
    setKategori('Peralatan Masak');
    setUraian('');
    setBiaya('');
    setTeknisi('');
    setStatus('Selesai');
    setCatatan('');
  };

  const handleOpenCreate = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleEdit = (item: MaintenanceDapur) => {
    setEditingId(item.ID);
    setTanggal(item.Tanggal);
    setKategori(item.Kategori);
    setUraian(item.Uraian);
    setBiaya(String(item.Biaya));
    setTeknisi(item.Teknisi_Vendor);
    setStatus(item.Status);
    setCatatan(item.Catatan || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: editingId || undefined,
      Tanggal: tanggal,
      Dapur_SPPG: dapur.Nama_Dapur,
      Kategori: kategori,
      Uraian: uraian.trim(),
      Biaya: Number(biaya) || 0,
      Teknisi_Vendor: teknisi.trim() || '-',
      Status: status,
      Catatan: catatan.trim(),
    });
    handleCloseModal();
  };

  const totalBiayaMaintenance = dapurRecords.reduce(
    (s, r) => s + (Number(r.Biaya) || 0),
    0
  );

  const inputCls =
    'w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <>
      <section
        aria-label="Papan Data Maintenance Dapur"
        className="glass-panel rounded-2xl overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                Data Maintenance · {dapur.Nama_Dapur} ({dapurRecords.length} catatan)
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                Total biaya maintenance tercatat: {formatRupiah(totalBiayaMaintenance)} · sinkron
                ke perhitungan Mitra &amp; Yayasan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dapurRecords.length > 0 && (
              <ExportMenuButton
                filenameBase={`maintenance_${dapur.Kode_SPPG.toLowerCase()}`}
                title={`Data Maintenance · ${dapur.Nama_Dapur}`}
                subtitle={`${dapur.Kode_SPPG} · Total ${formatRupiah(totalBiayaMaintenance)}`}
                sheetName="Data Maintenance"
                buttonClassName="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/85 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                getRows={() =>
                  dapurRecords.map((r) => ({
                    Tanggal: r.Tanggal,
                    Dapur_SPPG: r.Dapur_SPPG,
                    Kategori: r.Kategori,
                    Uraian: r.Uraian,
                    Teknisi_Vendor: r.Teknisi_Vendor,
                    Biaya_Rp: r.Biaya,
                    Status: r.Status,
                    Catatan: r.Catatan || '',
                  }))
                }
              />
            )}

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Data Maintenance</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Kategori &amp; Uraian</th>
                <th className="py-3 px-4">Teknisi / Vendor</th>
                <th className="py-3 px-4 text-right">Biaya</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dapurRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    Belum ada catatan maintenance untuk {dapur.Nama_Dapur}.
                  </td>
                </tr>
              ) : (
                dapurRecords.map((item) => (
                  <tr key={item.ID} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-900 text-xs">
                        {formatReadableDate(item.Tanggal)}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {item.Tanggal}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-sm">
                      <p className="text-[11px] font-semibold text-[#15803D]">{item.Kategori}</p>
                      <p className="font-medium text-slate-900 line-clamp-1">{item.Uraian}</p>
                      {item.Catatan && (
                        <p className="text-[11px] text-slate-400 line-clamp-1">{item.Catatan}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {item.Teknisi_Vendor}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-bold text-rose-600 tabular-nums whitespace-nowrap">
                      {formatRupiah(item.Biaya)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          item.Status === 'Selesai'
                            ? 'text-emerald-600'
                            : item.Status === 'Proses'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }
                      >
                        {item.Status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingItem(item)}
                          title={`Lihat detail ${item.Uraian}`}
                          aria-label={`Lihat detail ${item.Uraian}`}
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            title={`Edit ${item.Uraian}`}
                            aria-label={`Edit ${item.Uraian}`}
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
                                title: 'Hapus Data Maintenance',
                                message: `Hapus catatan maintenance "${item.Uraian}"?`,
                                confirmLabel: 'Hapus',
                              });
                              if (ok) {
                                onDelete(item.ID);
                              }
                            }}
                            title={`Hapus ${item.Uraian}`}
                            aria-label={`Hapus ${item.Uraian}`}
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
      </section>

      <DataDetailModal
        isOpen={Boolean(viewingItem)}
        title={viewingItem?.Uraian || 'Detail Maintenance Dapur'}
        subtitle={viewingItem ? `${viewingItem.Kategori} · ${viewingItem.Dapur_SPPG}` : undefined}
        badge={
          viewingItem
            ? {
                label: viewingItem.Status,
                className:
                  viewingItem.Status === 'Selesai'
                    ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                    : viewingItem.Status === 'Proses'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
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
                handleEdit(target);
              }
            : undefined
        }
        fields={
          viewingItem
            ? [
                { label: 'Tanggal', value: formatReadableDate(viewingItem.Tanggal) },
                { label: 'Dapur SPPG', value: viewingItem.Dapur_SPPG, highlight: 'green' },
                { label: 'Kategori', value: viewingItem.Kategori },
                { label: 'Teknisi / Vendor', value: viewingItem.Teknisi_Vendor },
                {
                  label: 'Biaya Maintenance',
                  value: formatRupiah(viewingItem.Biaya),
                  highlight: 'rose',
                  mono: true,
                },
                { label: 'Status', value: viewingItem.Status },
                { label: 'Uraian Pekerjaan / Pengadaan', value: viewingItem.Uraian, fullWidth: true },
                { label: 'Catatan', value: viewingItem.Catatan || '-', fullWidth: true },
              ]
            : []
        }
      />

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-mnt-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 id="modal-mnt-title" className="font-display text-base font-bold text-slate-900">
                  {editingId ? 'Edit Data Maintenance Dapur' : 'Tambah Data Maintenance Dapur'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {dapur.Nama_Dapur} ({dapur.Kode_SPPG})
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup modal maintenance"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="mnt-tanggal"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tanggal *
                </label>
                <input
                  id="mnt-tanggal"
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="mnt-kategori"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Kategori Maintenance *
                </label>
                <select
                  id="mnt-kategori"
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as KategoriMaintenance)}
                  className={inputCls}
                >
                  {KATEGORI_MAINTENANCE.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="mnt-uraian"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Uraian Pekerjaan / Item *
                </label>
                <input
                  id="mnt-uraian"
                  type="text"
                  required
                  value={uraian}
                  onChange={(e) => setUraian(e.target.value)}
                  placeholder="Contoh: Servis kompor high-pressure & penggantian regulator"
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="mnt-biaya"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Biaya Maintenance (Rp) *
                </label>
                <input
                  id="mnt-biaya"
                  type="number"
                  min="0"
                  required
                  value={biaya}
                  onChange={(e) => setBiaya(e.target.value)}
                  placeholder="1500000"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="mnt-status"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Status *
                </label>
                <select
                  id="mnt-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StatusMaintenance)}
                  className={inputCls}
                >
                  <option value="Selesai">Selesai</option>
                  <option value="Proses">Proses</option>
                  <option value="Terjadwal">Terjadwal</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="mnt-teknisi"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Teknisi / Vendor
                </label>
                <input
                  id="mnt-teknisi"
                  type="text"
                  value={teknisi}
                  onChange={(e) => setTeknisi(e.target.value)}
                  placeholder="CV Teknik Dapur Jaya"
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="mnt-catatan"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Catatan Tambahan
                </label>
                <input
                  id="mnt-catatan"
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Rincian garansi atau kondisi alat..."
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Simpan Perubahan' : 'Simpan Data Maintenance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

interface DapurModalProps {
  isOpen: boolean;
  dapur: DapurSppg | null;
  onClose: () => void;
  onSave: (record: Omit<DapurSppg, 'ID'> & { ID?: string }) => void;
}

function DapurModal({ isOpen, dapur, onClose, onSave }: DapurModalProps) {
  const [form, setForm] = useState({
    Kode_SPPG: '',
    Nama_Dapur: '',
    Nama_Yayasan: 'Yayasan Cahaya Wirabangsa',
    Status: 'Beroperasi' as DapurStatus,
    PIC: '',
    Kepala_SPPG: '',
    Ahli_Gizi: '',
    Akuntan: '',
    Asisten_Lapangan: '',
    Admin_Dapur: '',
    Chef_Dapur: '',
    Tarif_Sewa_Per_Penerima: 2000,
    Sertifikasi_BGN: '',
    Status_Laik_Higiene: '',
    Legalitas_Mitra: '',
    PKS_Url: '',
    PKS_File_Name: '',
    Proposal_Url: '',
    Proposal_File_Name: '',
    SLHS_Url: '',
    SLHS_File_Name: '',
    Halal_Url: '',
    Halal_File_Name: '',
    Chef_Url: '',
    Chef_File_Name: '',
    Status_Kepemilikan_Bangunan: 'Sewa Jangka Panjang',
    Provinsi: '',
    Kabupaten: '',
    Kecamatan: '',
    Kelurahan: '',
    Alamat_Lengkap: '',
    Koordinat: '',
    Anggaran_Bahan_Baku: 35000000,
    Anggaran_Operasional_Lain: 7500000,
    Biaya_Operasional_Yayasan: 2500000,
    Foto_Dapur_Url: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (dapur) {
      setForm({
        Kode_SPPG: dapur.Kode_SPPG,
        Nama_Dapur: dapur.Nama_Dapur,
        Nama_Yayasan: dapur.Nama_Yayasan,
        Status: dapur.Status,
        PIC: dapur.PIC || '',
        Kepala_SPPG: dapur.Kepala_SPPG,
        Ahli_Gizi: dapur.Ahli_Gizi,
        Akuntan: dapur.Akuntan,
        Asisten_Lapangan: dapur.Asisten_Lapangan || '',
        Admin_Dapur: dapur.Admin_Dapur || '',
        Chef_Dapur: dapur.Chef_Dapur || '',
        Tarif_Sewa_Per_Penerima: dapur.Tarif_Sewa_Per_Penerima,
        Sertifikasi_BGN: dapur.Sertifikasi_BGN,
        Status_Laik_Higiene: dapur.Status_Laik_Higiene,
        Legalitas_Mitra: dapur.Legalitas_Mitra,
        PKS_Url: dapur.PKS_Url || '',
        PKS_File_Name: dapur.PKS_File_Name || '',
        Proposal_Url: dapur.Proposal_Url || '',
        Proposal_File_Name: dapur.Proposal_File_Name || '',
        SLHS_Url: dapur.SLHS_Url || '',
        SLHS_File_Name: dapur.SLHS_File_Name || '',
        Halal_Url: dapur.Halal_Url || '',
        Halal_File_Name: dapur.Halal_File_Name || '',
        Chef_Url: dapur.Chef_Url || '',
        Chef_File_Name: dapur.Chef_File_Name || '',
        Status_Kepemilikan_Bangunan: dapur.Status_Kepemilikan_Bangunan,
        Provinsi: dapur.Provinsi,
        Kabupaten: dapur.Kabupaten,
        Kecamatan: dapur.Kecamatan,
        Kelurahan: dapur.Kelurahan,
        Alamat_Lengkap: dapur.Alamat_Lengkap,
        Koordinat: dapur.Koordinat,
        Anggaran_Bahan_Baku: dapur.Anggaran_Bahan_Baku,
        Anggaran_Operasional_Lain: dapur.Anggaran_Operasional_Lain,
        Biaya_Operasional_Yayasan: dapur.Biaya_Operasional_Yayasan,
        Foto_Dapur_Url: dapur.Foto_Dapur_Url,
      });
    } else {
      setForm({
        Kode_SPPG: '',
        Nama_Dapur: '',
        Nama_Yayasan: 'Yayasan Cahaya Wirabangsa',
        Status: 'Beroperasi',
        PIC: '',
        Kepala_SPPG: '',
        Ahli_Gizi: '',
        Akuntan: '',
        Asisten_Lapangan: '',
        Admin_Dapur: '',
        Chef_Dapur: '',
        Tarif_Sewa_Per_Penerima: 2000,
        Sertifikasi_BGN: 'Terdaftar Juknis BGN',
        Status_Laik_Higiene: 'Laik Higiene Sanitasi',
        Legalitas_Mitra: 'SK Yayasan & PKS Mitra BGN Aktif',
        PKS_Url: '',
        PKS_File_Name: '',
        Proposal_Url: '',
        Proposal_File_Name: '',
        SLHS_Url: '',
        SLHS_File_Name: '',
        Halal_Url: '',
        Halal_File_Name: '',
        Chef_Url: '',
        Chef_File_Name: '',
        Status_Kepemilikan_Bangunan: 'Sewa Jangka Panjang',
        Provinsi: '',
        Kabupaten: '',
        Kecamatan: '',
        Kelurahan: '',
        Alamat_Lengkap: '',
        Koordinat: '',
        Anggaran_Bahan_Baku: 35000000,
        Anggaran_Operasional_Lain: 7500000,
        Biaya_Operasional_Yayasan: 2500000,
        Foto_Dapur_Url: '',
      });
    }
  }, [isOpen, dapur]);

  if (!isOpen) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, Foto_Dapur_Url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePdfUpload = (
    urlKey: 'PKS_Url' | 'Proposal_Url' | 'SLHS_Url' | 'Halal_Url' | 'Chef_Url',
    nameKey: 'PKS_File_Name' | 'Proposal_File_Name' | 'SLHS_File_Name' | 'Halal_File_Name' | 'Chef_File_Name',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({
          ...prev,
          [urlKey]: reader.result as string,
          [nameKey]: file.name,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ID: dapur?.ID,
      ...form,
      Update_Terakhir: new Date().toISOString().slice(0, 10),
    });
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {dapur ? 'Edit Profil Dapur SPPG' : 'Tambah Dapur SPPG Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Informasi Dapur */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
              <Building2 className="w-4 h-4 text-[#15803D]" />
              <span>Informasi Dapur SPPG</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode SPPG *</label>
                <input
                  required
                  value={form.Kode_SPPG}
                  onChange={(e) => setForm({ ...form, Kode_SPPG: e.target.value })}
                  placeholder="SPPG-JKT-03"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Dapur SPPG *
                </label>
                <input
                  required
                  value={form.Nama_Dapur}
                  onChange={(e) => setForm({ ...form, Nama_Dapur: e.target.value })}
                  placeholder="Dapur SPPG Menteng"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Yayasan *
                </label>
                <input
                  required
                  value={form.Nama_Yayasan}
                  onChange={(e) => setForm({ ...form, Nama_Yayasan: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status Dapur *</label>
                <div className="flex items-center gap-6 mt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="dapur_status"
                      checked={form.Status === 'Beroperasi'}
                      onChange={() => setForm({ ...form, Status: 'Beroperasi' })}
                      className="text-[#15803D] focus:ring-[#15803D]"
                    />
                    <span>Beroperasi</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="dapur_status"
                      checked={form.Status === 'Verifikasi BGN'}
                      onChange={() => setForm({ ...form, Status: 'Verifikasi BGN' })}
                      className="text-[#15803D] focus:ring-[#15803D]"
                    />
                    <span>Verifikasi BGN</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="dapur_status"
                      checked={form.Status === 'Non-Aktif'}
                      onChange={() => setForm({ ...form, Status: 'Non-Aktif' })}
                      className="text-[#15803D] focus:ring-[#15803D]"
                    />
                    <span>Non-Aktif</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIC</label>
                <input
                  value={form.PIC}
                  onChange={(e) => setForm({ ...form, PIC: e.target.value })}
                  placeholder="Nama PIC Dapur SPPG"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kepala SPPG *</label>
                <input
                  required
                  value={form.Kepala_SPPG}
                  onChange={(e) => setForm({ ...form, Kepala_SPPG: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ahli Gizi *</label>
                <input
                  required
                  value={form.Ahli_Gizi}
                  onChange={(e) => setForm({ ...form, Ahli_Gizi: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Akuntan *</label>
                <input
                  required
                  value={form.Akuntan}
                  onChange={(e) => setForm({ ...form, Akuntan: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Asisten Lapangan *</label>
                <input
                  required
                  value={form.Asisten_Lapangan}
                  onChange={(e) => setForm({ ...form, Asisten_Lapangan: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin *</label>
                <input
                  required
                  value={form.Admin_Dapur}
                  onChange={(e) => setForm({ ...form, Admin_Dapur: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chef *</label>
                <input
                  required
                  value={form.Chef_Dapur}
                  onChange={(e) => setForm({ ...form, Chef_Dapur: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tarif Sewa / Porsi (Rp) *
                </label>
                <input
                  type="number"
                  required
                  value={form.Tarif_Sewa_Per_Penerima}
                  onChange={(e) =>
                    setForm({ ...form, Tarif_Sewa_Per_Penerima: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Lokasi & Wilayah */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
              <MapPin className="w-4 h-4 text-[#15803D]" />
              <span>Lokasi &amp; Wilayah SPPG</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <WilayahIndonesiaSelects
                provinsi={form.Provinsi}
                kabupaten={form.Kabupaten}
                kecamatan={form.Kecamatan}
                kelurahan={form.Kelurahan}
                onChange={(next) =>
                  setForm((prev) => ({
                    ...prev,
                    Provinsi: next.provinsi,
                    Kabupaten: next.kabupaten,
                    Kecamatan: next.kecamatan,
                    Kelurahan: next.kelurahan,
                  }))
                }
                inputClassName={inputCls}
                labelClassName="block text-xs font-semibold text-slate-700 mb-1"
                required
              />
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Lengkap *
                </label>
                <input
                  required
                  value={form.Alamat_Lengkap}
                  onChange={(e) => setForm({ ...form, Alamat_Lengkap: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Koordinat GPS</label>
                <input
                  value={form.Koordinat}
                  onChange={(e) => setForm({ ...form, Koordinat: e.target.value })}
                  placeholder="-6.1785, 106.8682"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Foto Dapur */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-3">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Foto Dapur SPPG
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:bg-white transition-colors relative cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-[#15803D] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {form.Foto_Dapur_Url ? 'Foto Dapur Terunggah (Klik untuk mengganti)' : 'Klik atau seret file ke sini'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    JPG, JPEG, PNG, WEBP · Maks. 3MB
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Dokumen Legalitas PDF */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
              <FileText className="w-4 h-4 text-[#15803D]" />
              <span>Sertifikasi &amp; Legalitas SPPG (Dokumen PDF)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Perjanjian Kerja Sama (PKS)', urlKey: 'PKS_Url' as const, nameKey: 'PKS_File_Name' as const, val: form.PKS_File_Name },
                { label: 'Proposal', urlKey: 'Proposal_Url' as const, nameKey: 'Proposal_File_Name' as const, val: form.Proposal_File_Name },
                { label: 'Sertifikat Laik Higiene (SLHS)', urlKey: 'SLHS_Url' as const, nameKey: 'SLHS_File_Name' as const, val: form.SLHS_File_Name },
                { label: 'Sertifikat Halal', urlKey: 'Halal_Url' as const, nameKey: 'Halal_File_Name' as const, val: form.Halal_File_Name },
              ].map((doc, idx) => (
                <div key={idx} className="bg-white rounded-xl p-3 border border-slate-200/70 space-y-1.5">
                  <label className="block font-semibold text-slate-800">
                    {doc.label} {doc.val && <span className="text-emerald-600">(✓ Terunggah)</span>}
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => handlePdfUpload(doc.urlKey, doc.nameKey, e)}
                    className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-emerald-50 file:text-[#15803D] hover:file:bg-emerald-100 cursor-pointer"
                  />
                </div>
              ))}
              <div className="sm:col-span-2 bg-white rounded-xl p-3 border border-slate-200/70 space-y-1.5">
                <label className="block font-semibold text-slate-800">
                  Sertifikat Chef {form.Chef_File_Name && <span className="text-emerald-600">(✓ Terunggah)</span>}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handlePdfUpload('Chef_Url', 'Chef_File_Name', e)}
                  className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-emerald-50 file:text-[#15803D] hover:file:bg-emerald-100 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-sm"
            >
              Simpan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
