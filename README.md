# Weather Pal — TheHeatAndHabit

South African weather check-in app that turns live forecasts into caring, multilingual check-up links for loved ones.

**Live app:** https://theheatandhabit-hub.pages.dev/

## Folder Structure

- `frontend/` — HTML, CSS, and React UI (`index.html`, `public/`, `src/styles/`, `src/pages/`, `src/components/`, `src/data/`, `src/services/`)
- `backend/` — Shared API route logic (`routes/aiMessage.js`, `routes/translate.js`, `routes/weather.js`), standalone Node server (`server.js`), and Supabase SQL schema (`supabase/schema.sql`)
- `functions/` — Cloudflare Pages Functions (`functions/api/ai-message.js`, `functions/api/translate.js`, `functions/api/weather.js`)
- `climate_cooling_hub/` — Python CLI & climate cooling exercises

## Deploy Free on Cloudflare Pages (`main` branch)

1. Push this project to the `main` branch of `https://github.com/Basetsana-in-tech/TheHeatAndHabit_Hub.git`.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select `TheHeatAndHabit_Hub` (`main` branch).
3. Build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add Environment Variables (encrypted on Cloudflare):
   - `GEMINI_API_KEY` *(server-only)*
   - `GOOGLE_TRANSLATE_API_KEY` *(server-only)*
   - `VITE_SUPABASE_URL` *(optional, for 48h anonymous hug receipts)*
   - `VITE_SUPABASE_ANON_KEY` *(optional, for 48h anonymous hug receipts)*

## Local Development

```bash
npm install
npm run dev        # Frontend Vite dev server (http://localhost:5173)
npm run dev:api    # Optional local Node API server (http://localhost:3001)
```
