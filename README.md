# BestWay

Review partai catur (`/`) dan latihan opening, middlegame, endgame (`/learn`), dengan Next.js, TypeScript, dan Tailwind CSS.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # logika skor, klasifikasi, timeline
npm run typecheck
npm run build      # situs statis di out/
```

## Pintasan

| Tombol | Aksi |
|---|---|
| `←` / `→` | Langkah sebelumnya / berikutnya |
| `Home` / `End` | Awal / akhir partai |
| `Space` | Putar / jeda |
| `F` | Balik papan |
| `Esc` | Keluar dari Show Best Move / Retry |

## Struktur

- `src/lib/review/`: logika murni tanpa React (tipe, skor, klasifikasi, timeline, komentar pelatih)
- `src/hooks/useGameReview.ts`: seluruh state dan aksi layar review
- `src/components/review/`: komponen tampilan; pintu masuknya `GameReview.tsx`
- `src/lib/learn/`, `src/hooks/useLesson.ts`, `src/components/learn/`: fitur latihan
- `src/data/`: materi latihan, partai contoh dan rekaman analisis Stockfish
- `src/app/globals.css`: design token (warna klasifikasi, panah, papan, tema)

## Latihan (Learn)

Semua materi ada di `src/data/lessons.ts`; menambah lesson cukup di file itu. Ada dua jenis latihan:

- `line`: urutan langkah tetap dalam notasi SAN, dipakai untuk opening dan puzzle. Langkah lawan dimainkan otomatis.
- `play`: dimainkan melawan Stockfish sampai `mate`, `promote`, atau `draw`. Langkah yang menghilangkan hasil itu bisa ditarik kembali.

`npm test` memeriksa bahwa semua langkah legal, tetapi tidak menilai apakah solusinya yang terbaik. Cek puzzle baru dengan engine.
Progres disimpan di `localStorage`.

## Publikasi ke GitHub Pages

Sekali saja: di repo GitHub, buka **Settings > Pages**, lalu pilih **Source: GitHub Actions**.
Setelah itu setiap push ke `main` menjalankan tes, build, dan publikasi lewat `.github/workflows/pages.yml`.

File di `public/` harus dipanggil lewat `asset("/...")` dari `src/lib/asset.ts`, karena situs berada di subfolder nama repo.

## Import partai

Klik **Import PGN**, tempel PGN (atau pilih/seret file `.pgn`), pilih sisi Anda, lalu **Analyze Game**.
File berisi banyak partai didukung. Partai harus dimulai dari posisi awal standar (bukan Chess960).
Semua analisis berjalan di browser; partai tidak dikirim ke server. Partai terakhir disimpan di `localStorage`.

## Engine

UI hanya mengenal antarmuka `AnalysisEngine` di `src/lib/review/types.ts`. Ada dua implementasi:

- `stockfishEngine.ts`: Stockfish 19 lite (WASM) di beberapa Web Worker. Kedalaman dan batas waktu diatur lewat argumen `createStockfishEngine`.
- `recordedEngine.ts`: memutar ulang analisis tersimpan, untuk partai contoh dan partai yang dimuat ulang.

## Catatan perhitungan

- Akurasi per langkah dan peluang menang memakai rumus publik Lichess. Batas klasifikasi ada di `THRESHOLDS` (`classify.ts`). Hasilnya tidak akan identik dengan Chess.com, yang rumusnya tidak dipublikasikan.
- "Game rating" hanya perkiraan kasar dari akurasi.

## Kredit dan lisensi

- Stockfish.js 19 (`public/stockfish/`): GPL-3.0, sumber di https://github.com/nmrugg/stockfish.js. Pertahankan `Copying.txt` saat mendistribusikan aplikasi.
- Nama pembukaan (`src/data/openings.json`): lichess-org/chess-openings, CC0.
- Gambar bidak: Colin M.L. Burnett (Cburnett), CC BY-SA 3.0.
