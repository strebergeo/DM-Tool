import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const root = import.meta.dirname;

// Ersetzt '/src/assets/images/xyz.jpg' im Code durch eingebettete (verkleinerte) Bilder
function inlineImages(): Plugin {
  return {
    name: 'inline-images',
    enforce: 'pre',
    transform(code, id) {
      if (!/src[\\/](data|components)[\\/].*\.tsx?$/.test(id)) return null;
      const re = /'\/src\/assets\/images\/([\w.-]+\.jpg)'/g;
      const imports: string[] = [];
      let n = 0;
      const out = code.replace(re, (_m, file) => {
        const name = `__img${n++}`;
        imports.push(`import ${name} from ${JSON.stringify(path.join(root, '.single-assets', file))};`);
        return name;
      });
      return n ? { code: imports.join('\n') + '\n' + out, map: null } : null;
    },
  };
}

// Favicon/Apple-Icon einbetten statt auf "/icon.svg" zu zeigen (funktioniert sonst nicht per Doppelklick)
function inlineIcons(): Plugin {
  return {
    name: 'inline-icons',
    transformIndexHtml(html) {
      const svg = fs.readFileSync(path.join(root, 'public/icon.svg')).toString('base64');
      const png = fs.readFileSync(path.join(root, 'public/apple-touch-icon.png')).toString('base64');
      return html
        .replace('href="/icon.svg"', `href="data:image/svg+xml;base64,${svg}"`)
        .replace('href="/apple-touch-icon.png"', `href="data:image/png;base64,${png}"`);
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  define: { __BUILD_ID__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  plugins: [inlineImages(), react(), tailwindcss(), inlineIcons(), viteSingleFile()],
  resolve: {
    alias: {
      '@': root,
      'virtual:pwa-register': path.join(root, '.single-stubs/pwa-register.ts'),
    },
  },
  build: {
    outDir: 'dist-single',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
});
