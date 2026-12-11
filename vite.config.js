import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: runs the map tool's serverless functions (api/map-*.js) inside the
// Vite dev server, so the tool can be tested locally without the Vercel CLI.
// Other /api routes (audit, contact) are deliberately NOT served here, so a
// local test can never send real audit or contact emails.
function devMapApi(env) {
  return {
    name: 'dev-map-api',
    apply: 'serve',
    configureServer(server) {
      for (const [k, v] of Object.entries(env)) if (!(k in process.env)) process.env[k] = v;
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const m = url.pathname.match(/^\/api\/(map-[a-z-]+)$/);
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const raw = Buffer.concat(chunks).toString('utf8');
          req.rawBody = raw;
          req.query = Object.fromEntries(url.searchParams);
          try { req.body = raw && /json/.test(req.headers['content-type'] || '') ? JSON.parse(raw) : {}; } catch { req.body = {}; }
          res.status = (code) => { res.statusCode = code; return res; };
          res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); return res; };
          await mod.default(req, res);
        } catch (err) {
          console.error(err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'dev server error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), devMapApi(loadEnv(mode, process.cwd(), ''))],
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 3000,
  },
}));
