# FIC CCCP — Render & Vercel Deployment Guide

## 1. Deploy Backend API on Render
1. Go to [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Blueprint** (or **Web Service**).
2. Connect your GitHub repo: `FICproject/FIC-Complete-Car-Care`.
3. Render automatically detects `render.yaml`, or use these settings manually:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start --workspace=apps/api`
4. Add Environment Variables in Render:
   - `MONGO_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: A secure random string
   - `NODE_ENV`: `production`
5. Click **Deploy** and copy your live API URL (e.g., `https://fic-cccp-api.onrender.com`).

---

## 2. Deploy Frontend Websites on Vercel
Update the `destination` URL in `vercel.json` with your live Render API URL:
```json
"destination": "https://YOUR-RENDER-API-URL.onrender.com/api/$1"
```

Create Vercel projects for any/all portals from the same GitHub repo:

| Portal | Build Command | Output Directory |
|---|---|---|
| **Customer** | `npm run build --workspace=websites/customer` | `websites/customer/dist` |
| **Franchise Owner** | `npm run build --workspace=websites/franchise_owner` | `websites/franchise_owner/dist` |
| **Technician** | `npm run build --workspace=websites/technician` | `websites/technician/dist` |
| **Admin & Supervisors** | `npm run build --workspace=websites/admin` | `websites/admin/dist` |

Add `VITE_API_URL` (optional) = `https://YOUR-RENDER-API-URL.onrender.com/api/v1` in each Vercel project's Environment Variables.
