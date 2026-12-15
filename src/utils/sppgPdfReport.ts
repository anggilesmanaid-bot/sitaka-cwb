import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AnggaranDapur,
  DapurComputed,
  InvestorComputed,
  MaintenanceDapur,
  PenerimaManfaat,
  PeriodeSewaDapur,
  PorsiHarian,
  RelawanSdm,
  SekolahPosyandu,
} from '../types/cahayaGizi';
import { getSekolahPorsiCounts, TARIF_SEWA_PER_PORSI } from './calculations';

export interface SppgReportConfig {
  dapur: DapurComputed;
  rangeFrom: string;
  rangeTo: string;
  splitDate: string;
  judulDokumen: string;
  alamatYayasanBaris1: string;
  alamatYayasanBaris2: string;
  kontakYayasan: string;
  kendalaText: string;
  solusiText: string;
  catatanText: string;
  kotaTtd: string;
  tanggalTtd: string;
  namaKetua: string;
  jabatanKetua: string;
  sertakanStempelTtd: boolean;
}

export interface SubPeriodOps {
  sekolah: number;
  b3: number;
  lainnya: number;
  totalPm: number;
  porsiBesar: number;
  porsiKecil: number;
  totalPorsi: number;
  hariOperasional: number;
}

export interface SubPeriodFin {
  bahanMakanan: number;
  biayaRelawan: number;
  biayaOperasionalLain: number;
  totalOperasional: number;
  anggaranSewa: number;
  totalRealisasiAnggaran: number;
  pendapatanSewaKotor: number;
  pemeliharaanGedungOps: number;
  biayaMaintenanceLain: number;
  totalBiayaMaintenance: number;
  pendapatanBersihAktual: number;
  pendapatanBersihDistribusi: number;
  bagianYayasan20: number;
  poolMitra80: number;
}

export interface MitraShareRow {
  id: string;
  nama: string;
  persenPoolMitra: number;
  persenEfektifLabel: string;
  p1: number;
  p2: number;
  total: number;
}

export interface SppgReportData {
  config: SppgReportConfig;
  namaYayasan: string;
  namaDapurShort: string;
  periodeHeaderLabel: string;
  tanggalAkhirLabel: string;
  p1HeaderLabel: string;
  p2HeaderLabel: string;
  totalHeaderLabel: string;
  registeredCounts: {
    sekolah: number;
    b3: number;
    lainnya: number;
    total: number;
    porsiBesarPm: number;
    porsiKecilPm: number;
    relawanAktif: number;
    maintenanceCount: number;
  };
  tarifSewa: number;
  opsP1: SubPeriodOps;
  opsP2: SubPeriodOps;
  opsTotal: SubPeriodOps;
  finP1: SubPeriodFin;
  finP2: SubPeriodFin;
  finTotal: SubPeriodFin;
  mitraRows: MitraShareRow[];
  yayasanRow: {
    nama: string;
    labelPersen: string;
    p1: number;
    p2: number;
    total: number;
  };
  sisaYayasanRow: {
    label: string;
    p1: number;
    p2: number;
    total: number;
  } | null;
  totalPembagian: {
    p1: number;
    p2: number;
    total: number;
  };
  maintenanceItems: MaintenanceDapur[];
  porsiNotes: string[];
}

export function formatRupiahPdf(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  const abs = Math.abs(rounded);
  const prefix = rounded < 0 ? '-Rp' : 'Rp';
  return `${prefix}${abs.toLocaleString('id-ID')},00`;
}

export function formatTanggalIndonesia(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatRentangPeriodeIndonesia(fromIso: string, toIso: string): string {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return `${fromIso} – ${toIso}`;
  if (fromIso === toIso) return formatTanggalIndonesia(toIso);

  const dFrom = new Date(fy, fm - 1, fd);
  const dTo = new Date(ty, tm - 1, td);
  if (fy === ty && fm === tm) {
    const monthYear = dTo.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    return `${fd} – ${td} ${monthYear}`;
  }
  if (fy === ty) {
    const fromPart = dFrom.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
    const toPart = dTo.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return `${fromPart} – ${toPart}`;
  }
  return `${formatTanggalIndonesia(fromIso)} – ${formatTanggalIndonesia(toIso)}`;
}

export function computeDefaultSplitDate(fromIso: string, toIso: string): string {
  const d1 = new Date(`${fromIso}T00:00:00`);
  const d2 = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime()) || d2 <= d1) {
    return fromIso;
  }
  const diffDays = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  const half = Math.floor(diffDays / 2);
  const mid = new Date(d1.getTime() + half * 1000 * 60 * 60 * 24);
  const y = mid.getFullYear();
  const m = String(mid.getMonth() + 1).padStart(2, '0');
  const day = String(mid.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function allocateByRatios(total: number, weights: number[]): number[] {
  const safeTotal = Math.round(total);
  const sumW = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (safeTotal <= 0 || sumW <= 0) {
    return weights.map((_, idx) => (idx === 0 ? Math.max(0, safeTotal) : 0));
  }
  const exacts = weights.map((w) => (safeTotal * Math.max(0, w)) / sumW);
  const floors = exacts.map((v) => Math.floor(v));
  let remainder = safeTotal - floors.reduce((s, v) => s + v, 0);
  const order = exacts
    .map((v, idx) => ({ idx, frac: v - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < order.length && remainder > 0; i++) {
    floors[order[i].idx] += 1;
    remainder -= 1;
  }
  return floors;
}

function nextIsoDay(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function countOverlapDays(aFrom: string, aTo: string, bFrom: string, bTo: string): number {
  const start = aFrom > bFrom ? aFrom : bFrom;
  const end = aTo < bTo ? aTo : bTo;
  if (end < start) return 0;
  const d1 = new Date(`${start}T00:00:00`);
  const d2 = new Date(`${end}T00:00:00`);
  return Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export function buildDefaultNarrative(
  dapur: DapurComputed,
  maintenanceItems: MaintenanceDapur[]
): { kendala: string; solusi: string; catatan: string } {
  if (maintenanceItems.length > 0) {
    const topik = maintenanceItems
      .slice(0, 3)
      .map((m) => `${m.Uraian} (${m.Kategori})`)
      .join('; ');
    return {
      kendala: `Terdapat kebutuhan pemeliharaan dan pengadaan sarana operasional SPPG selama periode berjalan, antara lain: ${topik}. Proses tersebut memerlukan penyesuaian jadwal teknis dan anggaran agar operasional dapur tetap berjalan sesuai standar.`,
      solusi: `Melakukan perencanaan, penjadwalan teknisi, dan pemeliharaan peralatan dapur secara bertahap sesuai prioritas kebutuhan. Selain itu, dilakukan evaluasi spesifikasi serta biaya guna menjaga efisiensi anggaran dan kelancaran distribusi harian.`,
      catatan: `Seluruh kegiatan pada periode pelaporan di ${dapur.Nama_Dapur} telah terlaksana sesuai rencana yang ditetapkan. Kegiatan pemeliharaan dan dukungan operasional telah dilaksanakan dengan mempertimbangkan kebutuhan, kualitas, dan efisiensi anggaran. Secara umum, kegiatan operasional berjalan dengan baik dan target penyaluran porsi kepada penerima manfaat dapat tercapai.`,
    };
  }

  return {
    kendala:
      'Terdapat kebutuhan pengadaan dan pemeliharaan beberapa peralatan dapur untuk menunjang operasional SPPG. Proses pengadaan memerlukan penyesuaian anggaran dan waktu untuk memastikan peralatan yang dibeli sesuai dengan kebutuhan serta standar operasional yang berlaku.',
    solusi:
      'Melakukan perencanaan dan pengadaan peralatan dapur secara bertahap sesuai prioritas kebutuhan. Selain itu, dilakukan evaluasi spesifikasi dan harga dari beberapa penyedia guna memperoleh peralatan yang berkualitas, efisien, dan sesuai dengan anggaran yang tersedia.',
    catatan: `Seluruh kegiatan pada periode pelaporan di ${dapur.Nama_Dapur} telah terlaksana sesuai dengan rencana yang ditetapkan. Proses operasional telah dilaksanakan dengan mempertimbangkan kebutuhan, kualitas gizi, dan efisiensi anggaran yang tersedia. Secara umum, kegiatan operasional berjalan dengan baik dan target yang direncanakan dapat tercapai.`,
  };
}

export function buildSppgReportData(params: {
  config: SppgReportConfig;
  penerimaList: PenerimaManfaat[];
  sekolahList?: SekolahPosyandu[];
  relawanList: RelawanSdm[];
  anggaranList: AnggaranDapur[];
  investorList: InvestorComputed[];
  porsiHarianList: PorsiHarian[];
  maintenanceList: MaintenanceDapur[];
  periodeSewaList: PeriodeSewaDapur[];
}): SppgReportData {
  const {
    config,
    penerimaList,
    sekolahList = [],
    relawanList,
    anggaranList,
    investorList,
    porsiHarianList,
    maintenanceList,
    periodeSewaList,
  } = params;
  const { dapur, rangeFrom, rangeTo } = config;
  const safeSplit =
    config.splitDate >= rangeFrom && config.splitDate <= rangeTo
      ? config.splitDate
      : computeDefaultSplitDate(rangeFrom, rangeTo);
  const p2From = safeSplit < rangeTo ? nextIsoDay(safeSplit) : '';

  const namaYayasan = dapur.Nama_Yayasan?.trim() || 'Yayasan Cahaya Wirabangsa';
  const namaDapurShort = dapur.Nama_Dapur.replace(/^Dapur\s+SPPG\s+/i, '').trim() || dapur.Nama_Dapur;
  const tarifSewa = Number(dapur.Tarif_Sewa_Per_Penerima) || TARIF_SEWA_PER_PORSI;

  // 1. Registered Beneficiaries breakdown for this kitchen
  const activeSchools = sekolahList.filter(
    (s) => s.Dapur_SPPG === dapur.Nama_Dapur && s.Status !== 'Non-Aktif'
  );
  const activePm = penerimaList.filter(
    (p) => p.Dapur_SPPG === dapur.Nama_Dapur && p.Status !== 'Non-Aktif'
  );
  const hasManualSchoolCounts = activeSchools.some(
    (s) => s.Penerima_Porsi_Kecil !== undefined || s.Penerima_Porsi_Besar !== undefined
  );

  let countSekolah = 0;
  let countB3 = 0;
  let countLainnya = 0;
  let countPorsiKecil = 0;
  let countPorsiBesar = 0;

  if (hasManualSchoolCounts) {
    const counts = getSekolahPorsiCounts(sekolahList, penerimaList, dapur.Nama_Dapur);
    countPorsiKecil = counts.porsiKecil;
    countPorsiBesar = counts.porsiBesar;
    for (const s of activeSchools) {
      const hasManual =
        s.Penerima_Porsi_Kecil !== undefined || s.Penerima_Porsi_Besar !== undefined;
      const subtotal = hasManual
        ? (Math.max(0, Number(s.Penerima_Porsi_Kecil) || 0) +
          Math.max(0, Number(s.Penerima_Porsi_Besar) || 0))
        : activePm.filter(
            (p) => p.Sekolah_Posyandu.trim().toLowerCase() === s.Nama_Lembaga.trim().toLowerCase()
          ).length;
      if (s.Jenis_Lembaga === 'Posyandu') {
        countB3 += subtotal;
      } else {
        countSekolah += subtotal;
      }
    }
  } else {
    for (const pm of activePm) {
      const kat = pm.Kategori || '';
      if (/hamil|menyusui|balita|b-?3|posyandu/i.test(kat)) {
        countB3 += 1;
      } else if (/sd|smp|sma|smk|paud|tk|sekolah|peserta didik|siswa|madrasah/i.test(kat)) {
        countSekolah += 1;
      } else {
        countLainnya += 1;
      }

      if (/tk|paud|balita/i.test(kat)) {
        countPorsiKecil += 1;
      } else {
        countPorsiBesar += 1;
      }
    }
  }

  // 2. Daily Portion & Sewa entries split into Sub-Period 1 & Sub-Period 2
  const porsiInRange = porsiHarianList.filter(
    (p) => p.Dapur_SPPG === dapur.Nama_Dapur && p.Tanggal >= rangeFrom && p.Tanggal <= rangeTo
  );
  const porsiEntriesP1 = porsiInRange.filter((p) => p.Tanggal <= safeSplit);
  const porsiEntriesP2 = p2From ? porsiInRange.filter((p) => p.Tanggal >= p2From) : [];

  const totalPorsiP1 = porsiEntriesP1.reduce((s, p) => s + (Number(p.Porsi_Tersalurkan) || 0), 0);
  const totalPorsiP2 = porsiEntriesP2.reduce((s, p) => s + (Number(p.Porsi_Tersalurkan) || 0), 0);

  const totalRegistered = countSekolah + countB3 + countLainnya;
  const pmWeights =
    totalRegistered > 0 ? [countSekolah, countB3, countLainnya] : [1, 0, 0];
  const [pmSekP1, pmB3P1, pmLainP1] = allocateByRatios(totalPorsiP1, pmWeights);
  const [pmSekP2, pmB3P2, pmLainP2] = allocateByRatios(totalPorsiP2, pmWeights);

  const porsiSizeWeights =
    countPorsiBesar + countPorsiKecil > 0 ? [countPorsiBesar, countPorsiKecil] : [1, 0];
  const [pBesarP1, pKecilP1] = allocateByRatios(totalPorsiP1, porsiSizeWeights);
  const [pBesarP2, pKecilP2] = allocateByRatios(totalPorsiP2, porsiSizeWeights);

  const opsP1: SubPeriodOps = {
    sekolah: pmSekP1,
    b3: pmB3P1,
    lainnya: pmLainP1,
    totalPm: totalPorsiP1,
    porsiBesar: pBesarP1,
    porsiKecil: pKecilP1,
    totalPorsi: totalPorsiP1,
    hariOperasional: porsiEntriesP1.length,
  };
  const opsP2: SubPeriodOps = {
    sekolah: pmSekP2,
    b3: pmB3P2,
    lainnya: pmLainP2,
    totalPm: totalPorsiP2,
    porsiBesar: pBesarP2,
    porsiKecil: pKecilP2,
    totalPorsi: totalPorsiP2,
    hariOperasional: porsiEntriesP2.length,
  };
  const opsTotal: SubPeriodOps = {
    sekolah: opsP1.sekolah + opsP2.sekolah,
    b3: opsP1.b3 + opsP2.b3,
    lainnya: opsP1.lainnya + opsP2.lainnya,
    totalPm: opsP1.totalPm + opsP2.totalPm,
    porsiBesar: opsP1.porsiBesar + opsP2.porsiBesar,
    porsiKecil: opsP1.porsiKecil + opsP2.porsiKecil,
    totalPorsi: opsP1.totalPorsi + opsP2.totalPorsi,
    hariOperasional: opsP1.hariOperasional + opsP2.hariOperasional,
  };

  // 3. Anggaran Bahan Makanan & Operasional matched by YYYY-MM within [rangeFrom..rangeTo]
  const fromMonth = rangeFrom.slice(0, 7);
  const toMonth = rangeTo.slice(0, 7);
  const anggaranInRange = anggaranList.filter(
    (a) =>
      a.Dapur_SPPG === dapur.Nama_Dapur && a.Periode >= fromMonth && a.Periode <= toMonth
  );

  const splitMonthlyAmount = (periodeYm: string, amount: number): [number, number] => {
    const p1InMonth = porsiEntriesP1
      .filter((p) => p.Tanggal.startsWith(periodeYm))
      .reduce((s, p) => s + (Number(p.Porsi_Tersalurkan) || 0), 0);
    const p2InMonth = porsiEntriesP2
      .filter((p) => p.Tanggal.startsWith(periodeYm))
      .reduce((s, p) => s + (Number(p.Porsi_Tersalurkan) || 0), 0);

    if (p1InMonth + p2InMonth > 0) {
      const [a, b] = allocateByRatios(amount, [p1InMonth, p2InMonth]);
      return [a, b];
    }

    const [y, m] = periodeYm.split('-').map(Number);
    if (!y || !m) return [amount, 0];
    const lastDay = new Date(y, m, 0).getDate();
    const mFrom = `${periodeYm}-01`;
    const mTo = `${periodeYm}-${String(lastDay).padStart(2, '0')}`;
    const dP1 = countOverlapDays(rangeFrom, safeSplit, mFrom, mTo);
    const dP2 = p2From ? countOverlapDays(p2From, rangeTo, mFrom, mTo) : 0;
    const [a, b] = allocateByRatios(amount, [dP1, dP2]);
    return [a, b];
  };

  let bahanP1 = 0;
  let bahanP2 = 0;
  let opsP1Val = 0;
  let opsP2Val = 0;

  for (const row of anggaranInRange) {
    const realisasi = Number(row.Realisasi) || 0;
    if (realisasi <= 0) continue;
    const [s1, s2] = splitMonthlyAmount(row.Periode, realisasi);
    if (row.Kategori_Anggaran === 'Bahan Baku') {
      bahanP1 += s1;
      bahanP2 += s2;
    } else if (row.Kategori_Anggaran === 'Operasional') {
      opsP1Val += s1;
      opsP2Val += s2;
    }
  }

  // Split Operational into Biaya Relawan (from SDM active operational payroll) + Biaya Operasional lainnya
  const activeRelawan = relawanList.filter(
    (r) =>
      r.Dapur_SPPG === dapur.Nama_Dapur &&
      r.Status_Aktif !== 'Non-Aktif' &&
      (r.Masuk_Biaya_Operasional === 'Ya' || r.Peran_Struktur === 'Relawan')
  );
  const gajiRelawanTotal = activeRelawan.reduce((s, r) => s + (Number(r.Gaji) || 0), 0);
  const totalOpsAnggaran = opsP1Val + opsP2Val;
  const totalBiayaRelawanReal =
    totalOpsAnggaran > 0 ? Math.min(totalOpsAnggaran, gajiRelawanTotal) : 0;
  const totalBiayaOpsLainReal = Math.max(0, totalOpsAnggaran - totalBiayaRelawanReal);

  const [relawanP1, relawanP2] = allocateByRatios(totalBiayaRelawanReal, [opsP1Val, opsP2Val]);
  const opsLainP1 = Math.max(0, opsP1Val - relawanP1);
  const opsLainP2 = Math.max(0, opsP2Val - relawanP2);

  // 4. Sewa Kotor & Maintenance (synced with Kelola Dapur & Mitra)
  const sewaP1 = porsiEntriesP1.reduce(
    (s, p) => s + (Number(p.Porsi_Tersalurkan) || 0) * tarifSewa,
    0
  );
  const sewaP2 = porsiEntriesP2.reduce(
    (s, p) => s + (Number(p.Porsi_Tersalurkan) || 0) * tarifSewa,
    0
  );

  const maintenanceItems = maintenanceList.filter(
    (m) => m.Dapur_SPPG === dapur.Nama_Dapur && m.Tanggal >= rangeFrom && m.Tanggal <= rangeTo
  );
  const maintP1Items = maintenanceItems.filter((m) => m.Tanggal <= safeSplit);
  const maintP2Items = p2From ? maintenanceItems.filter((m) => m.Tanggal >= p2From) : [];

  const sumMaintByType = (items: MaintenanceDapur[]) => {
    let gedungOps = 0;
    let lainnya = 0;
    for (const m of items) {
      const b = Number(m.Biaya) || 0;
      if (m.Kategori === 'Lainnya') {
        lainnya += b;
      } else {
        gedungOps += b;
      }
    }
    return { gedungOps, lainnya, total: gedungOps + lainnya };
  };

  const mP1 = sumMaintByType(maintP1Items);
  const mP2 = sumMaintByType(maintP2Items);

  const buildFinSub = (
    bahan: number,
    biayaRel: number,
    biayaOpsLain: number,
    sewa: number,
    mGedungOps: number,
    mLain: number
  ): SubPeriodFin => {
    const totalOps = biayaRel + biayaOpsLain;
    const totalRealisasi = bahan + totalOps + sewa;
    const totalMaint = mGedungOps + mLain;
    const aktual = sewa - totalMaint;
    const distribusi = Math.max(0, aktual);
    const yayasan20 = Math.round(distribusi * 0.2);
    const pool80 = distribusi - yayasan20;

    return {
      bahanMakanan: bahan,
      biayaRelawan: biayaRel,
      biayaOperasionalLain: biayaOpsLain,
      totalOperasional: totalOps,
      anggaranSewa: sewa,
      totalRealisasiAnggaran: totalRealisasi,
      pendapatanSewaKotor: sewa,
      pemeliharaanGedungOps: mGedungOps,
      biayaMaintenanceLain: mLain,
      totalBiayaMaintenance: totalMaint,
      pendapatanBersihAktual: aktual,
      pendapatanBersihDistribusi: distribusi,
      bagianYayasan20: yayasan20,
      poolMitra80: pool80,
    };
  };

  const finP1 = buildFinSub(
    bahanP1,
    relawanP1,
    opsLainP1,
    sewaP1,
    mP1.gedungOps,
    mP1.lainnya
  );
  const finP2 = buildFinSub(
    bahanP2,
    relawanP2,
    opsLainP2,
    sewaP2,
    mP2.gedungOps,
    mP2.lainnya
  );
  const finTotal = buildFinSub(
    bahanP1 + bahanP2,
    relawanP1 + relawanP2,
    opsLainP1 + opsLainP2,
    sewaP1 + sewaP2,
    mP1.gedungOps + mP2.gedungOps,
    mP1.lainnya + mP2.lainnya
  );

  // 5. Pembagian Pendapatan (20% Yayasan, 80% Mitra sesuai persentase masing-masing)
  const activeMitra = investorList.filter(
    (i) => i.Dapur_SPPG === dapur.Nama_Dapur && i.Status === 'Aktif'
  );
  const mitraRows: MitraShareRow[] = activeMitra.map((inv) => {
    const pct = Number(inv.Persentase_Bagian) || 0;
    const totalNom = Math.round((finTotal.poolMitra80 * pct) / 100);
    const p1Nom = Math.round((finP1.poolMitra80 * pct) / 100);
    const p2Nom = totalNom - p1Nom;
    const effectivePct = Number((pct * 0.8).toFixed(1));
    return {
      id: inv.ID,
      nama: inv.Nama,
      persenPoolMitra: pct,
      persenEfektifLabel: `${effectivePct}%`,
      p1: p1Nom,
      p2: p2Nom,
      total: totalNom,
    };
  });

  const sumMitraP1 = mitraRows.reduce((s, r) => s + r.p1, 0);
  const sumMitraP2 = mitraRows.reduce((s, r) => s + r.p2, 0);
  const sumMitraTotal = mitraRows.reduce((s, r) => s + r.total, 0);

  const yayasanRow = {
    nama: namaYayasan.toUpperCase(),
    labelPersen: '20%',
    p1: finP1.bagianYayasan20,
    p2: finP2.bagianYayasan20,
    total: finTotal.bagianYayasan20,
  };

  const sisaP1 = finP1.pendapatanBersihDistribusi - sumMitraP1 - yayasanRow.p1;
  const sisaP2 = finP2.pendapatanBersihDistribusi - sumMitraP2 - yayasanRow.p2;
  const sisaTotal = finTotal.pendapatanBersihDistribusi - sumMitraTotal - yayasanRow.total;

  const sisaYayasanRow =
    Math.abs(sisaTotal) > 0 || Math.abs(sisaP1) > 0 || Math.abs(sisaP2) > 0
      ? {
          label: 'SISA HAK YAYASAN (BELUM DIALOKASIKAN)',
          p1: sisaP1,
          p2: sisaP2,
          total: sisaTotal,
        }
      : null;

  const totalPembagian = {
    p1: sumMitraP1 + yayasanRow.p1 + (sisaYayasanRow?.p1 || 0),
    p2: sumMitraP2 + yayasanRow.p2 + (sisaYayasanRow?.p2 || 0),
    total: sumMitraTotal + yayasanRow.total + (sisaYayasanRow?.total || 0),
  };

  const p1HeaderLabel = `PERIODE ${formatRentangPeriodeIndonesia(rangeFrom, safeSplit).toUpperCase()}`;
  const p2HeaderLabel = p2From
    ? `PERIODE ${formatRentangPeriodeIndonesia(p2From, rangeTo).toUpperCase()}`
    : 'LANJUTAN PERIODE';
  const periodeHeaderLabel = formatRentangPeriodeIndonesia(rangeFrom, rangeTo);
  const tanggalAkhirLabel = formatTanggalIndonesia(rangeTo);

  const monthTitle = new Date(`${rangeTo}T00:00:00`).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
  const totalHeaderLabel =
    rangeFrom.slice(0, 7) === rangeTo.slice(0, 7)
      ? `Jumlah Periode Bulan ${monthTitle}`
      : `Jumlah Total Periode`;

  const porsiNotes = Array.from(
    new Set(
      [
        ...porsiInRange.map((p) => p.Catatan?.trim()).filter(Boolean),
        ...periodeSewaList
          .filter(
            (ps) =>
              ps.Dapur_SPPG === dapur.Nama_Dapur &&
              ps.Periode >= fromMonth &&
              ps.Periode <= toMonth
          )
          .map((ps) => ps.Catatan?.trim())
          .filter(Boolean),
      ] as string[]
    )
  );

  return {
    config: { ...config, splitDate: safeSplit },
    namaYayasan,
    namaDapurShort,
    periodeHeaderLabel,
    tanggalAkhirLabel,
    p1HeaderLabel,
    p2HeaderLabel,
    totalHeaderLabel,
    registeredCounts: {
      sekolah: countSekolah,
      b3: countB3,
      lainnya: countLainnya,
      total: activePm.length,
      porsiBesarPm: countPorsiBesar,
      porsiKecilPm: countPorsiKecil,
      relawanAktif: activeRelawan.length,
      maintenanceCount: maintenanceItems.length,
    },
    tarifSewa,
    opsP1,
    opsP2,
    opsTotal,
    finP1,
    finP2,
    finTotal,
    mitraRows,
    yayasanRow,
    sisaYayasanRow,
    totalPembagian,
    maintenanceItems,
    porsiNotes,
  };
}

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 400;
        canvas.height = img.naturalHeight || img.height || 400;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function renderStampAndSignatureDataUrl(namaYayasan: string): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 460;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle green burst emblem (inspired by Cahaya Wirabangsa stamp)
    ctx.save();
    ctx.translate(92, 82);
    ctx.strokeStyle = 'rgba(21, 128, 61, 0.55)';
    ctx.fillStyle = 'rgba(21, 128, 61, 0.55)';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(4, -36);
      ctx.lineTo(0, -46);
      ctx.lineTo(-4, -36);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -28, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(21, 128, 61, 0.72)';
    ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    const shortLine = namaYayasan.toLowerCase().includes('wirabangsa')
      ? 'Cahaya\nWirabangsa'
      : namaYayasan.slice(0, 22);
    const lines = shortLine.split('\n');
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 130, 118 + idx * 22);
    });
    ctx.restore();

    // Signature stroke over stamp
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(155, 110);
    ctx.bezierCurveTo(210, 40, 265, 32, 240, 78);
    ctx.bezierCurveTo(212, 122, 132, 165, 136, 152);
    ctx.bezierCurveTo(148, 125, 295, 62, 368, 72);
    ctx.bezierCurveTo(400, 76, 406, 92, 385, 102);
    ctx.stroke();
    ctx.restore();

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export async function generateSppgTemplatePdf(
  report: SppgReportData,
  mode: 'download' | 'blobUrl' | 'dataUrl' = 'download'
): Promise<{ filename: string; url?: string; blob?: Blob }> {
  const { config } = report;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 24;
  const contentW = pageW - marginX * 2;

  const logoDataUrl = await loadImageAsDataUrl(
    '/assets/aistudio/WhatsApp_Image_2026-06-23_at_10.38.33_0e4a54d2.jpeg'
  );

  // ==================== PAGE 1: COVER ====================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('SATUAN PELAYANAN PEMENUHAN GIZI (SPPG)', pageW / 2, 34, { align: 'center' });

  const dapurTitleLines = doc.splitTextToSize(
    config.dapur.Nama_Dapur.toUpperCase(),
    contentW
  );
  doc.text(dapurTitleLines, pageW / 2, 41, { align: 'center' });

  const afterTitleY = 41 + dapurTitleLines.length * 6.5 + 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(config.judulDokumen.toUpperCase(), pageW / 2, afterTitleY, { align: 'center' });
  doc.text(`Periode ${report.periodeHeaderLabel}`, pageW / 2, afterTitleY + 6.5, {
    align: 'center',
  });

  if (logoDataUrl) {
    const logoSize = 86;
    doc.addImage(
      logoDataUrl,
      'JPEG',
      (pageW - logoSize) / 2,
      pageH / 2 - logoSize / 2 + 4,
      logoSize,
      logoSize
    );
  } else {
    doc.setDrawColor(21, 128, 61);
    doc.setLineWidth(2);
    doc.circle(pageW / 2, pageH / 2, 40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(21, 128, 61);
    doc.text(report.namaYayasan.toUpperCase(), pageW / 2, pageH / 2, { align: 'center' });
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(report.namaYayasan.toUpperCase(), pageW / 2, pageH - 46, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(config.alamatYayasanBaris1, pageW / 2, pageH - 40, { align: 'center' });
  doc.text(config.alamatYayasanBaris2, pageW / 2, pageH - 34.5, { align: 'center' });
  doc.text(config.kontakYayasan, pageW / 2, pageH - 25.5, { align: 'center' });

  // ==================== PAGE 2: RINGKASAN EKSEKUTIF ====================
  doc.addPage('a4', 'portrait');
  let y = 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('RINGKASAN EKSEKUTIF', marginX + 14, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const introText = `Laporan Bulanan Satuan Pelayanan Pemenuhan Gizi (SPPG) ${report.namaDapurShort} ${report.namaYayasan} ini telah disusun dan disajikan sesuai dengan Kegiatan Operasional SPPG berdasarkan kaidah-kaidah pengelolaan SPPG yang sehat. Laporan Bulanan ini meliputi:`;
  const introLines = doc.splitTextToSize(introText, contentW - 14);
  doc.text(introLines, marginX + 14, y);
  y += introLines.length * 5.2 + 6;

  const execItems = [
    {
      num: '1.',
      title: 'KINERJA OPERASIONAL',
      body: `Kinerja Operasional menggambarkan kegiatan operasional SPPG yang berakhir sampai dengan ${report.tanggalAkhirLabel}.`,
    },
    {
      num: '2.',
      title: 'KINERJA KEUANGAN',
      body: `Kinerja Keuangan menggambarkan posisi keuangan yang diperoleh dari Nilai Insentif atau Pendapatan Sewa pada Periode sampai dengan ${report.tanggalAkhirLabel}.`,
    },
    {
      num: '3.',
      title: 'LAPORAN MAINTENANCE',
      body: `Laporan Maintenance menyajikan rincian kegiatan pemeliharaan gedung, peralatan masak, pendingin, instalasi, serta biaya perawatan SPPG untuk periode sampai dengan ${report.tanggalAkhirLabel}.`,
    },
    {
      num: '4.',
      title: 'KENDALA DAN SOLUSI',
      body: `Kendala dan Solusi menyajikan berbagai Kendala yang terjadi beserta solusi untuk kendala untuk periode sampai dengan ${report.tanggalAkhirLabel}.`,
    },
    {
      num: '5.',
      title: 'CATATAN ATAS LAPORAN BULANAN',
      body: `Catatan atas Laporan Bulanan menyajikan informasi tentang penjelasan atau daftar terinci atau analisis atas nilai suatu pos yang disajikan dalam Kinerja Operasional, Kinerja Keuangan, Laporan Maintenance, dan Kendala dan Solusi yang berakhir sampai dengan tanggal ${report.tanggalAkhirLabel}.`,
    },
  ];

  for (const sec of execItems) {
    doc.setFont('helvetica', 'bold');
    doc.text(sec.num, marginX + 14, y);
    doc.text(sec.title, marginX + 21, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    const bodyLines = doc.splitTextToSize(sec.body, contentW - 21);
    doc.text(bodyLines, marginX + 21, y);
    y += bodyLines.length * 5.2 + 5;
  }

  // ==================== PAGE 3: I. KINERJA OPERASIONAL ====================
  doc.addPage('a4', 'portrait');
  y = 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('I.', marginX, y);
  doc.text('KINERJA OPERASIONAL', marginX + 12, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const opsSub = `Satuan Pelayanan Pemenuhan Gizi (SPPG) ${config.dapur.Nama_Dapur}, Kinerja operasional untuk periode yang berakhir ${report.tanggalAkhirLabel}`;
  const opsSubLines = doc.splitTextToSize(opsSub, contentW - 12);
  doc.text(opsSubLines, marginX + 12, y);
  y += opsSubLines.length * 5.2 + 5;

  const fmtInt = (n: number) => Math.round(n).toLocaleString('id-ID');

  autoTable(doc, {
    startY: y,
    margin: { top: 22, left: 20, right: 20, bottom: 20 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
      cellPadding: 2.2,
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineColor: [30, 41, 59],
      lineWidth: 0.35,
    },
    head: [
      [
        'URAIAN',
        'CATATAN',
        report.p1HeaderLabel,
        report.p2HeaderLabel,
        report.totalHeaderLabel,
      ],
    ],
    columnStyles: {
      0: { cellWidth: 56 },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 29, halign: 'center' },
      3: { cellWidth: 29, halign: 'center' },
      4: { cellWidth: 30, halign: 'center' },
    },
    body: [
      [{ content: 'PENERIMA MANFAAT', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        '   Sekolah',
        report.registeredCounts.sekolah > 0 ? `${report.registeredCounts.sekolah} org` : '',
        fmtInt(report.opsP1.sekolah),
        fmtInt(report.opsP2.sekolah),
        fmtInt(report.opsTotal.sekolah),
      ],
      [
        '   B-3',
        report.registeredCounts.b3 > 0 ? `${report.registeredCounts.b3} org` : '',
        fmtInt(report.opsP1.b3),
        fmtInt(report.opsP2.b3),
        fmtInt(report.opsTotal.b3),
      ],
      [
        '   Lainnya',
        report.registeredCounts.lainnya > 0 ? `${report.registeredCounts.lainnya} org` : '',
        fmtInt(report.opsP1.lainnya),
        fmtInt(report.opsP2.lainnya),
        fmtInt(report.opsTotal.lainnya),
      ],
      [
        { content: '   Jumlah Penerima Manfaat', styles: { fontStyle: 'bold' } },
        {
          content:
            report.registeredCounts.total > 0
              ? `${report.registeredCounts.total} aktif`
              : '',
          styles: { fontStyle: 'bold' },
        },
        { content: fmtInt(report.opsP1.totalPm), styles: { fontStyle: 'bold' } },
        { content: fmtInt(report.opsP2.totalPm), styles: { fontStyle: 'bold' } },
        { content: fmtInt(report.opsTotal.totalPm), styles: { fontStyle: 'bold' } },
      ],
      [{ content: 'PORSI', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        '   Porsi Besar',
        '',
        fmtInt(report.opsP1.porsiBesar),
        fmtInt(report.opsP2.porsiBesar),
        fmtInt(report.opsTotal.porsiBesar),
      ],
      [
        '   Porsi Kecil',
        '',
        fmtInt(report.opsP1.porsiKecil),
        fmtInt(report.opsP2.porsiKecil),
        fmtInt(report.opsTotal.porsiKecil),
      ],
      [
        { content: '   Jumlah Porsi', styles: { fontStyle: 'bold' } },
        {
          content: `${report.opsTotal.hariOperasional} hari`,
          styles: { fontStyle: 'bold' },
        },
        { content: fmtInt(report.opsP1.totalPorsi), styles: { fontStyle: 'bold' } },
        { content: fmtInt(report.opsP2.totalPorsi), styles: { fontStyle: 'bold' } },
        { content: fmtInt(report.opsTotal.totalPorsi), styles: { fontStyle: 'bold' } },
      ],
    ],
  });

  // ==================== PAGE 4: II. KINERJA KEUANGAN (LANDSCAPE) ====================
  doc.addPage('a4', 'landscape');
  const landMarginX = 24;
  let yLand = 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('II.', landMarginX, yLand);
  doc.text('KINERJA KEUANGAN', landMarginX + 12, yLand);
  yLand += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    `Satuan Pelayanan Pemenuhan Gizi (SPPG) ${config.dapur.Nama_Dapur} periode ${report.periodeHeaderLabel}`,
    landMarginX + 12,
    yLand
  );
  yLand += 4.5;

  const sewaRateLabel = `SEWA (Rp. ${report.tarifSewa.toLocaleString('id-ID')},- x PM x Jumlah Hari)`;
  const finBody: (string | { content: string; colSpan?: number; styles?: Record<string, unknown> })[][] =
    [
      [{ content: 'REALISASI ANGGARAN BAHAN MAKANAN', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        '   Bahan Makanan',
        '',
        formatRupiahPdf(report.finP1.bahanMakanan),
        formatRupiahPdf(report.finP2.bahanMakanan),
        formatRupiahPdf(report.finTotal.bahanMakanan),
      ],
      [
        {
          content: '   Jumlah Realisasi Anggaran Bahan Makanan',
          styles: { fontStyle: 'bold' },
        },
        '',
        { content: formatRupiahPdf(report.finP1.bahanMakanan), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.finP2.bahanMakanan), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.finTotal.bahanMakanan), styles: { fontStyle: 'bold' } },
      ],
      [{ content: 'REALISASI ANGGARAN OPERASIONAL', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        '   Biaya Relawan',
        report.registeredCounts.relawanAktif > 0
          ? `${report.registeredCounts.relawanAktif} SDM`
          : '',
        formatRupiahPdf(report.finP1.biayaRelawan),
        formatRupiahPdf(report.finP2.biayaRelawan),
        formatRupiahPdf(report.finTotal.biayaRelawan),
      ],
      [
        '   Biaya Operasional lainnya',
        '',
        formatRupiahPdf(report.finP1.biayaOperasionalLain),
        formatRupiahPdf(report.finP2.biayaOperasionalLain),
        formatRupiahPdf(report.finTotal.biayaOperasionalLain),
      ],
      [
        { content: '   Jumlah Biaya', styles: { fontStyle: 'bold' } },
        '',
        { content: formatRupiahPdf(report.finP1.totalOperasional), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.finP2.totalOperasional), styles: { fontStyle: 'bold' } },
        {
          content: formatRupiahPdf(report.finTotal.totalOperasional),
          styles: { fontStyle: 'bold' },
        },
      ],
      [{ content: 'REALISASI ANGGARAN SEWA / INSENTIF', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        `   ${sewaRateLabel}`,
        '',
        formatRupiahPdf(report.finP1.anggaranSewa),
        formatRupiahPdf(report.finP2.anggaranSewa),
        formatRupiahPdf(report.finTotal.anggaranSewa),
      ],
      [
        {
          content: '   Jumlah Realisasi Anggaran Sewa/Insentif',
          styles: { fontStyle: 'bold' },
        },
        '',
        { content: formatRupiahPdf(report.finP1.anggaranSewa), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.finP2.anggaranSewa), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.finTotal.anggaranSewa), styles: { fontStyle: 'bold' } },
      ],
      [
        { content: 'TOTAL REALISASI ANGGARAN', styles: { fontStyle: 'bold' } },
        '',
        {
          content: formatRupiahPdf(report.finP1.totalRealisasiAnggaran),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finP2.totalRealisasiAnggaran),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finTotal.totalRealisasiAnggaran),
          styles: { fontStyle: 'bold' },
        },
      ],
      [{ content: 'PENDAPATAN SEWA/INSENTIF', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        `   ${sewaRateLabel}`,
        '',
        formatRupiahPdf(report.finP1.pendapatanSewaKotor),
        formatRupiahPdf(report.finP2.pendapatanSewaKotor),
        formatRupiahPdf(report.finTotal.pendapatanSewaKotor),
      ],
      [
        { content: '   Jumlah Pendapatan Kotor', styles: { fontStyle: 'bold' } },
        '',
        {
          content: formatRupiahPdf(report.finP1.pendapatanSewaKotor),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finP2.pendapatanSewaKotor),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finTotal.pendapatanSewaKotor),
          styles: { fontStyle: 'bold' },
        },
      ],
      [{ content: 'BIAYA-BIAYA', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        '   Pemeliharaan Gedung dan Operasional',
        report.registeredCounts.maintenanceCount > 0
          ? `${report.registeredCounts.maintenanceCount} catatan`
          : '',
        formatRupiahPdf(report.finP1.pemeliharaanGedungOps),
        formatRupiahPdf(report.finP2.pemeliharaanGedungOps),
        formatRupiahPdf(report.finTotal.pemeliharaanGedungOps),
      ],
      [
        '   Biaya Lainnya',
        '',
        formatRupiahPdf(report.finP1.biayaMaintenanceLain),
        formatRupiahPdf(report.finP2.biayaMaintenanceLain),
        formatRupiahPdf(report.finTotal.biayaMaintenanceLain),
      ],
      [
        { content: '   Jumlah Biaya', styles: { fontStyle: 'bold' } },
        '',
        {
          content: formatRupiahPdf(report.finP1.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finP2.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finTotal.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
      ],
      [{ content: 'PENDAPATAN BERSIH', colSpan: 5, styles: { fontStyle: 'bold' } }],
      [
        { content: '   Pendapatan Bersih', styles: { fontStyle: 'bold' } },
        '',
        {
          content: formatRupiahPdf(report.finP1.pendapatanBersihAktual),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finP2.pendapatanBersihAktual),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finTotal.pendapatanBersihAktual),
          styles: { fontStyle: 'bold' },
        },
      ],
      [
        { content: 'PEMBAGIAN PENDAPATAN', styles: { fontStyle: 'bold' } },
        '',
        formatRupiahPdf(report.finP1.pendapatanBersihDistribusi),
        formatRupiahPdf(report.finP2.pendapatanBersihDistribusi),
        formatRupiahPdf(report.finTotal.pendapatanBersihDistribusi),
      ],
      ...report.mitraRows.map((m) => [
        `   ${m.nama.toUpperCase()}`,
        m.persenEfektifLabel,
        formatRupiahPdf(m.p1),
        formatRupiahPdf(m.p2),
        formatRupiahPdf(m.total),
      ]),
      [
        `   ${report.yayasanRow.nama}`,
        report.yayasanRow.labelPersen,
        formatRupiahPdf(report.yayasanRow.p1),
        formatRupiahPdf(report.yayasanRow.p2),
        formatRupiahPdf(report.yayasanRow.total),
      ],
      ...(report.sisaYayasanRow
        ? [
            [
              `   ${report.sisaYayasanRow.label}`,
              '',
              formatRupiahPdf(report.sisaYayasanRow.p1),
              formatRupiahPdf(report.sisaYayasanRow.p2),
              formatRupiahPdf(report.sisaYayasanRow.total),
            ],
          ]
        : []),
      [
        { content: '   Jumlah', styles: { fontStyle: 'bold' } },
        '',
        { content: formatRupiahPdf(report.totalPembagian.p1), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.totalPembagian.p2), styles: { fontStyle: 'bold' } },
        { content: formatRupiahPdf(report.totalPembagian.total), styles: { fontStyle: 'bold' } },
      ],
    ];

  autoTable(doc, {
    startY: yLand,
    margin: { top: 20, left: 20, right: 20, bottom: 18 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.28,
      cellPadding: 1.7,
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineColor: [30, 41, 59],
      lineWidth: 0.35,
    },
    head: [
      [
        'URAIAN',
        'CATATAN',
        report.p1HeaderLabel,
        report.p2HeaderLabel,
        report.totalHeaderLabel,
      ],
    ],
    columnStyles: {
      0: { cellWidth: 88 },
      1: { cellWidth: 24, halign: 'center' },
      2: { cellWidth: 48, halign: 'right' },
      3: { cellWidth: 48, halign: 'right' },
      4: { cellWidth: 49, halign: 'right' },
    },
    body: finBody,
  });

  // ==================== PAGE 5: III. LAPORAN MAINTENANCE (PORTRAIT) ====================
  doc.addPage('a4', 'portrait');
  y = 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('III.', marginX, y);
  doc.text('LAPORAN MAINTENANCE', marginX + 12, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const maintSub = `Satuan Pelayanan Pemenuhan Gizi (SPPG) ${config.dapur.Nama_Dapur}, rincian pemeliharaan sarana dan peralatan dapur periode ${report.periodeHeaderLabel}`;
  const maintSubLines = doc.splitTextToSize(maintSub, contentW - 12);
  doc.text(maintSubLines, marginX + 12, y);
  y += maintSubLines.length * 5.2 + 4.5;

  const sortedMaint = [...report.maintenanceItems].sort((a, b) =>
    a.Tanggal.localeCompare(b.Tanggal)
  );

  const maintDetailBody: (string | { content: string; colSpan?: number; styles?: Record<string, unknown> })[][] =
    sortedMaint.length === 0
      ? [
          [
            {
              content: 'Tidak ada catatan pemeliharaan / maintenance pada periode ini.',
              colSpan: 7,
              styles: { halign: 'center', fontStyle: 'italic' },
            },
          ],
        ]
      : sortedMaint.map((item, idx) => [
          String(idx + 1),
          formatTanggalIndonesia(item.Tanggal),
          item.Kategori,
          item.Catatan ? `${item.Uraian}\nCatatan: ${item.Catatan}` : item.Uraian,
          item.Teknisi_Vendor || '-',
          item.Status,
          formatRupiahPdf(item.Biaya),
        ]);

  maintDetailBody.push([
    {
      content: `Total Biaya Maintenance (${sortedMaint.length} catatan)`,
      colSpan: 6,
      styles: { fontStyle: 'bold', halign: 'left' },
    },
    {
      content: formatRupiahPdf(report.finTotal.totalBiayaMaintenance),
      styles: { fontStyle: 'bold', halign: 'right' },
    },
  ]);

  autoTable(doc, {
    startY: y,
    margin: { top: 22, left: 20, right: 20, bottom: 20 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.28,
      cellPadding: 2,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineColor: [30, 41, 59],
      lineWidth: 0.35,
    },
    head: [['NO', 'TANGGAL', 'KATEGORI', 'URAIAN PEKERJAAN', 'TEKNISI / VENDOR', 'STATUS', 'BIAYA']],
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 28 },
      3: { cellWidth: 41 },
      4: { cellWidth: 26 },
      5: { cellWidth: 16, halign: 'center' },
      6: { cellWidth: 25, halign: 'right' },
    },
    body: maintDetailBody,
  });

  const afterMaintDetailY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 40;

  autoTable(doc, {
    startY: afterMaintDetailY + 7,
    margin: { top: 22, left: 20, right: 20, bottom: 20 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.28,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineColor: [30, 41, 59],
      lineWidth: 0.35,
    },
    head: [
      [
        'REKAPITULASI MAINTENANCE',
        report.p1HeaderLabel,
        report.p2HeaderLabel,
        report.totalHeaderLabel,
      ],
    ],
    columnStyles: {
      0: { cellWidth: 68 },
      1: { cellWidth: 34, halign: 'right' },
      2: { cellWidth: 34, halign: 'right' },
      3: { cellWidth: 34, halign: 'right' },
    },
    body: [
      [
        'Pemeliharaan Gedung dan Operasional',
        formatRupiahPdf(report.finP1.pemeliharaanGedungOps),
        formatRupiahPdf(report.finP2.pemeliharaanGedungOps),
        formatRupiahPdf(report.finTotal.pemeliharaanGedungOps),
      ],
      [
        'Biaya Lainnya',
        formatRupiahPdf(report.finP1.biayaMaintenanceLain),
        formatRupiahPdf(report.finP2.biayaMaintenanceLain),
        formatRupiahPdf(report.finTotal.biayaMaintenanceLain),
      ],
      [
        { content: 'Jumlah Biaya Maintenance', styles: { fontStyle: 'bold' } },
        {
          content: formatRupiahPdf(report.finP1.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finP2.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
        {
          content: formatRupiahPdf(report.finTotal.totalBiayaMaintenance),
          styles: { fontStyle: 'bold' },
        },
      ],
    ],
  });

  // ==================== PAGE 6: IV. KENDALA DAN SOLUSI & V. CATATAN ====================
  doc.addPage('a4', 'portrait');
  y = 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('IV.', marginX, y);
  doc.text('KENDALA DAN SOLUSI', marginX + 12, y);
  y += 8;

  const colGap = 10;
  const colW = (contentW - 12 - colGap) / 2;
  const leftColX = marginX + 12;
  const rightColX = leftColX + colW + colGap;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('KENDALA', leftColX, y);
  doc.text('SOLUSI', rightColX, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const kendalaLines = doc.splitTextToSize(config.kendalaText, colW);
  const solusiLines = doc.splitTextToSize(config.solusiText, colW);
  doc.text(kendalaLines, leftColX, y);
  doc.text(solusiLines, rightColX, y);

  y += Math.max(kendalaLines.length, solusiLines.length) * 5 + 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('V.', marginX, y);
  doc.text('CATATAN ATAS LAPORAN BULANAN', marginX + 12, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const catatanLines = doc.splitTextToSize(config.catatanText, contentW - 12);
  doc.text(catatanLines, marginX + 12, y);

  // ==================== PAGE 7: PENUTUP ====================
  doc.addPage('a4', 'portrait');
  y = 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('PENUTUP', marginX + 12, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const penutupText = `Demikian laporan bulanan dapur Satuan Pelayanan Pemenuhan Gizi (SPPG) ${config.dapur.Nama_Dapur} ini dibuat dan ditandatangani oleh Ketua ${report.namaYayasan}.`;
  const penutupLines = doc.splitTextToSize(penutupText, contentW - 12);
  doc.text(penutupLines, marginX + 12, y);
  y += penutupLines.length * 5.2 + 14;

  const signCenterX = pageW - marginX - 36;
  doc.text(`${config.kotaTtd}, ${config.tanggalTtd}`, signCenterX, y, { align: 'center' });
  y += 5.5;
  doc.text(report.namaYayasan.toUpperCase(), signCenterX, y, { align: 'center' });
  y += 4;

  if (config.sertakanStempelTtd) {
    const ttdDataUrl = renderStampAndSignatureDataUrl(report.namaYayasan);
    if (ttdDataUrl) {
      doc.addImage(ttdDataUrl, 'PNG', signCenterX - 36, y, 68, 26);
    }
  }
  y += 27;

  doc.setFont('helvetica', 'bold');
  doc.text(config.namaKetua.toUpperCase(), signCenterX, y, { align: 'center' });
  const nameWidth = doc.getTextWidth(config.namaKetua.toUpperCase());
  doc.setLineWidth(0.35);
  doc.line(signCenterX - nameWidth / 2, y + 0.8, signCenterX + nameWidth / 2, y + 0.8);
  y += 5;
  doc.text(config.jabatanKetua.toUpperCase(), signCenterX, y, { align: 'center' });

  const safeDapur = config.dapur.Nama_Dapur.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `LAPORAN_${config.rangeFrom}_sd_${config.rangeTo}_${safeDapur}.pdf`;

  if (mode === 'download') {
    doc.save(filename);
    return { filename };
  }
  if (mode === 'dataUrl') {
    const dataUrl = doc.output('datauristring');
    return { filename, url: dataUrl };
  }
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  return { filename, url, blob };
}
