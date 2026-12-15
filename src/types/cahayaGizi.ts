export type RouteId =
  | 'ringkasan'
  | 'kelolaDapur'
  | 'statistikDapur'
  | 'relawan'
  | 'penerima'
  | 'sekolahPosyandu'
  | 'anggaranSppg'
  | 'inventori'
  | 'investor'
  | 'administrasi'
  | 'laporanPdf';

export type KelolaDapurSubTab = 'profil' | 'statistik' | 'relawan' | 'penerima' | 'sekolah' | 'legalitas';
export type KeuanganSubTab = 'yayasan' | 'dapur' | 'laporan';
export type KeuanganYayasanSubView =
  | 'beranda'
  | 'pendapatan'
  | 'pengeluaran'
  | 'utangPengurus'
  | 'laporan';
export type InventoriSubTab = 'yayasan' | 'dapur';
export type AdministrasiSubTab = 'surat' | 'dokumen' | 'agenda';
export type ThemeMode = 'mint' | 'light' | 'dark';

export type DapurStatus = 'Beroperasi' | 'Verifikasi BGN' | 'Non-Aktif';
export type AktifStatus = 'Aktif' | 'Non-Aktif';
export type JenisLembaga = 'Sekolah' | 'Posyandu';
export type PeranStruktur = 'Relawan' | 'Kepala SPPG' | 'Ahli Gizi' | 'Akuntan';
export type KategoriAnggaran = 'Bahan Baku' | 'Operasional' | 'Sewa Bangunan';
export type JenisTransaksiYayasan = 'Pemasukan' | 'Pengeluaran';
export type KategoriKeuanganYayasan =
  | 'Bagi Hasil Sewa Dapur'
  | 'Operasional Sekretariat'
  | 'Gaji Pengurus Yayasan'
  | 'Legalitas & Perizinan'
  | 'Donasi & Hibah'
  | 'Program Sosial & Gizi'
  | 'Pembelian Aset & Inventori'
  | 'Pelunasan Hutang / Piutang'
  | 'Lainnya';

export type TipeDompetYayasan = 'Tunai' | 'Rekening' | 'Tabungan' | 'Hutang' | 'Piutang';

export type KategoriInventoriYayasan =
  | 'Tanah & Bangunan'
  | 'Kendaraan'
  | 'Elektronik & IT'
  | 'Peralatan Kantor'
  | 'Perlengkapan Medis & Gizi'
  | 'Lainnya'
  | (string & {});

export type KategoriInventoriDapur =
  | 'Peralatan Masak'
  | 'Pendingin & Penyimpanan'
  | 'Alat Distribusi & Ompreng'
  | 'Sanitasi & K3'
  | 'Bahan Habis Pakai'
  | 'Lainnya'
  | (string & {});

export type UnitKondisi = 'Baik' | 'Perlu Perbaikan' | 'Rusak';

export interface InventoriUnitDetail {
  id: string;
  kodeUnit: string;
  kondisi: UnitKondisi;
  catatan?: string;
}

export interface InventoriKondisiRekap {
  baik: number;
  perluPerbaikan: number;
  rusak: number;
}

export interface DapurSppg {
  ID: string;
  Kode_SPPG: string;
  Nama_Dapur: string;
  Nama_Yayasan: string;
  Provinsi: string;
  Kabupaten: string;
  Kecamatan: string;
  Kelurahan: string;
  Alamat_Lengkap: string;
  Koordinat: string;
  PIC?: string;
  Kepala_SPPG: string;
  Ahli_Gizi: string;
  Akuntan: string;
  Asisten_Lapangan?: string;
  Admin_Dapur?: string;
  Chef_Dapur?: string;
  Sertifikasi_BGN: string;
  Status_Laik_Higiene: string;
  Legalitas_Mitra: string;
  Foto_Dapur_Url: string;
  PKS_Url?: string;
  PKS_File_Name?: string;
  Proposal_Url?: string;
  Proposal_File_Name?: string;
  SLHS_Url?: string;
  SLHS_File_Name?: string;
  Halal_Url?: string;
  Halal_File_Name?: string;
  Chef_Url?: string;
  Chef_File_Name?: string;
  Status_Kepemilikan_Bangunan: string;
  Tarif_Sewa_Per_Penerima: number;
  Anggaran_Bahan_Baku: number;
  Anggaran_Operasional_Lain: number;
  Biaya_Operasional_Yayasan: number;
  Status: DapurStatus;
  Update_Terakhir: string;
}

export interface DapurComputed extends DapurSppg {
  Jumlah_Penerima: number;
  Total_Porsi: number;
  Jumlah_Kelompok: number;
  Jumlah_SDM: number;
  Jumlah_Relawan: number;
  Pendapatan_Sewa_Yayasan: number;
  Gaji_Relawan_Operasional: number;
  Gaji_Inti_Non_Operasional: number;
  Total_Operasional: number;
  Laba_Bersih_Sewa: number;
  Persen_Laba_Bersih_Sewa: number;
}

export interface SekolahPosyandu {
  ID: string;
  Nama_Lembaga: string;
  Jenis_Lembaga: JenisLembaga;
  Wilayah: string;
  Dapur_SPPG: string;
  Penanggung_Jawab: string;
  Penerima_Porsi_Kecil?: number;
  Penerima_Porsi_Besar?: number;
  Status: AktifStatus;
}

export interface PenerimaManfaat {
  ID: string;
  Nama_Penerima: string;
  NIK_NIS: string;
  Kategori: string;
  Sekolah_Posyandu: string;
  Dapur_SPPG: string;
  Wilayah: string;
  Status_Gizi: string;
  Status: AktifStatus;
}

export interface RelawanSdm {
  ID: string;
  NIK: string;
  Nama_Lengkap: string;
  Telepon: string;
  Jenis_Kelamin: 'Laki-laki' | 'Perempuan';
  Tanggal_Lahir: string;
  Tempat_Lahir: string;
  Status_Pernikahan: 'Belum Menikah' | 'Menikah' | 'Cerai Hidup' | 'Cerai Mati';
  Kewarganegaraan: 'WNI' | 'WNA';
  Alamat: string;
  Provinsi: string;
  Kabupaten: string;
  Kecamatan: string;
  Kelurahan: string;
  Peran_Struktur: PeranStruktur;
  Dapur_SPPG: string;
  Gaji: number;
  Masuk_Biaya_Operasional: 'Ya' | 'Tidak';
  KTP_Url: string;
  KTP_File_Name?: string;
  Status_Aktif: AktifStatus;
}

export interface AnggaranDapur {
  ID: string;
  Periode: string;
  Periode_Mulai?: string;
  Periode_Akhir?: string;
  Dapur_SPPG: string;
  Kategori_Anggaran: KategoriAnggaran;
  Uraian: string;
  Nominal_Anggaran: number;
  Realisasi: number;
  Status_SPJ: string;
}

export interface InvestorDapur {
  ID: string;
  Nama: string;
  NIK: string;
  NPWP: string;
  No_Telepon: string;
  Email: string;
  Dapur_SPPG: string;
  Persentase_Bagian: number;
  Nilai_Investasi: number;
  Status: AktifStatus;
}

export interface InvestorComputed extends InvestorDapur {
  Pendapatan_Sewa_Yayasan: number;
  Biaya_Operasional_Yayasan: number;
  Bagi_Hasil_Sewa: number;
  Bagi_Hasil_Bersih: number;
}

export interface LaporanPdf {
  ID: string;
  Tanggal_Laporan: string;
  Dapur_SPPG: string;
  Judul_Laporan: string;
  Nama_File_PDF: string;
  Url_PDF: string;
  Pengunggah: string;
  Catatan: string;
  Ukuran_Bytes?: number;
}

export interface PorsiHarian {
  ID: string;
  Tanggal: string;
  Dapur_SPPG: string;
  Target_Porsi: number;
  Porsi_Tersalurkan: number;
  Porsi_Cadangan: number;
  Menu_Harian: string;
  Catatan?: string;
}

export interface PeriodeSewaDapur {
  ID: string;
  Periode: string;
  Dapur_SPPG: string;
  Pendapatan_Kotor_Sewa: number;
  Biaya_Maintenance: number;
  Catatan?: string;
}

export type KategoriMaintenance =
  | 'Peralatan Masak'
  | 'Chiller & Pendingin'
  | 'Instalasi Gas & Air'
  | 'Bangunan & Sanitasi'
  | 'Kendaraan Distribusi'
  | 'Lainnya';

export type StatusMaintenance = 'Selesai' | 'Proses' | 'Terjadwal';

export interface MaintenanceDapur {
  ID: string;
  Tanggal: string;
  Dapur_SPPG: string;
  Kategori: KategoriMaintenance;
  Uraian: string;
  Biaya: number;
  Teknisi_Vendor: string;
  Status: StatusMaintenance;
  Catatan?: string;
}

export interface TransaksiKeuanganYayasan {
  ID: string;
  Tanggal: string;
  Tanggal_Akhir?: string;
  Jenis: JenisTransaksiYayasan;
  Kategori: KategoriKeuanganYayasan;
  Uraian: string;
  Nominal: number;
  Sumber_Tujuan: string;
  Referensi: string;
  Dompet_ID?: string;
  Nama_Dompet?: string;
  Status: 'Tercatat' | 'Terverifikasi';
}

export interface DompetYayasan {
  ID: string;
  Nama_Dompet: string;
  Tipe: TipeDompetYayasan;
  Nomor_Akun: string;
  Lembaga_Pihak: string;
  Saldo: number;
  Catatan?: string;
  Status: AktifStatus;
}

export type JenisUtangPengurus = 'Utang Yayasan ke Pengurus' | 'Pinjaman Pengurus ke Yayasan';
export type StatusUtangPengurus = 'Belum Lunas' | 'Dicicil' | 'Lunas';

export interface UtangPengurus {
  ID: string;
  Tanggal: string;
  Nama_Pengurus: string;
  Jabatan: string;
  Jenis: JenisUtangPengurus;
  Keterangan: string;
  Nominal: number;
  Nominal_Terbayar: number;
  Jatuh_Tempo: string;
  Status: StatusUtangPengurus;
  Catatan?: string;
}

export interface InventoriYayasan {
  ID: string;
  Kode_Barang: string;
  Nama_Barang: string;
  Kategori: KategoriInventoriYayasan;
  Jumlah: number;
  Satuan: string;
  Nilai_Satuan: number;
  Kondisi: 'Baik' | 'Perlu Perawatan' | 'Rusak';
  Lokasi: string;
  Penanggung_Jawab: string;
  Tanggal_Perolehan: string;
  Catatan?: string;
  Rincian_Unit?: InventoriUnitDetail[];
  Rekap_Kondisi?: InventoriKondisiRekap;
}

export interface InventoriDapur {
  ID: string;
  Kode_Barang: string;
  Dapur_SPPG: string;
  Nama_Barang: string;
  Kategori: KategoriInventoriDapur;
  Jumlah: number;
  Satuan: string;
  Stok_Minimum: number;
  Nilai_Satuan: number;
  Kondisi: 'Tersedia' | 'Menipis' | 'Rusak';
  Tanggal_Update: string;
  Catatan?: string;
  Rincian_Unit?: InventoriUnitDetail[];
  Rekap_Kondisi?: InventoriKondisiRekap;
}

export type JenisSuratAdministrasi = 'Surat Masuk' | 'Surat Keluar';
export type PrioritasSuratAdministrasi = 'Biasa' | 'Penting' | 'Segera';
export type StatusSuratAdministrasi = 'Draft' | 'Diproses' | 'Selesai' | 'Diarsipkan';

export interface AdministrasiSurat {
  ID: string;
  Nomor_Surat: string;
  Jenis: JenisSuratAdministrasi;
  Tanggal: string;
  Perihal: string;
  Instansi_Pihak: string;
  Dapur_Terkait: string;
  Penanggung_Jawab: string;
  Prioritas: PrioritasSuratAdministrasi;
  Status: StatusSuratAdministrasi;
  Lampiran_Url?: string;
  Lampiran_File_Name?: string;
  Catatan?: string;
}

export type KategoriDokumenAdministrasi =
  | 'SK Pengurus'
  | 'PKS Mitra'
  | 'Perizinan BGN'
  | 'Akta & Legalitas'
  | 'SOP & Juknis'
  | 'Lainnya';

export type StatusDokumenAdministrasi =
  | 'Aktif'
  | 'Segera Berakhir'
  | 'Kedaluwarsa'
  | 'Dalam Proses';

export interface AdministrasiDokumen {
  ID: string;
  Nomor_Dokumen: string;
  Nama_Dokumen: string;
  Kategori: KategoriDokumenAdministrasi;
  Instansi_Penerbit: string;
  Tanggal_Terbit: string;
  Tanggal_Berlaku: string;
  Dapur_Terkait: string;
  Penanggung_Jawab: string;
  Status: StatusDokumenAdministrasi;
  Lampiran_Url?: string;
  Lampiran_File_Name?: string;
  Catatan?: string;
}

export type JenisAgendaAdministrasi =
  | 'Rapat Pengurus'
  | 'Rapat Koordinasi SPPG'
  | 'Audit & Evaluasi'
  | 'Sosialisasi'
  | 'Lainnya';

export type StatusAgendaAdministrasi = 'Terjadwal' | 'Berlangsung' | 'Selesai' | 'Ditunda';

export interface AdministrasiAgenda {
  ID: string;
  Tanggal: string;
  Waktu: string;
  Judul_Kegiatan: string;
  Jenis: JenisAgendaAdministrasi;
  Lokasi: string;
  Dapur_Terkait: string;
  Pemimpin_Rapat: string;
  Peserta: string;
  Keputusan_Ringkas: string;
  Tindak_Lanjut: string;
  Status: StatusAgendaAdministrasi;
}

export interface AppDatabase {
  dapur: DapurSppg[];
  sekolahPosyandu: SekolahPosyandu[];
  penerima: PenerimaManfaat[];
  relawan: RelawanSdm[];
  anggaran: AnggaranDapur[];
  keuanganYayasan?: TransaksiKeuanganYayasan[];
  dompetYayasan?: DompetYayasan[];
  utangPengurus?: UtangPengurus[];
  inventoriYayasan?: InventoriYayasan[];
  inventoriDapur?: InventoriDapur[];
  kategoriInventoriYayasan?: string[];
  kategoriInventoriDapur?: string[];
  investor: InvestorDapur[];
  laporanPdf: LaporanPdf[];
  porsiHarian: PorsiHarian[];
  periodeSewa: PeriodeSewaDapur[];
  maintenance: MaintenanceDapur[];
  administrasiSurat?: AdministrasiSurat[];
  administrasiDokumen?: AdministrasiDokumen[];
  administrasiAgenda?: AdministrasiAgenda[];
}
