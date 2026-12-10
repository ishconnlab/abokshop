# Deployment

The Vercel project serves the Vite frontend. The Render web service runs the
Express API, MongoDB persistence, and WebSocket endpoint.

## Render

Create a web service from this repository using the included `render.yaml`.
Its build command runs `npm ci --include=dev && npm run build`.
Configure these values in the Render service environment:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | MongoDB Atlas connection string; allow Render's outbound IPs or use Atlas network access appropriate for your plan |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key (recommended) |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (server-side only) |
| `CLOUDINARY_UPLOAD_PRESET` | Optional alternative to the API key/secret pair |
| `PUBLIC_STORE_URL` | `https://aboki.ishconnect.rw` |
| `CORS_ORIGINS` | `https://aboki.ishconnect.rw` (add any custom storefront origin, comma-separated) |

Set either the Cloudinary API key and secret together or an upload preset.
MongoDB and Cloudinary are required for production operation. Render supplies
`PORT` automatically. The configured health-check URL is `/api/health`.

## Vercel

Import the same repository as a Vercel project. The included `vercel.json`
builds `dist` and falls back to `index.html` for client-side route refreshes.
Set this environment variable for Production (and Preview if previews should
use the same API):

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://abokshop.onrender.com` (no path or trailing slash) |

Redeploy Vercel after changing this variable. The browser uses this origin for
Axios API requests and the WebSocket connection. Do not put MongoDB or
Cloudinary secrets in Vercel.

If you use a custom Vercel domain, add that exact origin to Render's
`CORS_ORIGINS` and redeploy Render. Check
`https://abokshop.onrender.com/api/health`; a production deployment
should report `ok: true`, `databaseEngine: "mongodb"`, `mongoConnected: true`,
and `cloudinaryConfigured: true`.

Keep the Render service to one instance: authentication sessions and live
WebSocket broadcasts currently use process memory and are not shared across
multiple instances. MongoDB data remains persistent across restarts.
