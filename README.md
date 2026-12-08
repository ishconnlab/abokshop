# aBOKI' Shop

Full-stack storefront with a React/Vite frontend, Express API, MongoDB
persistence, Axios HTTP requests, and WebSocket updates.

## Local development

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` if you want to use MongoDB locally. Without it, the API
   uses its local development store.
3. Run `npm install` and then `npm run dev`.
4. Open `http://localhost:3000`. The API health endpoint is
   `http://localhost:3000/api/health`.

## Production deployment

- **Render** runs the Express API, WebSocket server, and built frontend.
- **Vercel** serves the frontend as a static SPA. Its fallback rewrite supports
  refreshing client-side routes.
- Set Vercel's `VITE_API_BASE_URL` to the Render service origin. Configure
  `MONGODB_URI`, Cloudinary, `PUBLIC_STORE_URL`, and `CORS_ORIGINS` in Render.
- Keep secrets such as the MongoDB URI and Cloudinary credentials on Render;
  they do not belong in Vercel's frontend environment.
- Production requires MongoDB and Cloudinary to be configured. Render's
  `/api/health` endpoint reports the active database and Cloudinary readiness.
- Keep the Render service at one instance while sessions and live broadcasts
  remain process-local.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full environment-variable list
and deployment steps.
