# Pasang konektor Google Sheets

1. Buka [script.google.com](https://script.google.com/) dengan akun Google yang akan memiliki spreadsheet, lalu buat project baru.
2. Buka `Code.gs` di folder ini, salin semua isinya ke editor Apps Script.
3. Di baris awal, ganti nilai `ACCESS_KEY` dengan kunci rahasia acak minimal 32 karakter. Simpan kunci itu untuk ditempel ke Settings website.
4. Klik **Deploy → New deployment → Web app**. Pilih **Execute as: Me** dan **Who has access: Anyone**. Klik Deploy dan setujui izin Google saat diminta.
5. Salin URL Web App yang berakhiran `/exec`.
6. Buka website → **Settings → Google Sheets**. Tempel URL `/exec` dan `ACCESS_KEY` yang sama.
7. Klik **Hubungkan & Impor Data Lokal**. Jika script belum punya spreadsheet, ia membuat `Daily Reports` di Google Drive akun tadi dan mengisi tabnya dari data lokal aplikasi.

Gunakan **Ambil dari Sheet** setelah mengubah sel langsung di spreadsheet. Aplikasi mengirim perubahan ke Google Sheets otomatis setelah data berubah. Browser tetap menyimpan backup lokal.

Jangan bagikan URL Web App dan `ACCESS_KEY`; endpoint menerima permintaan publik agar website statis bisa mengaksesnya. Jika akun Google Workspace menonaktifkan deployment dengan akses **Anyone**, admin Workspace perlu mengizinkannya atau gunakan akun Google personal.
