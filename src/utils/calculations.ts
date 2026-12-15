import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  AppDatabase,
  DapurComputed,
  InvestorComputed,
  PenerimaManfaat,
  PorsiHarian,
  SekolahPosyandu,
} from '../types/cahayaGizi';

export const TARIF_SEWA_PER_PORSI = 2000;

export function formatRupiah(value: number | string): string {
  const num = Number(value) || 0;
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString().slice(-5)}${Math.floor(Math.random() * 90 + 10)}`;
}

export function getTotalPorsiDapur(
  porsiList: PorsiHarian[],
  namaDapur: string,
  periode?: string
): number {
  return porsiList
    .filter(
      (p) =>
        p.Dapur_SPPG === namaDapur &&
        (!periode || p.Tanggal.startsWith(periode))
    )
    .reduce((sum, p) => sum + (Number(p.Porsi_Tersalurkan) || 0), 0);
}

export function getSekolahPorsiCounts(
  sekolahList: SekolahPosyandu[],
  penerimaList: PenerimaManfaat[],
  namaDapur?: string
): { porsiKecil: number; porsiBesar: number; totalPenerima: number } {
  const activeSchools = sekolahList.filter(
    (s) => s.Status !== 'Non-Aktif' && (!namaDapur || s.Dapur_SPPG === namaDapur)
  );
  const activePm = penerimaList.filter(
    (p) => p.Status !== 'Non-Aktif' && (!namaDapur || p.Dapur_SPPG === namaDapur)
  );

  let porsiKecil = 0;
  let porsiBesar = 0;
  const coveredSchoolNames = new Set<string>();

  for (const s of activeSchools) {
    const key = s.Nama_Lembaga.trim().toLowerCase();
    coveredSchoolNames.add(key);
    const hasManualCounts =
      s.Penerima_Porsi_Kecil !== undefined || s.Penerima_Porsi_Besar !== undefined;

    if (hasManualCounts) {
      porsiKecil += Math.max(0, Number(s.Penerima_Porsi_Kecil) || 0);
      porsiBesar += Math.max(0, Number(s.Penerima_Porsi_Besar) || 0);
    } else {
      const linkedPm = activePm.filter(
        (p) => p.Sekolah_Posyandu.trim().toLowerCase() === key
      );
      for (const pm of linkedPm) {
        if (/tk|paud|balita/i.test(pm.Kategori || '')) {
          porsiKecil += 1;
        } else {
          porsiBesar += 1;
        }
      }
    }
  }

  for (const pm of activePm) {
    const schoolKey = (pm.Sekolah_Posyandu || '').trim().toLowerCase();
    if (!coveredSchoolNames.has(schoolKey)) {
      if (/tk|paud|balita/i.test(pm.Kategori || '')) {
        porsiKecil += 1;
      } else {
        porsiBesar += 1;
      }
    }
  }

  return {
    porsiKecil,
    porsiBesar,
    totalPenerima: porsiKecil + porsiBesar,
  };
}

export function computeDapurRingkasan(db: AppDatabase): DapurComputed[] {
  const porsiList = db.porsiHarian || [];

  return db.dapur.map((d) => {
    const namaDapur = d.Nama_Dapur;
    const { totalPenerima: jumlahPenerima } = getSekolahPorsiCounts(
      db.sekolahPosyandu,
      db.penerima,
      namaDapur
    );
    const totalPorsi = getTotalPorsiDapur(porsiList, namaDapur);
    const tarifSewa = Number(d.Tarif_Sewa_Per_Penerima) || TARIF_SEWA_PER_PORSI;
    const pendapatanSewaYayasan = totalPorsi * tarifSewa;

    const kelompokDapur = db.sekolahPosyandu.filter(
      (s) => s.Dapur_SPPG === namaDapur && s.Status !== 'Non-Aktif'
    );
    const sdmDapur = db.relawan.filter(
      (r) => r.Dapur_SPPG === namaDapur && r.Status_Aktif !== 'Non-Aktif'
    );
    const relawanDapur = sdmDapur.filter((r) => r.Peran_Struktur === 'Relawan');

    const gajiRelawanOperasional = relawanDapur.reduce(
      (sum, r) => sum + (Number(r.Gaji) || 0),
      0
    );

    const gajiIntiNonOperasional = sdmDapur
      .filter((r) => ['Kepala SPPG', 'Ahli Gizi', 'Akuntan'].includes(r.Peran_Struktur))
      .reduce((sum, r) => sum + (Number(r.Gaji) || 0), 0);

    const operasionalLain = Number(d.Anggaran_Operasional_Lain) || 0;
    const totalOperasional = operasionalLain + gajiRelawanOperasional;
    const biayaOpYayasan = Number(d.Biaya_Operasional_Yayasan) || 0;
    const labaBersihSewa = pendapatanSewaYayasan - biayaOpYayasan;
    const persenLabaBersihSewa =
      pendapatanSewaYayasan > 0
        ? Number(((labaBersihSewa / pendapatanSewaYayasan) * 100).toFixed(1))
        : 0;

    return {
      ...d,
      Jumlah_Penerima: jumlahPenerima,
      Total_Porsi: totalPorsi,
      Jumlah_Kelompok: kelompokDapur.length,
      Jumlah_SDM: sdmDapur.length,
      Jumlah_Relawan: relawanDapur.length,
      Pendapatan_Sewa_Yayasan: pendapatanSewaYayasan,
      Gaji_Relawan_Operasional: gajiRelawanOperasional,
      Gaji_Inti_Non_Operasional: gajiIntiNonOperasional,
      Total_Operasional: totalOperasional,
      Biaya_Operasional_Yayasan: biayaOpYayasan,
      Laba_Bersih_Sewa: labaBersihSewa,
      Persen_Laba_Bersih_Sewa: persenLabaBersihSewa,
    };
  });
}

export function formatPeriodeLabel(periode: string): string {
  const [y, m] = periode.split('-').map(Number);
  if (!y || !m) return periode;
  return new Date(y, m - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

export function computeInvestorRingkasan(
  db: AppDatabase,
  dapurComputed: DapurComputed[]
): InvestorComputed[] {
  const porsiList = db.porsiHarian || [];
  const maintenanceList = db.maintenance || [];
  const allPeriods = Array.from(
    new Set([
      ...porsiList.map((p) => p.Tanggal.slice(0, 7)).filter(Boolean),
      ...maintenanceList.map((m) => m.Tanggal.slice(0, 7)).filter(Boolean),
      ...(db.periodeSewa || []).map((p) => p.Periode),
    ])
  ).sort();
  const latestPeriode = allPeriods[allPeriods.length - 1];

  return db.investor.map((inv) => {
    const refDapur = dapurComputed.find((d) => d.Nama_Dapur === inv.Dapur_SPPG);
    const tarifSewa = Number(refDapur?.Tarif_Sewa_Per_Penerima) || TARIF_SEWA_PER_PORSI;
    const totalPorsiPeriode = latestPeriode
      ? getTotalPorsiDapur(porsiList, inv.Dapur_SPPG, latestPeriode)
      : 0;

    const sewaYayasan = totalPorsiPeriode * tarifSewa;
    const biayaMaintenance = latestPeriode
      ? maintenanceList
          .filter(
            (m) =>
              m.Dapur_SPPG === inv.Dapur_SPPG &&
              m.Tanggal.startsWith(latestPeriode)
          )
          .reduce((sum, m) => sum + (Number(m.Biaya) || 0), 0)
      : 0;

    const bersihDapur = Math.max(0, sewaYayasan - biayaMaintenance);
    const bagianYayasan = Math.round(bersihDapur * 0.2);
    const poolMitraBersih = bersihDapur - bagianYayasan;
    const persen = Number(inv.Persentase_Bagian) || 0;
    const bagiHasilKotor = Math.round((sewaYayasan * persen) / 100);
    const bagiHasilBersih =
      inv.Status === 'Aktif' ? Math.round((poolMitraBersih * persen) / 100) : 0;

    return {
      ...inv,
      Pendapatan_Sewa_Yayasan: sewaYayasan,
      Biaya_Operasional_Yayasan: biayaMaintenance,
      Bagi_Hasil_Sewa: bagiHasilKotor,
      Bagi_Hasil_Bersih: bagiHasilBersih,
    };
  });
}

export function ensureSekolahSynced(
  list: SekolahPosyandu[],
  namaLembaga: string,
  kategori: string,
  wilayah: string,
  dapurSppg: string
): SekolahPosyandu[] {
  const cleanName = namaLembaga.trim();
  if (!cleanName) return list;
  const exists = list.some(
    (s) => s.Nama_Lembaga.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (exists) return list;

  const jenis = /posyandu|ibu|balita/i.test(kategori) ? 'Posyandu' : 'Sekolah';
  return [
    ...list,
    {
      ID: generateId('LBG'),
      Nama_Lembaga: cleanName,
      Jenis_Lembaga: jenis,
      Wilayah: wilayah || '-',
      Dapur_SPPG: dapurSppg || '-',
      Penanggung_Jawab: 'PJ Tersinkron',
      Status: 'Aktif',
    },
  ];
}

export function exportRowsToCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function cleanHeaderLabel(key: string): string {
  return key.replace(/_/g, ' ');
}

function formatPdfCell(key: string, val: unknown): string {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'number') {
    if (
      /pendapatan|biaya|sewa|gaji|anggaran|realisasi|nilai_investasi|bagi_hasil|_rp$/i.test(
        key
      ) &&
      !/tarif_sewa/i.test(key)
    ) {
      return formatRupiah(val);
    }
    if (/tarif_sewa/i.test(key)) {
      return formatRupiah(val);
    }
    if (/persen|persentase/i.test(key)) {
      return `${val}%`;
    }
    return val.toLocaleString('id-ID');
  }
  return String(val);
}

export function exportRowsToExcel(
  filenameBase: string,
  sheetName: string,
  rows: Record<string, unknown>[]
) {
  if (!rows.length) return;
  const rawKeys = Object.keys(rows[0]);
  const cleanRows = rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const k of rawKeys) {
      out[cleanHeaderLabel(k)] = row[k] ?? '';
    }
    return out;
  });

  const worksheet = XLSX.utils.json_to_sheet(cleanRows);
  worksheet['!cols'] = rawKeys.map((k) => {
    const headerLen = cleanHeaderLabel(k).length;
    const maxDataLen = rows.reduce(
      (max, r) => Math.max(max, String(r[k] ?? '').length),
      0
    );
    return { wch: Math.min(42, Math.max(headerLen + 3, maxDataLen + 3, 10)) };
  });

  const workbook = XLSX.utils.book_new();
  const safeSheet = sheetName.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Data';
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheet);
  const safeName = filenameBase.replace(/\.(xlsx|xls|csv|pdf)$/i, '');
  XLSX.writeFile(workbook, `${safeName}.xlsx`);
}

export function exportRowsToPdf(
  filenameBase: string,
  title: string,
  subtitle: string,
  rows: Record<string, unknown>[]
) {
  if (!rows.length) return;
  const rawKeys = Object.keys(rows[0]);
  const headers = rawKeys.map(cleanHeaderLabel);
  const body = rows.map((row) => rawKeys.map((k) => formatPdfCell(k, row[k])));

  const orientation = rawKeys.length > 6 ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });

  doc.setFontSize(9);
  doc.setTextColor(21, 128, 61);
  doc.setFont('helvetica', 'bold');
  doc.text('SITAKA • YAYASAN CAHAYA WIRABANGSA', 40, 34);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 40, 54);

  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const subText = subtitle ? `${subtitle} · Diekspor ${dateStr}` : `Diekspor ${dateStr}`;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(subText, 40, 70);

  autoTable(doc, {
    startY: 84,
    head: [headers],
    body,
    margin: { left: 40, right: 40, bottom: 36 },
    styles: {
      fontSize: rawKeys.length > 10 ? 7 : 8,
      cellPadding: 4,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [21, 128, 61],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const safeName = filenameBase.replace(/\.(xlsx|xls|csv|pdf)$/i, '');
  doc.save(`${safeName}.pdf`);
}
