import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function serveAndCopyMediaPipeWasm() {
  const wasmSrc = path.resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
  return {
    name: 'mediapipe-wasm-assets',
    configureServer(server: { middlewares: { use: (path: string, handler: (req: any, res: any, next: () => void) => void) => void } }) {
      server.middlewares.use('/mediapipe/wasm', (req, res, next) => {
        const cleanUrl = (req.url || '/').split('?')[0].replace(/^\/+/, '');
        const filePath = path.join(wasmSrc, cleanUrl);
        if (!filePath.startsWith(wasmSrc) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          next();
          return;
        }
        if (filePath.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
        } else if (filePath.endsWith('.js')) {
          res.setHeader('Content-Type', 'application/javascript');
        }
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle(error?: Error) {
      if (error) return;
      const distWasm = path.resolve(__dirname, 'dist/mediapipe/wasm');
      if (fs.existsSync(wasmSrc)) {
        fs.mkdirSync(distWasm, {recursive: true});
        fs.cpSync(wasmSrc, distWasm, {recursive: true, force: true});
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      serveAndCopyMediaPipeWasm(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
