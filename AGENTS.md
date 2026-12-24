<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Kode tanpa komentar

Jangan menulis komentar di kode. Penjelasan ditulis di berkas .md. Baca `docs/ATURAN-KODE.md`, dan sebelum commit jalankan `node skrip/pindah-komentar.mjs --cek`.

## Prisma Client tidak ada di git

`src/prisma-klien` dibangkitkan dari `prisma/schema.prisma`. Di checkout baru, sesudah pindah cabang, dan sesudah menggabungkan cabang, jalankan `npm run siapkan` sebelum `npx tsc` atau `npx tsx`. Jangan meng-commit folder itu.
