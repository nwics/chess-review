# BestWay: Game Review

Layar review catur dengan Next.js, TypeScript, dan Tailwind CSS.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # logika skor, klasifikasi, timeline
npm run typecheck
npm run build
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
- `src/data/`: partai contoh dan rekaman analisis Stockfish
- `src/app/globals.css`: design token (warna klasifikasi, panah, papan, tema)

## Menghubungkan Stockfish

UI hanya mengenal satu antarmuka, `AnalysisEngine` di `src/lib/review/types.ts`:

```ts
interface AnalysisEngine {
  name: string;
  evaluate(fen: string, signal?: AbortSignal): Promise<PositionEval>;
}
```

Buat implementasi yang mengirim perintah UCI ke Web Worker, lalu berikan ke
`<GameReview game={...} engine={...} />` sebagai pengganti `createMockEngine`.
Hal yang perlu diperhatikan:

- Pakai `MultiPV 2`. Baris kedua dibutuhkan untuk mengenali langkah Great dan Brilliant.
- UCI memberi skor dari sudut pandang pihak yang jalan. Balik tandanya saat giliran Hitam, karena semua `Score` memakai sudut pandang Putih.
- `threat` opsional: evaluasi FEN yang sama dengan giliran ditukar (jangan lakukan saat raja sedang diskak), lalu ambil langkah pertamanya.
- Buat objek engine di luar komponen atau dengan `useMemo`. Engine baru berarti analisis diulang.

## Catatan perhitungan

- Akurasi per langkah dan peluang menang memakai rumus publik Lichess. Batas klasifikasi ada di `THRESHOLDS` (`classify.ts`). Hasilnya tidak akan identik dengan Chess.com, yang rumusnya tidak dipublikasikan.
- "Game rating" hanya perkiraan kasar dari akurasi.

## Kredit

Gambar bidak: Colin M.L. Burnett (Cburnett), CC BY-SA 3.0.
