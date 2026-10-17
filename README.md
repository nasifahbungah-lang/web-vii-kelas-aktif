# VII KELAS AKTIF — Vercel + Supabase

Website kelas tema hitam/ungu neon. Data murid, struktur, jadwal piket, jadwal pelajaran, absensi, foto kenangan, dan playlist disimpan pada tabel Supabase `class_data`. File foto/audio diunggah ke Supabase Storage bucket `class-assets`.

## Deploy dari Android

### 1. Buat proyek Supabase
1. Buka https://supabase.com/dashboard dan buat proyek baru.
2. Setelah proyek selesai, buka **SQL Editor** > **New query**.
3. Salin isi file `supabase-setup.sql`, tempelkan ke editor, lalu tekan **Run**.
4. Buka **Project Settings** > **API** (atau bagian API Keys). Catat **Project URL** dan **service_role/secret key**. Jangan bagikan key ini dan jangan memasukkannya ke kode frontend atau repository GitHub.

### 2. Unggah source code ke GitHub
1. Buat repository baru bernama `vii-kelas-aktif` di https://github.com/new.
2. Ekstrak ZIP ini di HP atau di Termux.
3. Unggah semua file dan folder di dalam `website-kelas-neon-online` ke root repository GitHub (termasuk `server.js`, `package.json`, `public/`, dan `supabase-setup.sql`). Jangan unggah `.env` berisi secret.

Alternatif lewat Termux, dari folder project (setelah repo GitHub dibuat):
```bash
pkg install git -y
git init
git add .
git commit -m "Deploy VII KELAS AKTIF"
git branch -M main
git remote add origin https://github.com/USERNAME/vii-kelas-aktif.git
git push -u origin main
```
GitHub mungkin meminta autentikasi/token saat `git push`; buat token sendiri di pengaturan GitHub, jangan kirim token ke siapa pun.

### 3. Deploy ke Vercel
1. Buka https://vercel.com/new lalu masuk dengan GitHub.
2. Pilih **Import** pada repository `vii-kelas-aktif`.
3. Framework preset bisa **Other**. Jangan mengisi output directory `public`; biarkan pengaturan otomatis/default.
4. Sebelum menekan **Deploy**, buka **Environment Variables** dan tambahkan:
   - `SUPABASE_URL` = Project URL dari Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = service role/secret key dari Supabase
   - `SUPABASE_BUCKET` = `class-assets`
5. Tekan **Deploy**. Tunggu hingga Vercel memberikan URL `https://....vercel.app`.

Jika sudah terlanjur deploy sebelum menambahkan environment variables, buka Vercel > Project > Settings > Environment Variables, tambahkan tiga variabel tadi, lalu buka Deployments dan lakukan **Redeploy**.

## Catatan penting
- Saat variabel Supabase tersedia, API menggunakan Supabase untuk penyimpanan permanen. Tanpa variabel itu, aplikasi berjalan dalam mode lokal (file JSON), yang tidak cocok untuk data permanen di Vercel.
- Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di `public/app.js`, HTML, atau repository GitHub.
- Bucket `class-assets` dibuat publik supaya foto dan musik bisa ditampilkan tanpa login. Jangan unggah file pribadi/sensitif.
- Website ini belum memiliki login/otorisasi. Siapa pun yang mengetahui alamat website dapat mengubah/menghapus data. Untuk penggunaan publik, tambahkan autentikasi dan aturan akses sebelum membagikan URL secara luas.
- File musik/foto dibatasi maksimal 15 MB per file. Untuk audio besar, pertimbangkan kompresi.
- Browser HP biasanya memblokir autoplay bersuara sampai pengguna menekan tombol play sekali.

## Jalankan lokal (Termux/komputer)
```bash
npm install
npm start
```
Buka http://127.0.0.1:3000. Untuk mode Supabase lokal, isi environment variables sesuai `.env.example` (jangan commit secret).
