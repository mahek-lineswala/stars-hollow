import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cpSync, existsSync } from 'node:fs';

// `npm run build` produces dist/index.html: one self-contained file you can double-click.
// The songs (and the title font) are too big to inline, so they're copied next to it as
// dist/songs/ and dist/fonts/. That's what makes them load on Vercel, which serves dist/.
const copyFolders = dirs => ({
  name: 'copy-folders', apply: 'build',
  closeBundle() { for (const d of dirs) if (existsSync(d)) cpSync(d, `dist/${d}`, { recursive: true }); },
});

export default defineConfig({ plugins: [viteSingleFile(), copyFolders(['songs', 'fonts'])], build: { target: 'es2022', assetsInlineLimit: 100000000 } });
