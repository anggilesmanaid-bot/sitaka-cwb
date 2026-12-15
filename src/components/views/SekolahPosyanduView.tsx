import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  AktifStatus,
  DapurComputed,
  JenisLembaga,
  PenerimaManfaat,
  SekolahPosyandu,
} from '../../types/cahayaGizi';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { ExportMenuButton } from '../ExportMenuButton';
import { WilayahIndonesiaSelects } from '../WilayahIndonesiaSelects';

interface SekolahPosyanduViewProps {
  sekolahList: SekolahPosyandu[];
  penerimaList: PenerimaManfaat[];
  dapurList: DapurComputed[];
  modalOpen: boolean;
  editingItem: SekolahPosyandu | null;
  onOpenCreate: () => void;
  onOpenEdit: (item: SekolahPosyandu) => void;
  onCloseModal: () => void;
  onSaveSekolah: (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => void;
  onDeleteSekolah: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function SekolahPosyanduView({
  sekolahList,
  penerimaList,
  dapurList,
  modalOpen,
  editingItem,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveSekolah,
  onDeleteSekolah,
  canEdit = true,
  canDelete = true,
}: SekolahPosyanduViewProps) {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState<'ALL' | JenisLembaga>('ALL');
  const [viewingItem, setViewingItem] = useState<SekolahPosyandu | null>(null);

  const countByLembaga = useMemo(() => {
    const map: Record<string, { kecil: number; besar: number; total: number }> = {};
    for (const p of penerimaList) {
      if (p.Status === 'Non-Aktif') continue;
      const cur = map[p.Sekolah_Posyandu] || { kecil: 0, besar: 0, total: 0 };
      if (/tk|paud|balita/i.test(p.Kategori || '')) {
        cur.kecil += 1;
      } else {
        cur.besar += 1;
      }
      cur.total += 1;
      map[p.Sekolah_Posyandu] = cur;
    }
    return map;
  }, [penerimaList]);

  const getLembagaCounts = (s: SekolahPosyandu) => {
    const hasManual =
      s.Penerima_Porsi_Kecil !== undefined || s.Penerima_Porsi_Besar !== undefined;
    if (hasManual) {
      const kecil = Math.max(0, Number(s.Penerima_Porsi_Kecil) || 0);
      const besar = Math.max(0, Number(s.Penerima_Porsi_Besar) || 0);
      return { kecil, besar, total: kecil + besar };
    }
    return countByLembaga[s.Nama_Lembaga] || { kecil: 0, besar: 0, total: 0 };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sekolahList.filter((s) => {
      if (filterJenis !== 'ALL' && s.Jenis_Lembaga !== filterJenis) return false;
      if (!q) return true;
      return (
        s.Nama_Lembaga.toLowerCase().includes(q) ||
        s.Wilayah.toLowerCase().includes(q) ||
        s.Dapur_SPPG.toLowerCase().includes(q) ||
        s.Penanggung_Jawab.toLowerCase().includes(q)
      );
    });
  }, [sekolahList, search, filterJenis]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, s) => {
        const c = getLembagaCounts(s);
        acc.kecil += c.kecil;
        acc.besar += c.besar;
        acc.total += c.total;
        return acc;
      },
      { kecil: 0, besar: 0, total: 0 }
    );
  }, [filtered, countByLembaga]);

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
              placeholder="Cari sekolah atau posyandu..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-white/70 border border-white rounded-xl">
            {(['ALL', 'Sekolah', 'Posyandu'] as const).map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setFilterJenis(j)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  filterJenis === j
                    ? 'bg-white text-[#15803D] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {j === 'ALL' ? 'Semua' : j}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton
            filenameBase="sekolah_posyandu_cahaya_wirabangsa"
            title="Data Sekolah & Posyandu Tersinkron"
            subtitle={`${filtered.length} lembaga tersaring`}
            sheetName="Sekolah dan Posyandu"
            getRows={() =>
              filtered.map((s) => {
                const counts = getLembagaCounts(s);
                return {
                  ID: s.ID,
                  Nama_Lembaga: s.Nama_Lembaga,
                  Jenis: s.Jenis_Lembaga,
                  Wilayah: s.Wilayah,
                  Dapur_SPPG: s.Dapur_SPPG,
                  Penanggung_Jawab: s.Penanggung_Jawab,
                  Porsi_Kecil: counts.kecil,
                  Porsi_Besar: counts.besar,
                  Total_Penerima: counts.total,
                  Status: s.Status,
                };
              })
            }
          />

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Sekolah / Posyandu</span>
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Nama Sekolah / Posyandu</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Alamat &amp; Wilayah</th>
                <th className="py-3 px-4">Dapur SPPG</th>
                <th className="py-3 px-4">Penanggung Jawab</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Porsi Kecil</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Porsi Besar</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Total Penerima</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-8 text-center text-xs text-slate-400"
                  >
                    Belum ada data sekolah atau posyandu.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const counts = getLembagaCounts(s);
                  return (
                    <tr key={s.ID} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.Nama_Lembaga}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-amber-700">
                        {s.Jenis_Lembaga}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{s.Wilayah}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#15803D]">
                        {s.Dapur_SPPG}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{s.Penanggung_Jawab}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {counts.kecil.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {counts.besar.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#15803D] tabular-nums">
                        {counts.total.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingItem(s)}
                            title={`Lihat detail ${s.Nama_Lembaga}`}
                            aria-label={`Lihat detail ${s.Nama_Lembaga}`}
                            className="p-1.5 rounded-lg text-[#15803D] hover:bg-emerald-50 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onOpenEdit(s)}
                              title={`Edit ${s.Nama_Lembaga}`}
                              aria-label={`Edit ${s.Nama_Lembaga}`}
                              className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Hapus Sekolah / Posyandu',
                                  message: `Hapus ${s.Nama_Lembaga}?`,
                                  confirmLabel: 'Hapus',
                                });
                                if (ok) {
                                  onDeleteSekolah(s.ID);
                                }
                              }}
                              title={`Hapus ${s.Nama_Lembaga}`}
                              aria-label={`Hapus ${s.Nama_Lembaga}`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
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
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50/90 border-t border-slate-200 text-xs font-bold text-slate-800">
                  <td colSpan={5} className="py-2.5 px-4 text-right text-slate-600">
                    Total ({filtered.length} lembaga):
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                    {totals.kecil.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                    {totals.besar.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#15803D]">
                    {totals.total.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <SekolahModal
        isOpen={modalOpen}
        item={editingItem}
        dapurList={dapurList}
        onClose={onCloseModal}
        onSave={onSaveSekolah}
      />

      <DataDetailModal
        isOpen={Boolean(viewingItem)}
        title={viewingItem?.Nama_Lembaga || 'Detail Sekolah / Posyandu'}
        subtitle={viewingItem ? `${viewingItem.Jenis_Lembaga} · ${viewingItem.Dapur_SPPG}` : undefined}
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
            ? (() => {
                const counts = getLembagaCounts(viewingItem);
                return [
                  { label: 'ID Lembaga', value: viewingItem.ID, mono: true },
                  { label: 'Jenis Lembaga', value: viewingItem.Jenis_Lembaga },
                  { label: 'Dapur SPPG', value: viewingItem.Dapur_SPPG, highlight: 'green' },
                  { label: 'Penanggung Jawab', value: viewingItem.Penanggung_Jawab },
                  { label: 'Alamat & Wilayah', value: viewingItem.Wilayah, fullWidth: true },
                  {
                    label: 'Penerima Porsi Kecil',
                    value: `${counts.kecil.toLocaleString('id-ID')} orang`,
                    mono: true,
                  },
                  {
                    label: 'Penerima Porsi Besar',
                    value: `${counts.besar.toLocaleString('id-ID')} orang`,
                    mono: true,
                  },
                  {
                    label: 'Total Penerima Manfaat',
                    value: `${counts.total.toLocaleString('id-ID')} orang`,
                    fullWidth: true,
                    highlight: 'green',
                    mono: true,
                  },
                ];
              })()
            : []
        }
      />
    </div>
  );
}

interface SekolahModalProps {
  isOpen: boolean;
  item: SekolahPosyandu | null;
  dapurList: DapurComputed[];
  onClose: () => void;
  onSave: (
    record: Omit<SekolahPosyandu, 'ID'> & { ID?: string; _Old_Nama_Lembaga?: string }
  ) => void;
}

function parseSekolahWilayah(raw: string): {
  provinsi: string;
  kabupaten: string;
  kecamatan: string;
  kelurahan: string;
  detail: string;
} {
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  let provinsi = '';
  let kabupaten = '';
  let kecamatan = '';
  let kelurahan = '';
  const detailParts: string[] = [];

  for (const part of parts) {
    if (/^Prov\.\s+/i.test(part)) {
      provinsi = part.replace(/^Prov\.\s+/i, '').trim();
    } else if (/^Kec\.\s+/i.test(part)) {
      kecamatan = part.replace(/^Kec\.\s+/i, '').trim();
    } else if (/^(Kel\.|Desa)\s+/i.test(part)) {
      kelurahan = part.replace(/^(Kel\.|Desa)\s+/i, '').trim();
    } else if (/^(KABUPATEN|KOTA)\s+/i.test(part) && !kabupaten) {
      kabupaten = part.trim();
    } else {
      detailParts.push(part);
    }
  }

  return {
    provinsi,
    kabupaten,
    kecamatan,
    kelurahan,
    detail: detailParts.join(', '),
  };
}

function SekolahModal({ isOpen, item, dapurList, onClose, onSave }: SekolahModalProps) {
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<JenisLembaga>('Sekolah');

  const [provinsi, setProvinsi] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kelurahan, setKelurahan] = useState('');
  const [detailAlamat, setDetailAlamat] = useState('');

  const [dapur, setDapur] = useState('');
  const [pj, setPj] = useState('');
  const [porsiKecil, setPorsiKecil] = useState('');
  const [porsiBesar, setPorsiBesar] = useState('');
  const [status, setStatus] = useState<AktifStatus>('Aktif');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setNama(item.Nama_Lembaga);
      setJenis(item.Jenis_Lembaga);
      setDapur(item.Dapur_SPPG);
      setPj(item.Penanggung_Jawab);
      setPorsiKecil(
        item.Penerima_Porsi_Kecil !== undefined ? String(item.Penerima_Porsi_Kecil) : ''
      );
      setPorsiBesar(
        item.Penerima_Porsi_Besar !== undefined ? String(item.Penerima_Porsi_Besar) : ''
      );
      setStatus(item.Status);
      const parsed = parseSekolahWilayah(item.Wilayah || '');
      setProvinsi(parsed.provinsi);
      setKabupaten(parsed.kabupaten);
      setKecamatan(parsed.kecamatan);
      setKelurahan(parsed.kelurahan);
      setDetailAlamat(parsed.detail || (!parsed.provinsi ? item.Wilayah || '' : ''));
    } else {
      setNama('');
      setJenis('Sekolah');
      setProvinsi('');
      setKabupaten('');
      setKecamatan('');
      setKelurahan('');
      setDetailAlamat('');
      setDapur(dapurList[0]?.Nama_Dapur || '');
      setPj('');
      setPorsiKecil('');
      setPorsiBesar('');
      setStatus('Aktif');
    }
  }, [isOpen, item, dapurList]);

  if (!isOpen) return null;

  const numPorsiKecil = Math.max(0, Math.round(Number(porsiKecil) || 0));
  const numPorsiBesar = Math.max(0, Math.round(Number(porsiBesar) || 0));
  const totalPenerima = numPorsiKecil + numPorsiBesar;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [
      detailAlamat.trim(),
      kelurahan ? `Kel. ${kelurahan}` : '',
      kecamatan ? `Kec. ${kecamatan}` : '',
      kabupaten,
      provinsi ? `Prov. ${provinsi}` : '',
    ].filter(Boolean);

    const constructedWilayah =
      parts.length > 0 ? parts.join(', ') : item?.Wilayah || 'Garut, Jawa Barat';

    onSave({
      ID: item?.ID,
      _Old_Nama_Lembaga: item?.Nama_Lembaga,
      Nama_Lembaga: nama.trim(),
      Jenis_Lembaga: jenis,
      Wilayah: constructedWilayah,
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Penanggung_Jawab: pj.trim(),
      Penerima_Porsi_Kecil: numPorsiKecil,
      Penerima_Porsi_Besar: numPorsiBesar,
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
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full p-6 border border-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            {item ? 'Edit Sekolah / Posyandu' : 'Tambah Sekolah / Posyandu'}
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
              Nama Sekolah / Posyandu *
            </label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Lembaga *
            </label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisLembaga)}
              className={inputCls}
            >
              <option value="Sekolah">Sekolah</option>
              <option value="Posyandu">Posyandu</option>
            </select>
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
            labelClassName="block text-xs font-semibold text-slate-700 mb-1"
            required={!item}
          />

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap / Jalan *
            </label>
            <input
              required
              value={detailAlamat}
              onChange={(e) => setDetailAlamat(e.target.value)}
              placeholder="Contoh: Jl. Pendidikan No. 45 / RT 02 RW 01"
              className={inputCls}
            />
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
              Penanggung Jawab *
            </label>
            <input
              required
              value={pj}
              onChange={(e) => setPj(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                Penerima Manfaat (Jumlah Porsi)
              </span>
              <span className="text-xs font-mono font-bold text-[#15803D] tabular-nums">
                Total: {totalPenerima.toLocaleString('id-ID')} penerima
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Penerima Manfaat Porsi Kecil *
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={porsiKecil}
                  onChange={(e) => setPorsiKecil(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Balita, PAUD, TK, atau SD Kelas 1–3
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Penerima Manfaat Porsi Besar *
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={porsiBesar}
                  onChange={(e) => setPorsiBesar(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  SD Kelas 4–6, SMP/SMA, Ibu Hamil &amp; Menyusui
                </p>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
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
