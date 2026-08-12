import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import fs from 'fs';
import { pathToFileURL } from 'url';

export default defineConfig(() => {
  return {
    plugins: [
      react(), 
      tailwindcss(),
      {
        name: 'api-server',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url && req.url.startsWith('/api/')) {
              // Parse route path
              const url = new URL(req.url, 'http://localhost');
              const apiPath = url.pathname.replace(/^\/api\//, ''); // e.g. "briefing" or "chat" or "quiz"
              
              const filePaths = [
                path.resolve(__dirname, 'api', `${apiPath}.js`),
                path.resolve(__dirname, 'api', `${apiPath}.ts`)
              ];
              
              let foundFile = null;
              for (const fp of filePaths) {
                if (fs.existsSync(fp)) {
                  foundFile = fp;
                  break;
                }
              }
              
              if (!foundFile) {
                res.statusCode = 404;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: `API route /api/${apiPath} not found` }));
                return;
              }

              // Read request body for POST/PUT requests
              let body = {};
              if (req.method === 'POST' || req.method === 'PUT') {
                try {
                  const buffers = [];
                  for await (const chunk of req) {
                    buffers.push(chunk);
                  }
                  const rawBody = Buffer.concat(buffers).toString();
                  if (rawBody) {
                    body = JSON.parse(rawBody);
                  }
                } catch (e) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'Invalid JSON request body' }));
                  return;
                }
              }

              // Mock request/response objects for the Vercel handler
              const mockReq = {
                method: req.method,
                headers: req.headers,
                body,
                query: Object.fromEntries(url.searchParams)
              };

              const mockRes = {
                statusCode: 200,
                headers: {} as Record<string, any>,
                status(code: number) {
                  this.statusCode = code;
                  return this;
                },
                setHeader(name, value) {
                  this.headers[name] = value;
                  return this;
                },
                json(data) {
                  res.statusCode = this.statusCode;
                  res.setHeader('Content-Type', 'application/json');
                  for (const [k, v] of Object.entries(this.headers)) {
                    res.setHeader(k, v as any);
                  }
                  res.end(JSON.stringify(data));
                }
              };

              try {
                // Dynamically import the API handler with cache busting for dev reload
                const fileUrl = pathToFileURL(foundFile).href;
                const module = await import(`${fileUrl}?t=${Date.now()}`);
                const handler = module.default;
                await handler(mockReq, mockRes);
              } catch (err) {
                console.error(`Error in API route /api/${apiPath}:`, err);
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
              }
              return;
            }
            next();
          });
        }
      }
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(process.env.GEMINI_API_KEY),
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
