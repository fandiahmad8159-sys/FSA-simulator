# Simulator FSM: DFA & NFA

Aplikasi web interaktif untuk mensimulasikan *Finite State Machine* (DFA, NFA, dan ε-NFA) langkah demi langkah. Proyek ini merupakan tugas mata kuliah **Teori Bahasa dan Otomata**, yaitu clone dari [FSM Simulator](https://ivanzuzak.info/noam/webapps/fsm_simulator/).

**Demo online:** `https://USERNAME.github.io/NAMA-REPO/` (ganti dengan tautan GitHub Pages Anda)

## Fitur

- **Panel definisi mesin**: tulis himpunan state, state awal, state akhir, alfabet, dan transisi dalam bentuk teks. Tersedia tiga contoh siap pakai (DFA, NFA, ε-NFA).
- **Diagram graf interaktif**: state berupa lingkaran, state akhir berlingkaran ganda, dan state awal ditandai panah masuk. Transisi digambar sebagai panah berlabel simbol input (termasuk self-loop). Node dapat diseret.
- **Simulator string uji**:
  - Tombol **Mulai / Reset**, **Langkah Maju**, **Langkah Mundur**, dan **Jalankan Semua**.
  - State aktif disorot kuning, transisi yang baru dipakai berwarna oranye.
  - Di akhir string tampil status **DITERIMA (ACCEPTED)** (hijau) atau **DITOLAK (REJECTED)** (merah).
  - Pita input dan riwayat langkah ditampilkan selama simulasi.
- Deteksi otomatis jenis mesin (DFA, DFA parsial, NFA, atau ε-NFA) dan pesan kesalahan per baris.

## Format input

```
state: q0,q1,q2
awal: q0
akhir: q2
alfabet: a,b
transisi:
q0,a -> q1
q0,b -> q0
q1,a -> q1
q1,b -> q2
q2,a -> q1
q2,b -> q0
```

- Satu transisi per baris dengan format `asal,simbol -> tujuan`.
- Untuk NFA, tulis beberapa tujuan (`q0,a -> q0,q1`) atau ulangi baris dengan asal dan simbol yang sama.
- Transisi epsilon ditulis `eps` atau `epsilon`.
- Karakter setelah `#` dianggap komentar.
- Kata kunci bahasa Inggris (`states`, `start`, `final`, `alphabet`, `transitions`) juga diterima.
- Setiap karakter pada string uji dianggap satu simbol.

## Struktur proyek

```
.
├── index.html   # struktur halaman
├── style.css    # tampilan
├── script.js    # parser, simulasi, dan penggambaran diagram
└── README.md
```

## Menjalankan secara lokal

Tidak perlu instalasi. Buka `index.html` di browser, atau jalankan server sederhana:

```bash
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

## Deploy ke GitHub Pages

1. Buat repositori baru di GitHub dan unggah keempat file di atas ke root repositori.
2. Buka **Settings → Pages**.
3. Pada **Source**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu satu sampai dua menit, lalu aplikasi dapat diakses di `https://USERNAME.github.io/NAMA-REPO/`.

Untuk Netlify atau Vercel, impor repositori yang sama tanpa perintah build dan dengan direktori publikasi di root.

## Teknologi

HTML, CSS, dan JavaScript murni (tanpa framework atau pustaka eksternal). Diagram digambar dengan SVG.
