import { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  DapurComputed,
  PenerimaManfaat,
  RelawanSdm,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { getSekolahPorsiCounts } from '../../utils/calculations';

interface StatistikDapurViewProps {
  dapurList: DapurComputed[];
  relawanList: RelawanSdm[];
  penerimaList: PenerimaManfaat[];
  sekolahList?: SekolahPosyandu[];
}

export function StatistikDapurView({
  dapurList,
  relawanList,
  penerimaList,
  sekolahList = [],
}: StatistikDapurViewProps) {
  const [selectedDapur, setSelectedDapur] = useState('ALL');

  const filteredDapurs = useMemo(
    () => dapurList.filter((d) => selectedDapur === 'ALL' || d.ID === selectedDapur),
    [dapurList, selectedDapur]
  );

  const dapurNames = useMemo(
    () => new Set(filteredDapurs.map((d) => d.Nama_Dapur)),
    [filteredDapurs]
  );

  const sdms = useMemo(
    () => relawanList.filter((r) => dapurNames.has(r.Dapur_SPPG) && r.Status_Aktif !== 'Non-Aktif'),
    [relawanList, dapurNames]
  );

  const pmsCount = useMemo(() => {
    return filteredDapurs.reduce(
      (sum, d) =>
        sum + getSekolahPorsiCounts(sekolahList, penerimaList, d.Nama_Dapur).totalPenerima,
      0
    );
  }, [filteredDapurs, sekolahList, penerimaList]);

  const kepala = sdms.find((r) => r.Peran_Struktur === 'Kepala SPPG');
  const gizi = sdms.find((r) => r.Peran_Struktur === 'Ahli Gizi');
  const akuntan = sdms.find((r) => r.Peran_Struktur === 'Akuntan');
  const relawans = sdms.filter((r) => r.Peran_Struktur === 'Relawan');

  const intiRows = [
    {
      role: 'Kepala SPPG',
      name: kepala?.Nama_Lengkap || filteredDapurs[0]?.Kepala_SPPG || '',
    },
    {
      role: 'Ahli Gizi',
      name: gizi?.Nama_Lengkap || filteredDapurs[0]?.Ahli_Gizi || '',
    },
    {
      role: 'Akuntan',
      name: akuntan?.Nama_Lengkap || filteredDapurs[0]?.Akuntan || '',
    },
  ];

  const targetPm = Math.max(1, filteredDapurs.length * 3000);
  const pctPm = Math.min(100, Math.round((pmsCount / targetPm) * 100));
  const pctRel = sdms.length > 0 ? Math.round((relawans.length / sdms.length) * 100) : 0;

  const sample = filteredDapurs[0];
  const checks = [
    { label: 'Foto Dapur SPPG', ok: Boolean(sample?.Foto_Dapur_Url) },
    { label: 'Sertifikasi Juknis BGN', ok: Boolean(sample?.Sertifikasi_BGN) },
    { label: 'Status Laik Higiene / Sanitasi', ok: Boolean(sample?.Status_Laik_Higiene) },
    { label: 'Legalitas Yayasan & Mitra', ok: Boolean(sample?.Legalitas_Mitra) },
    { label: 'Status Kepemilikan Bangunan', ok: Boolean(sample?.Status_Kepemilikan_Bangunan) },
    { label: 'Alamat Lengkap Dapur', ok: Boolean(sample?.Alamat_Lengkap) },
    {
      label: 'Wilayah Administratif (Prov/Kab/Kec/Kel)',
      ok: Boolean(sample?.Provinsi && sample?.Kabupaten && sample?.Kecamatan && sample?.Kelurahan),
    },
    { label: 'Titik Koordinat Lokasi', ok: Boolean(sample?.Koordinat) },
  ];
  const doneCount = checks.filter((c) => c.ok).length;

  return (
    <div className="space-y-6">
      {/* Filter Pilihan Dapur SPPG */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <label htmlFor="sel-statistik-dapur" className="text-xs font-semibold text-slate-600">
            Filter Dapur SPPG:
          </label>
          <select
            id="sel-statistik-dapur"
            value={selectedDapur}
            onChange={(e) => setSelectedDapur(e.target.value)}
            aria-label="Filter Dapur SPPG"
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">Semua Dapur SPPG</option>
            {dapurList.map((d) => (
              <option key={d.ID} value={d.ID}>
                {d.Kode_SPPG} · {d.Nama_Dapur}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {filteredDapurs.length} unit SPPG tersaring
        </span>
      </div>

      {/* 2-Column Core Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-base">
                Struktur Pengurus Inti Dapur
              </h2>
              <p className="text-xs text-slate-500">
                Kelengkapan Kepala SPPG, Ahli Gizi, Akuntan & Relawan
              </p>
            </div>
            <span className="text-xs font-semibold text-[#15803D]">
              {intiRows.filter((i) => i.name).length}/3 Terisi
            </span>
          </div>

          <div className="divide-y divide-slate-200/60">
            {intiRows.map((item) => (
              <div key={item.role} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#15803D]">{item.role}</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {item.name || 'Belum terisi'}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    item.name ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {item.name ? 'Tercatat' : 'Kosong'}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold text-slate-700 tabular-nums">
            <span>
              Total SDM aktif: {sdms.length} orang ({relawans.length} Relawan)
            </span>
            <span className="text-[#15803D]">{filteredDapurs.length} Dapur SPPG</span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-800">
                Sinkronisasi Penerima Manfaat per Dapur (Target 3.000/Dapur)
              </span>
              <span className="font-mono text-[#15803D] tabular-nums">{pctPm}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full bg-[#15803D] rounded-full transition-all"
                style={{ width: `${pctPm}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
              {pmsCount.toLocaleString('id-ID')} penerima manfaat aktif dari target kapasitas{' '}
              {targetPm.toLocaleString('id-ID')}
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-800">
                Proporsi Relawan Operasional terhadap Total SDM
              </span>
              <span className="font-mono text-amber-700 tabular-nums">{pctRel}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-amber-100 overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all"
                style={{ width: `${pctRel}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Gaji relawan masuk biaya operasional dapur
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#ECFDF5] text-xs space-y-1">
            <p className="font-bold text-slate-900">
              Catatan Juknis BGN & Keuangan Yayasan
            </p>
            <p className="text-slate-600 leading-relaxed">
              Kepala SPPG, Ahli Gizi, dan Akuntan tidak dibebankan ke pos biaya operasional
              dapur.
            </p>
          </div>
        </div>
      </div>

      {/* Checklist Legalitas & Data */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-base">
              Kelengkapan Data & Legalitas Dapur SPPG
              {sample ? ` · ${sample.Nama_Dapur}` : ''}
            </h2>
            <p className="text-xs text-slate-500">
              Dokumen, foto dapur, sertifikasi BGN, dan informasi lokasi dapur
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#15803D] tabular-nums">
            {doneCount}/{checks.length} Lengkap
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 text-sm">
          {checks.map((c) => (
            <div
              key={c.label}
              className="py-2.5 border-b border-slate-200/50 flex items-center justify-between gap-3"
            >
              <span className="font-medium text-slate-800">{c.label}</span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                  c.ok ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {c.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                <span>{c.ok ? 'Lengkap' : 'Perlu Dilengkapi'}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
