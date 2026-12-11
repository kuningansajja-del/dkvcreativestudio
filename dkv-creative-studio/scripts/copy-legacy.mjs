import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
const legacyFiles = [
  'legacy.html',
  'app.js',
  'styles.css',
  'product-studio.js',
  'creative-ecosystem.js',
  'studio-hero.jpg',
  'product-skincare.jpg',
  'product-food.jpg',
  'product-fashion.jpg',
];

await mkdir(output, { recursive: true });
for (const file of legacyFiles) {
  await copyFile(resolve(root, file), resolve(output, file));
}
console.log(`Copied ${legacyFiles.length} legacy preview assets into dist/ (separate from the React app).`);
