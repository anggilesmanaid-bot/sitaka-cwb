import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AktifStatus,
  DapurComputed,
  InvestorComputed,
  InvestorDapur,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
} from '../../types/cahayaGizi';
import { formatRupiah } from '../../utils/calculations';
import { useConfirm } from '../ConfirmDialog';
import { DataDetailModal } from '../DataDetailModal';
import { DateRangeCalendarPicker } from '../DateRangeCalendarPicker';
import { ExportMenuButton } from '../ExportMenuButton';

interface InvestorViewProps {
  investorList: InvestorComputed[];
  dapurList: DapurComputed[];
  periodeSewaList: PeriodeSewaDapur[];
  porsiHarianList: PorsiHarian[];
  maintenanceList: MaintenanceDapur[];
  penerimaList?: PenerimaManfaat[];
  onSaveInvestor: (record: Omit<InvestorDapur, 'ID'> & { ID?: string }) => void;
  onDeleteInvestor: (id: string) => void;
  onSavePeriodeSewa?: (record: Omit<PeriodeSewaDapur, 'ID'> & { ID?: string }) => void;
  onDeletePeriodeSewa?: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

function getCurrentMonthIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMonthDateBounds(monthIso: string): { from: string; to: string } {
  const [y, m] = monthIso.split('-').map(Number);
  if (!y || !m) {
    return getMonthDateBounds(getCurrentMonthIso());
  }
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    from: `${y}-${mm}-01`,
    to: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

function formatDateShort(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function InvestorView({
  investorList,
  dapurList,
  periodeSewaList,
  porsiHarianList,
  maintenanceList,
  penerimaList = [],
  onSaveInvestor,
  onDeleteInvestor,
  canEdit = true,
  canDelete = true,
}: InvestorViewProps) {
  const confirm = useConfirm();

  const dataDateBounds = useMemo(() => {
    const dates = [
      ...porsiHarianList.map((p) => p.Tanggal).filter(Boolean),
      ...maintenanceList.map((m) => m.Tanggal).filter(Boolean),
    ].sort();
    if (dates.length === 0) {
      return getMonthDateBounds(getCurrentMonthIso());
    }
    return {
      from: dates[0],
      to: dates[dates.length - 1],
    };
  }, [porsiHarianList, maintenanceList]);

  const [isCustomRange, setIsCustomRange] = useState(false);
  const [rangeFrom, setRangeFrom] = useState<string>(() => dataDateBounds.from);
  const [rangeTo, setRangeTo] = useState<string>(() => dataDateBounds.to);

  useEffect(() => {
    if (!isCustomRange) {
      setRangeFrom(dataDateBounds.from);
      setRangeTo(dataDateBounds.to);
    }
  }, [isCustomRange, dataDateBounds]);

  // Mitra add/edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [nama, setNama] = useState('');
  const [nik, setNik] = useState('');
  const [npwp, setNpwp] = useState('');
  const [telp, setTelp] = useState('');
  const [email, setEmail] = useState('');
  const [dapur, setDapur] = useState(dapurList[0]?.Nama_Dapur || '');
  const [persen, setPersen] = useState('50');
  const [nilai, setNilai] = useState('250000000');
  const [status, setStatus] = useState<AktifStatus>('Aktif');

  const activeRangeLabel = useMemo(
    () =>
      rangeFrom === rangeTo
        ? formatDateShort(rangeFrom)
        : `${formatDateShort(rangeFrom)} – ${formatDateShort(rangeTo)}`,
    [rangeFrom, rangeTo]
  );

  // Unified financial waterfall per Dapur SPPG synchronized directly with Kelola Dapur boards (rangeFrom..rangeTo)
  const dapurRangeBreakdown = useMemo(() => {
    const fromMonth = rangeFrom.slice(0, 7);
    const toMonth = rangeTo.slice(0, 7);

    return dapurList.map((d) => {
      const tarifSewa = Number(d.Tarif_Sewa_Per_Penerima) || 2000;

      const penerimaDapur = (penerimaList || []).filter(
        (p) => p.Dapur_SPPG === d.Nama_Dapur && p.Status !== 'Non-Aktif'
      );
      const jumlahPenerima = penerimaDapur.length;

      // Synced directly with Sewa Harian column in Kelola Dapur SPPG
      const porsiEntries = porsiHarianList.filter(
        (p) =>
          p.Dapur_SPPG === d.Nama_Dapur &&
          p.Tanggal >= rangeFrom &&
          p.Tanggal <= rangeTo
      );
      const hariTercatat = porsiEntries.length;
      const totalPorsi = porsiEntries.reduce(
        (s, p) => s + (Number(p.Porsi_Tersalurkan) || 0),
        0
      );
      const kotor = porsiEntries.reduce(
        (s, p) => s + (Number(p.Porsi_Tersalurkan) || 0) * tarifSewa,
        0
      );

      // Synced directly with Data Maintenance board in Kelola Dapur
      const maintenanceEntries = maintenanceList.filter(
        (m) =>
          m.Dapur_SPPG === d.Nama_Dapur &&
          m.Tanggal >= rangeFrom &&
          m.Tanggal <= rangeTo
      );
      const maintenanceCount = maintenanceEntries.length;
      const maintenance = maintenanceEntries.reduce(
        (s, m) => s + (Number(m.Biaya) || 0),
        0
      );

      const entry =
        periodeSewaList.find(
          (p) =>
            p.Dapur_SPPG === d.Nama_Dapur &&
            p.Periode >= fromMonth &&
            p.Periode <= toMonth
        ) || null;

      const selisihAktual = kotor - maintenance;
      const bersihDistribusi = Math.max(0, selisihAktual);
      const bagianYayasan20 = Math.round(bersihDistribusi * 0.2);
      const poolMitra80 = bersihDistribusi - bagianYayasan20;

      const activeMitra = investorList.filter(
        (i) => i.Dapur_SPPG === d.Nama_Dapur && i.Status === 'Aktif'
      );

      const mitraShares = activeMitra.map((inv) => {
        const pct = Number(inv.Persentase_Bagian) || 0;
        const nominal = Math.round((poolMitra80 * pct) / 100);
        return {
          ...inv,
          Bagi_Hasil_Bersih_Periode: nominal,
        };
      });

      const totalPersenMitra = activeMitra.reduce(
        (s, i) => s + (Number(i.Persentase_Bagian) || 0),
        0
      );
      const totalBagianMitra = mitraShares.reduce(
        (s, m) => s + m.Bagi_Hasil_Bersih_Periode,
        0
      );
      const sisaUntukYayasan = selisihAktual - totalBagianMitra;

      return {
        dapur: d,
        periodeLabel: activeRangeLabel,
        jumlahPenerima,
        hariTercatat,
        maintenanceCount,
        entry,
        totalPorsi,
        tarifSewa,
        kotor,
        maintenance,
        selisihAktual,
        bersihDistribusi,
        bagianYayasan20,
        poolMitra80,
        mitraShares,
        totalPersenMitra,
        totalBagianMitra,
        sisaUntukYayasan,
      };
    });
  }, [
    dapurList,
    periodeSewaList,
    porsiHarianList,
    maintenanceList,
    penerimaList,
    rangeFrom,
    rangeTo,
    activeRangeLabel,
    investorList,
  ]);

  const pendapatanKotorPeriode = useMemo(
    () => dapurRangeBreakdown.reduce((s, d) => s + d.kotor, 0),
    [dapurRangeBreakdown]
  );
  const biayaMaintenancePeriode = useMemo(
    () => dapurRangeBreakdown.reduce((s, d) => s + d.maintenance, 0),
    [dapurRangeBreakdown]
  );
  const pendapatanBersihPeriode = pendapatanKotorPeriode - biayaMaintenancePeriode;

  // Period/range-aware rows for the Mitra table
  const investorRowsPeriode = useMemo(() => {
    return investorList.map((inv) => {
      const ref = dapurRangeBreakdown.find((d) => d.dapur.Nama_Dapur === inv.Dapur_SPPG);
      const totalPorsiDapur = ref ? ref.totalPorsi : 0;
      const tarifSewaDapur = ref ? ref.tarifSewa : 2000;
      const kotorDapur = ref ? ref.kotor : 0;
      const maintenanceDapur = ref ? ref.maintenance : 0;
      const bersihDapur = ref ? ref.bersihDistribusi : 0;
      const poolMitraDapur = ref ? ref.poolMitra80 : 0;
      const pct = Number(inv.Persentase_Bagian) || 0;
      const bagiHasilBersih =
        inv.Status === 'Aktif' ? Math.round((poolMitraDapur * pct) / 100) : 0;

      return {
        ...inv,
        Total_Porsi_Periode: totalPorsiDapur,
        Tarif_Sewa_Dapur: tarifSewaDapur,
        Kotor_Dapur_Periode: kotorDapur,
        Maintenance_Dapur_Periode: maintenanceDapur,
        Bersih_Dapur_Periode: bersihDapur,
        Pool_Mitra_Periode: poolMitraDapur,
        Bagi_Hasil_Bersih_Periode: bagiHasilBersih,
      };
    });
  }, [investorList, dapurRangeBreakdown]);

  // Aggregate total net revenue per Mitra across all kitchens matching the calendar filter
  const rekapPerMitra = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        nama: string;
        nik: string;
        totalInvestasi: number;
        totalPendapatan: number;
        rincianDapur: { dapur: string; persen: number; nominal: number }[];
      }
    >();

    for (const card of dapurRangeBreakdown) {
      for (const share of card.mitraShares) {
        const key = `${share.NIK.trim() || share.Nama.trim().toLowerCase()}`;
        const existing = map.get(key) || {
          key,
          nama: share.Nama,
          nik: share.NIK,
          totalInvestasi: 0,
          totalPendapatan: 0,
          rincianDapur: [],
        };
        existing.totalInvestasi += Number(share.Nilai_Investasi) || 0;
        existing.totalPendapatan += share.Bagi_Hasil_Bersih_Periode;
        existing.rincianDapur.push({
          dapur: share.Dapur_SPPG,
          persen: share.Persentase_Bagian,
          nominal: share.Bagi_Hasil_Bersih_Periode,
        });
        map.set(key, existing);
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalPendapatan - a.totalPendapatan);
  }, [dapurRangeBreakdown]);

  // Aggregate total revenue for Yayasan across all kitchens matching the calendar filter
  const rekapYayasan = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        nama: string;
        totalPendapatan20: number;
        totalHakYayasan: number;
        rincianDapur: {
          dapur: string;
          bagian20: number;
          hakYayasan: number;
          bersih: number;
        }[];
      }
    >();

    for (const card of dapurRangeBreakdown) {
      const namaYayasan = card.dapur.Nama_Yayasan?.trim() || 'Yayasan Cahaya Wirabangsa';
      const key = namaYayasan.toLowerCase();
      const existing = map.get(key) || {
        key,
        nama: namaYayasan,
        totalPendapatan20: 0,
        totalHakYayasan: 0,
        rincianDapur: [],
      };
      existing.totalPendapatan20 += card.bagianYayasan20;
      existing.totalHakYayasan += card.sisaUntukYayasan;
      existing.rincianDapur.push({
        dapur: card.dapur.Nama_Dapur,
        bagian20: card.bagianYayasan20,
        hakYayasan: card.sisaUntukYayasan,
        bersih: card.bersihDistribusi,
      });
      map.set(key, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.totalPendapatan20 - a.totalPendapatan20);
  }, [dapurRangeBreakdown]);

  const allocatedForDapur = useMemo(() => {
    const targetDapur = dapur || dapurList[0]?.Nama_Dapur || '';
    return investorList
      .filter((i) => i.Dapur_SPPG === targetDapur && i.ID !== editingId && i.Status === 'Aktif')
      .reduce((s, i) => s + (Number(i.Persentase_Bagian) || 0), 0);
  }, [investorList, dapur, dapurList, editingId]);

  const projectedShare = allocatedForDapur + (Number(persen) || 0);

  const resetForm = () => {
    setEditingId('');
    setNama('');
    setNik('');
    setNpwp('');
    setTelp('');
    setEmail('');
    setDapur(dapurList[0]?.Nama_Dapur || '');
    setPersen('50');
    setNilai('250000000');
    setStatus('Aktif');
  };

  const [viewingItem, setViewingItem] = useState<(typeof investorRowsPeriode)[number] | null>(
    null
  );

  const handleOpenCreate = () => {
    resetForm();
    setModalOpen(true);
  };

  const handleEdit = (inv: InvestorComputed) => {
    setEditingId(inv.ID);
    setNama(inv.Nama);
    setNik(inv.NIK);
    setNpwp(inv.NPWP);
    setTelp(inv.No_Telepon);
    setEmail(inv.Email);
    setDapur(inv.Dapur_SPPG);
    setPersen(String(inv.Persentase_Bagian));
    setNilai(String(inv.Nilai_Investasi));
    setStatus(inv.Status);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveInvestor({
      ID: editingId || undefined,
      Nama: nama.trim(),
      NIK: nik.trim(),
      NPWP: npwp.trim(),
      No_Telepon: telp.trim(),
      Email: email.trim(),
      Dapur_SPPG: dapur || dapurList[0]?.Nama_Dapur || '',
      Persentase_Bagian: Number(persen) || 0,
      Nilai_Investasi: Number(nilai) || 0,
      Status: status,
    });
    setModalOpen(false);
    resetForm();
  };

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]';

  return (
    <div className="space-y-6">
      {/* Unified Single Calendar Date-Range Filter Bar */}
      <section
        aria-label="Filter Periode Bagi Hasil"
        className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Calendar className="w-4 h-4 text-[#15803D]" />
            <span>Filter Periode:</span>
          </div>

          <DateRangeCalendarPicker
            from={rangeFrom}
            to={rangeTo}
            isCustom={isCustomRange}
            onReset={() => {
              setIsCustomRange(false);
              setRangeFrom(dataDateBounds.from);
              setRangeTo(dataDateBounds.to);
            }}
            onChange={(nextFrom, nextTo) => {
              setRangeFrom(nextFrom);
              setRangeTo(nextTo);
              setIsCustomRange(true);
            }}
            ariaLabel="Filter rentang tanggal bagi hasil"
            buttonClassName="inline-flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-[#ECFDF5] text-[#15803D] border border-emerald-200 text-xs font-semibold hover:bg-emerald-100/70 transition-colors"
          />

          {isCustomRange && (
            <button
              type="button"
              onClick={() => {
                setIsCustomRange(false);
                setRangeFrom(dataDateBounds.from);
                setRangeTo(dataDateBounds.to);
              }}
              className="text-[11px] font-semibold text-[#15803D] hover:underline"
            >
              Semua Tanggal
            </button>
          )}
        </div>
      </section>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="glass-panel rounded-2xl p-5 bg-[#ECFDF5]/60">
          <span className="text-xs font-semibold text-[#15803D]">
            Pendapatan Kotor
          </span>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatRupiah(pendapatanKotorPeriode)}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <span className="text-xs font-semibold text-slate-500">
            Biaya Maintenance (Semua Dapur)
          </span>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatRupiah(biayaMaintenancePeriode)}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 bg-amber-50/85">
          <span className="text-xs font-semibold text-amber-900">
            Pendapatan Bersih
          </span>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatRupiah(pendapatanBersihPeriode)}
          </p>
        </div>
      </div>

      {/* Table Investor & Button Tambah Investor */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Daftar Mitra &amp; Pembagian Hasil Bersih ({investorList.length})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Rentang {activeRangeLabel} · Dihitung dari Pendapatan Bersih masing-masing dapur
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ExportMenuButton
              filenameBase={`mitra_bagi_hasil_${rangeFrom}_${rangeTo}`}
              title="Daftar Mitra & Pembagian Hasil Bersih"
              subtitle={`Rentang ${activeRangeLabel}`}
              sheetName="Mitra Bagi Hasil"
              getRows={() =>
                investorRowsPeriode.map((inv) => ({
                  Rentang_Tanggal: `${rangeFrom} s/d ${rangeTo}`,
                  ID: inv.ID,
                  NIK: inv.NIK,
                  Nama: inv.Nama,
                  NPWP: inv.NPWP,
                  Telepon: inv.No_Telepon,
                  Email: inv.Email,
                  Dapur_SPPG: inv.Dapur_SPPG,
                  Total_Porsi_Periode: inv.Total_Porsi_Periode,
                  Tarif_Sewa_Per_Porsi: inv.Tarif_Sewa_Dapur,
                  Pendapatan_Kotor_Dapur: inv.Kotor_Dapur_Periode,
                  Biaya_Maintenance_Dapur: inv.Maintenance_Dapur_Periode,
                  Pendapatan_Bersih_Dapur: inv.Bersih_Dapur_Periode,
                  Persentase_Bagian: inv.Persentase_Bagian,
                  Nilai_Investasi: inv.Nilai_Investasi,
                  Bagi_Hasil_Bersih_Mitra: inv.Bagi_Hasil_Bersih_Periode,
                  Status: inv.Status,
                }))
              }
            />

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Mitra</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="py-3 px-3">NIK</th>
                <th className="py-3 px-3">Nama</th>
                <th className="py-3 px-3">NPWP</th>
                <th className="py-3 px-3">No. Telepon</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Dapur SPPG</th>
                <th className="py-3 px-3 text-right">Porsi (%)</th>
                <th className="py-3 px-3 text-right">Nilai Investasi</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {investorRowsPeriode.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-xs text-slate-400">
                    Belum ada data mitra.{' '}
                    <button
                      type="button"
                      onClick={handleOpenCreate}
                      className="font-semibold text-[#15803D] hover:underline ml-1"
                    >
                      Tambah mitra baru
                    </button>
                  </td>
                </tr>
              ) : (
                investorRowsPeriode.map((inv) => (
                  <tr key={inv.ID} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600">{inv.NIK}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{inv.Nama}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600">{inv.NPWP}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600">
                      {inv.No_Telepon}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{inv.Email}</td>
                    <td className="py-3 px-3 font-semibold text-[#15803D]">{inv.Dapur_SPPG}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-amber-700">
                      {inv.Persentase_Bagian}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatRupiah(inv.Nilai_Investasi)}
                    </td>
                    <td className="py-3 px-3 font-semibold">
                      <span
                        className={
                          inv.Status === 'Aktif' ? 'text-emerald-600' : 'text-slate-500'
                        }
                      >
                        {inv.Status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingItem(inv)}
                          title={`Lihat detail ${inv.Nama}`}
                          aria-label={`Lihat detail ${inv.Nama}`}
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#15803D] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleEdit(inv)}
                            title={`Edit ${inv.Nama}`}
                            aria-label={`Edit ${inv.Nama}`}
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
                                title: 'Hapus Mitra',
                                message: `Hapus mitra ${inv.Nama}?`,
                                confirmLabel: 'Hapus',
                              });
                              if (ok) {
                                onDeleteInvestor(inv.ID);
                              }
                            }}
                            title={`Hapus ${inv.Nama}`}
                            aria-label={`Hapus ${inv.Nama}`}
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

      {/* Pendapatan Mitra & Yayasan dari Masing-Masing Dapur SPPG (Per Periode) */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Pendapatan Mitra &amp; Yayasan per Dapur SPPG
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap dapur membagi penghasilan bersih: 20% untuk Yayasan Cahaya Wirabangsa dan 80% untuk Mitra sesuai persentase investasinya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dapurRangeBreakdown.map((item) => (
            <div
              key={item.dapur.ID}
              className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3"
            >
              <div className="border-b border-slate-200/60 pb-2.5">
                <h4 className="font-display font-bold text-slate-900 text-xs">
                  {item.dapur.Nama_Dapur}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {item.dapur.Kepala_SPPG ? `Kepala: ${item.dapur.Kepala_SPPG}` : 'SPPG Operational'} ·{' '}
                  <span className="font-semibold text-[#15803D]">
                    {item.jumlahPenerima.toLocaleString('id-ID')} Penerima Manfaat
                  </span>{' '}
                  · <span className="font-medium text-[#15803D]">{item.periodeLabel}</span> · {item.hariTercatat} hari tercatat
                </p>
              </div>

              {/* 3-Step Waterfall Calculation */}
              <div className="grid grid-cols-3 gap-2 bg-white p-2.5 rounded-xl border border-slate-200/70 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 block">
                    Pendapatan Kotor
                  </span>
                  <span className="font-mono font-bold text-slate-800 tabular-nums">
                    {formatRupiah(item.kotor)}
                  </span>
                  <span className="block text-[10px] text-slate-500 font-mono tabular-nums">
                    {item.totalPorsi.toLocaleString('id-ID')} porsi × {formatRupiah(item.tarifSewa)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 block">
                    Biaya Maintenance
                  </span>
                  <span className="font-mono font-bold text-rose-600 tabular-nums">
                    - {formatRupiah(item.maintenance)}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-mono tabular-nums">
                    {item.maintenanceCount} catatan
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold text-[#15803D] block">
                    Penghasilan Bersih
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      item.selisihAktual < 0 ? 'text-rose-600' : 'text-[#15803D]'
                    }`}
                  >
                    {formatRupiah(item.selisihAktual)}
                  </span>
                </div>
              </div>

              {item.entry?.Catatan && (
                <p className="text-[11px] text-slate-500 italic px-1">{item.entry.Catatan}</p>
              )}

              {/* Bagi Hasil Yayasan Cahaya Wirabangsa 20% */}
              <div className="flex items-center justify-between text-xs bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/70">
                <div>
                  <p className="font-semibold text-amber-950">Yayasan Cahaya Wirabangsa</p>
                  <p className="text-[10px] text-amber-800 font-mono tabular-nums">
                    20% × {formatRupiah(item.bersihDistribusi)} (penghasilan bersih)
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="font-bold text-amber-900">
                    {formatRupiah(item.bagianYayasan20)}
                  </p>
                  <p className="text-[10px] text-amber-700">Bagi Hasil Yayasan (20%)</p>
                </div>
              </div>

              {item.mitraShares.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-1">
                  Belum ada mitra aktif di dapur ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {item.mitraShares.map((inv) => (
                    <div
                      key={inv.ID}
                      className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200/60"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{inv.Nama}</p>
                        <p className="text-[10px] text-slate-500 font-mono tabular-nums">
                          {inv.Persentase_Bagian}% × {formatRupiah(item.poolMitra80)}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="font-bold text-[#15803D]">
                          {formatRupiah(inv.Bagi_Hasil_Bersih_Periode)}
                        </p>
                        <p className="text-[10px] text-slate-500">Pendapatan Bersih Mitra</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-[11px] font-mono tabular-nums">
                <span className="text-slate-600">
                  Total Mitra ({item.totalPersenMitra}% porsi):{' '}
                  <strong className="text-slate-900">
                    {formatRupiah(item.totalBagianMitra)}
                  </strong>
                </span>
                <span className="text-slate-600">
                  Hak Yayasan:{' '}
                  <strong
                    className={
                      item.sisaUntukYayasan < 0 ? 'text-rose-600' : 'text-[#15803D]'
                    }
                  >
                    {formatRupiah(item.sisaUntukYayasan)}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Rekap Total Pendapatan per Mitra & Yayasan (Akumulasi Lintas Dapur) */}
        {(rekapPerMitra.length > 0 || rekapYayasan.length > 0) && (
          <div className="pt-3 border-t border-slate-200/70 space-y-4">
            {rekapPerMitra.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-display font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Rekap Total Pendapatan per Mitra — {activeRangeLabel}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rekapPerMitra.map((m) => (
                    <div
                      key={m.key}
                      className="bg-white rounded-xl p-3.5 border border-slate-200/80 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{m.nama}</p>
                          <p className="text-[10px] font-mono text-slate-400">NIK: {m.nik}</p>
                        </div>
                        <p className="font-mono text-sm font-bold text-[#15803D] tabular-nums">
                          {formatRupiah(m.totalPendapatan)}
                        </p>
                      </div>
                      <div className="space-y-1 border-t border-slate-100 pt-2">
                        {m.rincianDapur.map((r, idx) => (
                          <div
                            key={`${m.key}-${idx}`}
                            className="flex items-center justify-between text-[11px] text-slate-600"
                          >
                            <span className="truncate pr-2">
                              {r.dapur} ({r.persen}%)
                            </span>
                            <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                              {formatRupiah(r.nominal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rekapYayasan.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-display font-bold text-amber-950 text-xs uppercase tracking-wider">
                  Rekap Total Pendapatan Yayasan — {activeRangeLabel}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rekapYayasan.map((y) => (
                    <div
                      key={y.key}
                      className="bg-amber-50/70 rounded-xl p-3.5 border border-amber-200/80 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-amber-950">{y.nama}</p>
                          <p className="text-[10px] font-mono text-amber-800/80">
                            Bagi Hasil Yayasan (20% Lintas Dapur)
                          </p>
                        </div>
                        <p className="font-mono text-sm font-bold text-amber-900 tabular-nums">
                          {formatRupiah(y.totalPendapatan20)}
                        </p>
                      </div>
                      <div className="space-y-1 border-t border-amber-200/60 pt-2">
                        {y.rincianDapur.map((r, idx) => (
                          <div
                            key={`${y.key}-${idx}`}
                            className="flex items-center justify-between text-[11px] text-amber-900/90"
                          >
                            <span className="truncate pr-2">{r.dapur} (20%)</span>
                            <span className="font-mono font-semibold text-amber-950 tabular-nums shrink-0">
                              {formatRupiah(r.bagian20)}
                            </span>
                          </div>
                        ))}
                      </div>
                      {y.totalHakYayasan !== y.totalPendapatan20 && (
                        <div className="flex items-center justify-between border-t border-amber-200/60 pt-1.5 text-[11px] font-mono tabular-nums">
                          <span className="text-amber-800">Hak Yayasan (setelah alokasi mitra)</span>
                          <span
                            className={`font-bold ${
                              y.totalHakYayasan < 0 ? 'text-rose-600' : 'text-[#15803D]'
                            }`}
                          >
                            {formatRupiah(y.totalHakYayasan)}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <DataDetailModal
        isOpen={Boolean(viewingItem)}
        title={viewingItem?.Nama || 'Detail Mitra Dapur'}
        subtitle={viewingItem ? `${viewingItem.Dapur_SPPG} · ${activeRangeLabel}` : undefined}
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
                handleEdit(target);
              }
            : undefined
        }
        fields={
          viewingItem
            ? [
                { label: 'ID Mitra', value: viewingItem.ID, mono: true },
                { label: 'NIK', value: viewingItem.NIK, mono: true },
                { label: 'NPWP', value: viewingItem.NPWP, mono: true },
                { label: 'No. Telepon', value: viewingItem.No_Telepon, mono: true },
                { label: 'Email', value: viewingItem.Email },
                { label: 'Dapur SPPG', value: viewingItem.Dapur_SPPG, highlight: 'green' },
                {
                  label: 'Porsi Bagi Hasil',
                  value: `${viewingItem.Persentase_Bagian}% dari Pool Mitra (80%)`,
                  highlight: 'amber',
                  mono: true,
                },
                {
                  label: 'Nilai Investasi',
                  value: formatRupiah(viewingItem.Nilai_Investasi),
                  mono: true,
                },
                {
                  label: `Estimasi Bagi Hasil (${activeRangeLabel})`,
                  value: formatRupiah(viewingItem.Bagi_Hasil_Bersih_Periode),
                  fullWidth: true,
                  highlight: 'green',
                  mono: true,
                },
              ]
            : []
        }
      />

      {/* Pop-up Modal Form Tambah / Edit Investor */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingId ? 'Edit Data Mitra Dapur' : 'Formulir Tambah Mitra Dapur'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama *</label>
                <input
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama mitra"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIK *</label>
                <input
                  required
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NPWP *</label>
                <input
                  required
                  value={npwp}
                  onChange={(e) => setNpwp(e.target.value)}
                  placeholder="Nomor NPWP"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Telepon *
                </label>
                <input
                  required
                  value={telp}
                  onChange={(e) => setTelp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mitra@email.com"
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
                  Persentase Bagian (%) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  required
                  value={persen}
                  onChange={(e) => setPersen(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nilai Investasi (Rp) *
                </label>
                <input
                  type="number"
                  required
                  value={nilai}
                  onChange={(e) => setNilai(e.target.value)}
                  className={inputCls}
                />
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

              <div className="sm:col-span-2 text-xs">
                {projectedShare > 100 ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>
                      Total alokasi porsi di {dapur || dapurList[0]?.Nama_Dapur} menjadi{' '}
                      {projectedShare}% (melebihi 100%).
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-500 font-mono tabular-nums">
                    Alokasi porsi dapur ini: {allocatedForDapur}% terpakai
                  </span>
                )}
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Mitra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
