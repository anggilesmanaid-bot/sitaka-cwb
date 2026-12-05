/**
 * CAHAYA GIZI - YAYASAN CAHAYA WIRABANGSA
 * Backend Google Apps Script (Code.gs)
 */

const SHEET_NAMES = {
  DAPUR: 'Dapur_SPPG',
  SEKOLAH_POSYANDU: 'Sekolah_Posyandu',
  PENERIMA: 'Penerima_Manfaat',
  RELAWAN: 'Relawan_SDM',
  ANGGARAN: 'Anggaran_Dapur',
  INVESTOR: 'Investor_Dapur',
  LAPORAN_PDF: 'Laporan_Harian_PDF'
};

function doGet(e) {
  initDatabase();
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Cahaya Gizi • Yayasan Cahaya Wirabangsa')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getSpreadsheet() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    const props = PropertiesService.getScriptProperties();
    let ssId = props.getProperty('CAHAYA_GIZI_DB_ID');
    if (ssId) {
      try {
        ss = SpreadsheetApp.openById(ssId);
      } catch (err) {
        ss = null;
      }
    }
    if (!ss) {
      ss = SpreadsheetApp.create('DB_Cahaya_Gizi_Yayasan_Cahaya_Wirabangsa');
      props.setProperty('CAHAYA_GIZI_DB_ID', ss.getId());
    }
  }
  return ss;
}

function getOrCreateUploadFolder() {
  const props = PropertiesService.getScriptProperties();
  let folderId = props.getProperty('CAHAYA_GIZI_MEDIA_FOLDER_ID');
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (err) {
      // Buat ulang jika folder terhapus
    }
  }
  const folder = DriveApp.createFolder('Berkas_Cahaya_Gizi_Wirabangsa');
  props.setProperty('CAHAYA_GIZI_MEDIA_FOLDER_ID', folder.getId());
  return folder;
}

function initDatabase() {
  const ss = getSpreadsheet();
  const schemas = {
    [SHEET_NAMES.DAPUR]: {
      headers: [
        'ID', 'Kode_SPPG', 'Nama_Dapur', 'Nama_Yayasan', 'Provinsi',
        'Kabupaten', 'Kecamatan', 'Kelurahan', 'Alamat_Lengkap', 'Koordinat',
        'Kepala_SPPG', 'Ahli_Gizi', 'Akuntan',
        'Sertifikasi_BGN', 'Status_Laik_Higiene', 'Legalitas_Mitra',
        'Foto_Dapur_Url', 'Foto_Dapur_Id', 'Status_Kepemilikan_Bangunan',
        'Tarif_Sewa_Per_Penerima', 'Anggaran_Bahan_Baku',
        'Anggaran_Operasional_Lain', 'Biaya_Operasional_Yayasan',
        'Status', 'Update_Terakhir'
      ],
      seed: [
        [
          'DPR-01', 'SPPG-JKT-01', 'Dapur SPPG Cempaka Putih', 'Yayasan Cahaya Wirabangsa',
          'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Cempaka Putih Timur',
          'Jl. Cempaka Putih Tengah No. 12', '-6.1785, 106.8682',
          'Budi Santoso', 'Siti Rahmawati, S.Gz', 'Rina Akuntansi',
          'Terdaftar Juknis BGN & SLHS', 'Laik Higiene Sanitasi', 'SK Yayasan & PKS Mitra BGN Aktif',
          '', '', 'Sewa Jangka Panjang',
          50000, 35000000, 7500000, 2500000, 'Beroperasi', '2026-12-03'
        ],
        [
          'DPR-02', 'SPPG-JKT-02', 'Dapur SPPG Kebayoran Lama', 'Yayasan Cahaya Wirabangsa',
          'DKI Jakarta', 'Jakarta Selatan', 'Kebayoran Lama', 'Cipulir',
          'Jl. Cipulir Raya No. 45', '-6.2374, 106.7741',
          'Hendra Wijaya', 'Nadia Kusuma, S.Gz', 'Dewi Anggraini',
          'Terdaftar Juknis BGN & Keamanan Pangan', 'Laik Higiene Sanitasi', 'SK Yayasan & PKS Mitra BGN Aktif',
          '', '', 'Kerjasama Bangunan',
          55000, 42000000, 8500000, 3000000, 'Beroperasi', '2026-12-03'
        ]
      ]
    },
    [SHEET_NAMES.SEKOLAH_POSYANDU]: {
      headers: ['ID', 'Nama_Lembaga', 'Jenis_Lembaga', 'Wilayah', 'Dapur_SPPG', 'Penanggung_Jawab', 'Status'],
      seed: [
        ['LBG-01', 'SDN 01 Cempaka Putih', 'Sekolah', 'Cempaka Putih Timur', 'Dapur SPPG Cempaka Putih', 'Kepala SDN 01', 'Aktif'],
        ['LBG-02', 'Posyandu Melati A', 'Posyandu', 'Cempaka Putih Timur', 'Dapur SPPG Cempaka Putih', 'Kader Posyandu Melati', 'Aktif'],
        ['LBG-03', 'SDN 05 Cipulir', 'Sekolah', 'Cipulir', 'Dapur SPPG Kebayoran Lama', 'Kepala SDN 05', 'Aktif'],
        ['LBG-04', 'Posyandu Anggrek B', 'Posyandu', 'Cipulir', 'Dapur SPPG Kebayoran Lama', 'Kader Posyandu Anggrek', 'Aktif']
      ]
    },
    [SHEET_NAMES.PENERIMA]: {
      headers: ['ID', 'Nama_Penerima', 'NIK_NIS', 'Kategori', 'Sekolah_Posyandu', 'Dapur_SPPG', 'Wilayah', 'Status_Gizi', 'Status'],
      seed: [
        ['PM-01', 'Alya Putri', '3171001001', 'Peserta Didik (SD)', 'SDN 01 Cempaka Putih', 'Dapur SPPG Cempaka Putih', 'Cempaka Putih Timur', 'Normal', 'Aktif'],
        ['PM-02', 'Ibu Rahma', '3171001002', 'Ibu Hamil', 'Posyandu Melati A', 'Dapur SPPG Cempaka Putih', 'Cempaka Putih Timur', 'Perlu Pantauan', 'Aktif'],
        ['PM-03', 'Raka Pratama', '3171002001', 'Peserta Didik (SD)', 'SDN 05 Cipulir', 'Dapur SPPG Kebayoran Lama', 'Cipulir', 'Normal', 'Aktif'],
        ['PM-04', 'Ibu Yanti', '3171002002', 'Ibu Menyusui', 'Posyandu Anggrek B', 'Dapur SPPG Kebayoran Lama', 'Cipulir', 'Normal', 'Aktif']
      ]
    },
    [SHEET_NAMES.RELAWAN]: {
      headers: [
        'ID', 'NIK', 'Nama_Lengkap', 'Telepon', 'Jenis_Kelamin',
        'Tanggal_Lahir', 'Tempat_Lahir', 'Status_Pernikahan', 'Kewarganegaraan',
        'Alamat', 'Provinsi', 'Kabupaten', 'Kecamatan', 'Kelurahan',
        'Peran_Struktur', 'Dapur_SPPG', 'Gaji', 'Masuk_Biaya_Operasional',
        'KTP_Url', 'KTP_File_Id', 'Status_Aktif'
      ],
      seed: [
        [
          'SDM-01', '3171011101900001', 'Budi Santoso', '081280001101', 'Laki-laki',
          '1990-05-12', 'Jakarta', 'Menikah', 'WNI',
          'Jl. Cempaka Baru No. 8', 'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Cempaka Putih Timur',
          'Kepala SPPG', 'Dapur SPPG Cempaka Putih', 6500000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-02', '3171015202940002', 'Siti Rahmawati, S.Gz', '081280001102', 'Perempuan',
          '1994-08-21', 'Bandung', 'Menikah', 'WNI',
          'Jl. Rawasari Selatan No. 19', 'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Cempaka Putih Timur',
          'Ahli Gizi', 'Dapur SPPG Cempaka Putih', 5500000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-03', '3171016403950003', 'Rina Akuntansi', '081280001103', 'Perempuan',
          '1995-03-14', 'Bogor', 'Belum Menikah', 'WNI',
          'Jl. Percetakan Negara No. 7', 'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Rawasari',
          'Akuntan', 'Dapur SPPG Cempaka Putih', 5000000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-04', '3171011004980004', 'Deni Kurniawan', '081280001104', 'Laki-laki',
          '1998-11-02', 'Jakarta', 'Belum Menikah', 'WNI',
          'Jl. Mardani Raya No. 3', 'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Cempaka Putih Barat',
          'Relawan', 'Dapur SPPG Cempaka Putih', 2200000, 'Ya', '', '', 'Aktif'
        ],
        [
          'SDM-05', '3171015507970005', 'Wati Susanti', '081280001105', 'Perempuan',
          '1997-07-19', 'Depok', 'Menikah', 'WNI',
          'Jl. Cempaka Putih Barat No. 22', 'DKI Jakarta', 'Jakarta Pusat', 'Cempaka Putih', 'Cempaka Putih Barat',
          'Relawan', 'Dapur SPPG Cempaka Putih', 2200000, 'Ya', '', '', 'Aktif'
        ],
        [
          'SDM-06', '3174011801890006', 'Hendra Wijaya', '081280001106', 'Laki-laki',
          '1989-01-18', 'Jakarta', 'Menikah', 'WNI',
          'Jl. Cipulir II No. 11', 'DKI Jakarta', 'Jakarta Selatan', 'Kebayoran Lama', 'Cipulir',
          'Kepala SPPG', 'Dapur SPPG Kebayoran Lama', 6500000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-07', '3174016009930007', 'Nadia Kusuma, S.Gz', '081280001107', 'Perempuan',
          '1993-09-25', 'Yogyakarta', 'Menikah', 'WNI',
          'Jl. Kebayoran Baru No. 9', 'DKI Jakarta', 'Jakarta Selatan', 'Kebayoran Lama', 'Grogol Selatan',
          'Ahli Gizi', 'Dapur SPPG Kebayoran Lama', 5500000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-08', '3174014706960008', 'Dewi Anggraini', '081280001108', 'Perempuan',
          '1996-06-07', 'Solo', 'Belum Menikah', 'WNI',
          'Jl. Seskoal No. 14', 'DKI Jakarta', 'Jakarta Selatan', 'Kebayoran Lama', 'Cipulir',
          'Akuntan', 'Dapur SPPG Kebayoran Lama', 5000000, 'Tidak', '', '', 'Aktif'
        ],
        [
          'SDM-09', '3174012202990009', 'Fajar Nugroho', '081280001109', 'Laki-laki',
          '1999-02-22', 'Tangerang', 'Belum Menikah', 'WNI',
          'Jl. Ciledug Raya No. 60', 'DKI Jakarta', 'Jakarta Selatan', 'Kebayoran Lama', 'Cipulir',
          'Relawan', 'Dapur SPPG Kebayoran Lama', 2400000, 'Ya', '', '', 'Aktif'
        ]
      ]
    },
    [SHEET_NAMES.ANGGARAN]: {
      headers: [
        'ID', 'Periode', 'Dapur_SPPG', 'Kategori_Anggaran',
        'Uraian', 'Nominal_Anggaran', 'Realisasi', 'Status_SPJ'
      ],
      seed: [
        ['ANG-01', '2026-12', 'Dapur SPPG Cempaka Putih', 'Bahan Baku', 'Belanja beras, protein, sayur & buah sesuai standar gizi', 35000000, 32500000, 'Terverifikasi'],
        ['ANG-02', '2026-12', 'Dapur SPPG Cempaka Putih', 'Operasional', 'Gas, kemasan, sanitasi & gaji relawan dapur', 11900000, 11200000, 'Terverifikasi'],
        ['ANG-03', '2026-12', 'Dapur SPPG Cempaka Putih', 'Sewa Bangunan', 'Sewa bangunan dapur berdasarkan penerima manfaat', 100000, 100000, 'Disetujui'],
        ['ANG-04', '2026-12', 'Dapur SPPG Kebayoran Lama', 'Bahan Baku', 'Belanja bahan baku makanan bergizi harian', 42000000, 39800000, 'Proses SPJ'],
        ['ANG-05', '2026-12', 'Dapur SPPG Kebayoran Lama', 'Operasional', 'Utilitas dapur, distribusi & gaji relawan dapur', 10900000, 10100000, 'Terverifikasi'],
        ['ANG-06', '2026-12', 'Dapur SPPG Kebayoran Lama', 'Sewa Bangunan', 'Sewa bangunan dapur berdasarkan penerima manfaat', 110000, 110000, 'Disetujui']
      ]
    },
    [SHEET_NAMES.INVESTOR]: {
      headers: [
        'ID', 'Nama', 'NIK', 'NPWP', 'No_Telepon',
        'Email', 'Dapur_SPPG', 'Persentase_Bagian', 'Nilai_Investasi', 'Status'
      ],
      seed: [
        ['INV-01', 'Investor A', '3171011001850001', '12.345.678.9-011.000', '081110000001', 'investora@wirabangsa.id', 'Dapur SPPG Cempaka Putih', 60, 250000000, 'Aktif'],
        ['INV-02', 'Investor B', '3171011502880002', '23.456.789.0-011.000', '081110000002', 'investorb@wirabangsa.id', 'Dapur SPPG Cempaka Putih', 40, 175000000, 'Aktif'],
        ['INV-03', 'Investor B', '3171011502880002', '23.456.789.0-011.000', '081110000002', 'investorb@wirabangsa.id', 'Dapur SPPG Kebayoran Lama', 100, 400000000, 'Aktif']
      ]
    },
    [SHEET_NAMES.LAPORAN_PDF]: {
      headers: [
        'ID', 'Tanggal_Laporan', 'Dapur_SPPG', 'Judul_Laporan',
        'Nama_File_PDF', 'File_Id', 'Url_PDF', 'Pengunggah', 'Catatan'
      ],
      seed: []
    }
  };

  Object.keys(schemas).forEach(name => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      const { headers, seed } = schemas[name];
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#dcfce7')
        .setFontColor('#14532d');
      if (seed && seed.length > 0) {
        sheet.getRange(2, 1, seed.length, headers.length).setValues(seed);
      }
      sheet.setFrozenRows(1);
    }
  });

  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }
}

function readSheet(sheetName) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  return data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, idx) => {
      let val = row[idx];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      obj[h] = val;
    });
    return obj;
  });
}

function uploadBase64ToDrive(base64Data, mimeType, fileName) {
  if (!base64Data) return null;
  const folder = getOrCreateUploadFolder();
  const decoded = Utilities.base64Decode(base64Data);
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = Utilities.newBlob(decoded, mimeType || 'application/octet-stream', safeName);
  const file = folder.createFile(blob);
  return {
    fileId: file.getId(),
    fileName: safeName,
    url: file.getUrl()
  };
}

function getAllAppData() {
  initDatabase();
  const dapur = readSheet(SHEET_NAMES.DAPUR);
  const sekolahPosyandu = readSheet(SHEET_NAMES.SEKOLAH_POSYANDU);
  const penerima = readSheet(SHEET_NAMES.PENERIMA);
  const relawan = readSheet(SHEET_NAMES.RELAWAN);
  const anggaran = readSheet(SHEET_NAMES.ANGGARAN);
  const investor = readSheet(SHEET_NAMES.INVESTOR);
  const laporanPdf = readSheet(SHEET_NAMES.LAPORAN_PDF);

  const dapurRingkasan = dapur.map(d => {
    const namaDapur = d.Nama_Dapur;
    const penerimaDapur = penerima.filter(p => p.Dapur_SPPG === namaDapur && p.Status !== 'Non-Aktif');
    const jumlahPenerima = penerimaDapur.length;
    const tarifSewa = Number(d.Tarif_Sewa_Per_Penerima) || 0;
    const pendapatanSewaYayasan = jumlahPenerima * tarifSewa;

    const kelompokDapur = sekolahPosyandu.filter(s => s.Dapur_SPPG === namaDapur && s.Status !== 'Non-Aktif');
    const sdmDapur = relawan.filter(r => r.Dapur_SPPG === namaDapur && r.Status_Aktif !== 'Non-Aktif');
    const relawanDapur = sdmDapur.filter(r => r.Peran_Struktur === 'Relawan');

    const gajiRelawanOperasional = relawanDapur
      .reduce((sum, r) => sum + (Number(r.Gaji) || 0), 0);

    const gajiIntiNonOperasional = sdmDapur
      .filter(r => ['Kepala SPPG', 'Ahli Gizi', 'Akuntan'].includes(r.Peran_Struktur))
      .reduce((sum, r) => sum + (Number(r.Gaji) || 0), 0);

    const bahanBaku = Number(d.Anggaran_Bahan_Baku) || 0;
    const operasionalLain = Number(d.Anggaran_Operasional_Lain) || 0;
    const totalOperasional = operasionalLain + gajiRelawanOperasional;
    const biayaOpYayasan = Number(d.Biaya_Operasional_Yayasan) || 0;
    const labaBersihSewa = pendapatanSewaYayasan - biayaOpYayasan;
    const persenLabaBersihSewa = pendapatanSewaYayasan > 0
      ? Number(((labaBersihSewa / pendapatanSewaYayasan) * 100).toFixed(1))
      : 0;

    return Object.assign({}, d, {
      Jumlah_Penerima: jumlahPenerima,
      Jumlah_Kelompok: kelompokDapur.length,
      Jumlah_SDM: sdmDapur.length,
      Jumlah_Relawan: relawanDapur.length,
      Pendapatan_Sewa_Yayasan: pendapatanSewaYayasan,
      Gaji_Relawan_Operasional: gajiRelawanOperasional,
      Gaji_Inti_Non_Operasional: gajiIntiNonOperasional,
      Total_Operasional: totalOperasional,
      Biaya_Operasional_Yayasan: biayaOpYayasan,
      Laba_Bersih_Sewa: labaBersihSewa,
      Persen_Laba_Bersih_Sewa: persenLabaBersihSewa
    });
  });

  const investorRingkasan = investor.map(inv => {
    const refDapur = dapurRingkasan.find(d => d.Nama_Dapur === inv.Dapur_SPPG);
    const sewaYayasan = refDapur ? refDapur.Pendapatan_Sewa_Yayasan : 0;
    const biayaOpYayasan = refDapur ? refDapur.Biaya_Operasional_Yayasan : 0;
    const persen = Number(inv.Persentase_Bagian) || 0;
    const bagiHasilKotor = Math.round((sewaYayasan * persen) / 100);
    const bagiHasilBersih = Math.round(((sewaYayasan - biayaOpYayasan) * persen) / 100);

    return Object.assign({}, inv, {
      Pendapatan_Sewa_Yayasan: sewaYayasan,
      Biaya_Operasional_Yayasan: biayaOpYayasan,
      Bagi_Hasil_Sewa: bagiHasilKotor,
      Bagi_Hasil_Bersih: bagiHasilBersih
    });
  });

  return {
    dapur: dapurRingkasan,
    sekolahPosyandu: sekolahPosyandu,
    penerima: penerima,
    relawan: relawan,
    anggaran: anggaran,
    investor: investorRingkasan,
    laporanPdf: laporanPdf,
    spreadsheetUrl: getSpreadsheet().getUrl()
  };
}

function saveRecord(sheetName, record) {
  initDatabase();
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + sheetName);

  // Upload Foto Dapur jika ada
  if (sheetName === SHEET_NAMES.DAPUR && record._FotoBase64) {
    const uploaded = uploadBase64ToDrive(
      record._FotoBase64,
      record._FotoMime || 'image/jpeg',
      'Foto_SPPG_' + (record.Kode_SPPG || 'Dapur') + '_' + (record._FotoName || 'foto.jpg')
    );
    if (uploaded) {
      record.Foto_Dapur_Url = uploaded.url;
      record.Foto_Dapur_Id = uploaded.fileId;
    }
  }

  // Upload KTP Relawan jika ada
  if (sheetName === SHEET_NAMES.RELAWAN && record._KtpBase64) {
    const uploadedKtp = uploadBase64ToDrive(
      record._KtpBase64,
      record._KtpMime || 'image/jpeg',
      'KTP_' + (record.NIK || 'Relawan') + '_' + (record._KtpName || 'ktp.jpg')
    );
    if (uploadedKtp) {
      record.KTP_Url = uploadedKtp.url;
      record.KTP_File_Id = uploadedKtp.fileId;
    }
  }

  // Sinkronisasi Sekolah/Posyandu dengan Penerima Manfaat
  if (sheetName === SHEET_NAMES.PENERIMA && record.Sekolah_Posyandu) {
    ensureSekolahPosyanduSynced(
      record.Sekolah_Posyandu,
      record.Kategori,
      record.Wilayah,
      record.Dapur_SPPG
    );
  }

  // Aturan pos operasional: hanya 'Relawan' yang masuk biaya operasional dapur
  if (sheetName === SHEET_NAMES.RELAWAN) {
    record.Masuk_Biaya_Operasional = record.Peran_Struktur === 'Relawan' ? 'Ya' : 'Tidak';
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const isNew = !record.ID;

  if (isNew) {
    const prefix = sheetName.slice(0, 3).toUpperCase();
    record.ID = prefix + '-' + new Date().getTime().toString().slice(-6);
    const newRow = headers.map(h => record[h] !== undefined ? record[h] : '');
    sheet.appendRow(newRow);
  } else {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(record.ID)) {
        const updatedRow = headers.map((h, idx) =>
          record[h] !== undefined && record[h] !== '' ? record[h] : data[i][idx]
        );
        sheet.getRange(i + 1, 1, 1, headers.length).setValues([updatedRow]);
        break;
      }
    }
  }

  if (sheetName === SHEET_NAMES.SEKOLAH_POSYANDU && !isNew && record._Old_Nama_Lembaga && record._Old_Nama_Lembaga !== record.Nama_Lembaga) {
    syncNamaSekolahKePenerima(record._Old_Nama_Lembaga, record.Nama_Lembaga, record.Dapur_SPPG);
  }

  return getAllAppData();
}

function ensureSekolahPosyanduSynced(namaLembaga, kategori, wilayah, dapurSppg) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.SEKOLAH_POSYANDU);
  if (!sheet) return;
  const rows = sheet.getDataRange().getValues();
  const exists = rows.slice(1).some(r => String(r[1]).trim().toLowerCase() === String(namaLembaga).trim().toLowerCase());
  if (!exists) {
    const jenis = /posyandu|ibu|balita/i.test(String(kategori || '')) ? 'Posyandu' : 'Sekolah';
    const id = 'LBG-' + new Date().getTime().toString().slice(-6);
    sheet.appendRow([id, namaLembaga, jenis, wilayah || '-', dapurSppg || '-', 'PJ Tersinkron', 'Aktif']);
  }
}

function syncNamaSekolahKePenerima(oldName, newName, dapurSppg) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.PENERIMA);
  if (!sheet || sheet.getLastRow() < 2) return;
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idxSekolah = headers.indexOf('Sekolah_Posyandu');
  const idxDapur = headers.indexOf('Dapur_SPPG');
  if (idxSekolah === -1) return;

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idxSekolah]) === String(oldName)) {
      sheet.getRange(i + 1, idxSekolah + 1).setValue(newName);
      if (dapurSppg && idxDapur !== -1) {
        sheet.getRange(i + 1, idxDapur + 1).setValue(dapurSppg);
      }
    }
  }
}

function deleteRecord(sheetName, id) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + sheetName);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      break;
    }
  }
  return getAllAppData();
}

function uploadLaporanPdf(payload) {
  initDatabase();
  if (!payload || !payload.base64Data || !payload.fileName) {
    throw new Error('File PDF belum dipilih.');
  }
  if (!/\.pdf$/i.test(payload.fileName) && payload.mimeType !== 'application/pdf') {
    throw new Error('Hanya file berformat PDF (.pdf) yang diperbolehkan.');
  }

  const cleanName = `${payload.Tanggal_Laporan || 'Laporan'}_${(payload.Dapur_SPPG || 'SPPG').replace(/[^a-zA-Z0-9_-]/g, '_')}_${payload.fileName}`;
  const uploaded = uploadBase64ToDrive(payload.base64Data, 'application/pdf', cleanName);

  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.LAPORAN_PDF);
  const id = 'PDF-' + new Date().getTime().toString().slice(-6);
  sheet.appendRow([
    id,
    payload.Tanggal_Laporan || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    payload.Dapur_SPPG || '-',
    payload.Judul_Laporan || payload.fileName,
    uploaded.fileName,
    uploaded.fileId,
    uploaded.url,
    payload.Pengunggah || 'Admin Yayasan Cahaya Wirabangsa',
    payload.Catatan || ''
  ]);

  return getAllAppData();
}

function deleteLaporanPdf(id, fileId) {
  if (fileId) {
    try {
      DriveApp.getFileById(fileId).setTrashed(true);
    } catch (err) {
      // Abaikan jika file sudah terhapus di Drive
    }
  }
  return deleteRecord(SHEET_NAMES.LAPORAN_PDF, id);
}

function exportSheetRows(sheetName) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  return sheet.getDataRange().getValues().map(row =>
    row.map(cell => cell instanceof Date
      ? Utilities.formatDate(cell, Session.getScriptTimeZone(), 'yyyy-MM-dd')
      : cell
    )
  );
}