// Vercel girişi: /api/* istekleri, yerelde de çalışan aynı Express
// uygulamasına gider (backend/app.ts). Ekranları (frontend/) Vercel sunar.
export { default } from '../backend/dist/vercel.js';
