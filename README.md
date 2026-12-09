# MDL (Manufacturing Digital Line) Production Optimizer

Dashboard rekomendasi line, dies, dan parameter untuk Plant Ngoro. Buka `index.html` di browser (atau hosting statis intranet).

## Login awal
- Email: `admin@rucika.co.id`  Password: `Admin#2026`  (wajib diganti di menu Profil)
- Pengguna baru bisa klik "Ajukan akses" di halaman login; admin menyetujui di menu **Pengguna & Akses**.
- Peran: Administrator, Production Planner, Operator/Leader, Viewer. Admin bisa mengatur akses per menu (tidak ada / lihat / ubah) untuk tiap pengguna.

## Struktur
```
index.html            kerangka halaman
css/base.css          gaya dasar (komponen lama)
css/theme.css         tema, sidebar, login, loading, komponen baru
data/data.js          data KPI, model, snapshot rekomendasi
data/data2.js         data harian plant dan shift
data/data3.js         extruder, riwayat dies, hasil ML (dibuat ml/export_js.py)
js/core/*.js          utilitas, grafik SVG, widget, mesin rekomendasi, analitik,
                      health.js = kondisi mesin per komponen, bukti pemakaian, peringkat line/dies
js/pages/*.js         satu file per menu
js/auth.js            akun, peran, hak akses, audit log
js/shell.js           sidebar, router + loading, login, tema
ml/*.py               pipeline machine learning (Python)
```

## Retrain model ML
```
pip install -r requirements.txt
python -m ml.train oee rej_pct kwh pr
python -m ml.export_js
```
Path file sumber ada di `ml/config.py` (bagian `SRC`). Hasil tampil di menu **ML Lab**.

## Aturan warna grafik
Hijau = mencapai target, biru = dalam 5% dari target (umur komponen: 80-100%), merah = belum mencapai.

## Catatan keamanan
Login dan hak akses disimpan di localStorage browser dan diperiksa di sisi klien. Cukup untuk intranet atau demo, tetapi bukan pengaman sungguhan: pengguna teknis bisa mengubahnya lewat developer tools. Untuk produksi, pindahkan autentikasi, penyimpanan akun, dan pengecekan hak akses ke server (mis. SSO perusahaan atau backend API).

## Perubahan v4
- **Nama dashboard** tampil di sidebar (di bawah logo) dan di atas judul halaman.
- **Master Data**: jam shift 1 = 08-16, shift 2 = 16-24, shift 3 = 24-08. Target OEE minimal **85%** (`DATA.cfg.oee_target`, konstanta `TOEE`), dipakai di warna OEE, kartu Ringkasan, grafik, dan penilaian line. Tampilan Master Data disederhanakan, rumus dijelaskan dengan arti dan contoh angka; bagian teknis ada di topik Detail Teknis.
- **Grafik**: mesin grafik ditulis ulang (`js/core/charts.js`). Sumbu memakai angka bulat, label target di margin kanan (tidak menimpa batang/angka), angka nilai selalu tampil, label sumbu X otomatis dibungkus/diputar/dijarangkan, grafik padat punya tabel angka lengkap.
- **Rekomendasi recipe memperhitungkan lama pemakaian** (`calc()` di `js/core/engine.js`): prediksi ditarik ke rata-rata produk dengan bobot n/(n+40), dan recipe baru boleh jadi rekomendasi utama hanya bila lolos syarat bukti (Standar: min. 30 shift dan rentang 21 hari; bisa Longgar/Ketat). Yang tidak lolos tampil sebagai **perlu trial dulu**.
- **Kondisi mesin dipisah** per komponen (screw, barrel, gear box, press box) dengan pilihan Semua / satu komponen. Skor mesin (0-100) dipakai di Pilih Line (bobot ke-5 di slider) dan memicu peringatan + saran line alternatif di Set Card.
- **Set Card**: tambahan tabel bukti pemakaian recipe, **kombinasi tooling dies terbaik** (paket Dies + Line), dan kartu kondisi mesin.
- **ML Lab** disederhanakan menjadi alur 3 langkah dengan bahasa awam (MAE, baseline, hold-out dipindah ke Detail teknis).
- Normalisasi skor memakai batas minimal selisih (OEE 5 poin, reject 1 poin, energi 0,02 kWh/kg, output 10%) agar selisih kecil tidak dibesar-besarkan.

### Catatan data
Angka sensor per shift di `data/data.js` dihitung sebelum jam shift diubah ke 08:00. Konfigurasi baru sudah ada di `ml/config.py` (`SHIFT_SCHEDULE`, `SHIFT_START_HOUR`), tetapi data mentah (Excel/Aveva) tidak ada di paket ini sehingga angka tidak dihitung ulang. Jalankan ulang pipeline dengan sumber data mentah bila agregasi sensor harus mengikuti jam baru.
