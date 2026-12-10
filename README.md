# aBOKI' Shop

Full-stack storefront with a React/Vite frontend, Express API, MongoDB
persistence, Axios HTTP requests, and WebSocket updates.

## Start the app

1. Copy `.env.example` to `.env`.
2. Run `npm ci` and then `npm run dev`.
3. API and WebSocket requests default to the live Render service. The live
   storefront is [https://aboki.ishconnect.rw](https://aboki.ishconnect.rw);
   API health is available at
   [https://abokshop.onrender.com/api/health](https://abokshop.onrender.com/api/health).

## Production deployment

- **Render** runs the Express API, WebSocket server, and built frontend.
- **Vercel** serves the frontend as a static SPA. Its fallback rewrite supports
  refreshing client-side routes.
- Set Vercel's `VITE_API_BASE_URL` to `https://abokshop.onrender.com`. Configure
  `MONGODB_URI`, Cloudinary, `PUBLIC_STORE_URL`, and `CORS_ORIGINS` in Render.
- Keep secrets such as the MongoDB URI and Cloudinary credentials on Render;
  they do not belong in Vercel's frontend environment.
- Production requires MongoDB and Cloudinary to be configured. Render's
  `/api/health` endpoint reports the active database and Cloudinary readiness.
- Keep the Render service at one instance while sessions and live broadcasts
  remain process-local.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full environment-variable list
and deployment steps.
