import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function localApiPlugin() {
  return {
    name: 'local-api-wishes',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      if (env.MONGODB_URI && !process.env.MONGODB_URI) {
        process.env.MONGODB_URI = env.MONGODB_URI;
      }
      if (env.ADMIN_SECRET && !process.env.ADMIN_SECRET) {
        process.env.ADMIN_SECRET = env.ADMIN_SECRET;
      }

      server.middlewares.use('/api/wishes', async (req, res, next) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          req.query = Object.fromEntries(url.searchParams.entries());

          if (req.method === 'POST' || req.method === 'PATCH') {
            req.body = await new Promise((resolve) => {
              let data = '';
              req.on('data', (chunk) => {
                data += chunk;
              });
              req.on('end', () => resolve(data));
            });
          }

          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (payload) => {
            if (!res.headersSent) {
              res.setHeader('Content-Type', 'application/json');
            }
            res.end(JSON.stringify(payload));
            return res;
          };

          const apiPath = pathToFileURL(path.resolve(process.cwd(), 'api/wishes.js')).href;
          const { default: handler } = await import(apiPath);
          await handler(req, res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
});
