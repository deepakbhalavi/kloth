// Generates neutral placeholder SVG product images into public/products.
// Run: node scripts/generate-placeholders.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const shapes = {
  tee: 'M150 90 L210 70 Q250 100 290 70 L350 90 L410 150 L370 190 L340 170 L340 400 L160 400 L160 170 L130 190 L90 150 Z',
  shirt: 'M150 85 L215 65 L250 110 L285 65 L350 85 L410 160 L370 195 L340 175 L340 410 L160 410 L160 175 L130 195 L90 160 Z M250 110 L250 410',
  hoodie: 'M160 100 Q200 50 250 55 Q300 50 340 100 L400 140 L420 330 L380 335 L360 200 L350 410 L150 410 L140 200 L120 335 L80 330 L100 140 Z',
  pants: 'M170 70 L330 70 L350 420 L275 420 L250 170 L225 420 L150 420 Z',
  dress: 'M200 70 L300 70 L310 150 L380 420 L120 420 L190 150 Z',
  jacket: 'M150 85 L215 60 L250 140 L285 60 L350 85 L410 170 L400 400 L360 400 L350 200 L345 410 L155 410 L150 200 L140 400 L100 400 L90 170 Z',
};

const items = [
  ['p1', 'tee', '#e7e5e4', '#a8a29e'],
  ['p2', 'shirt', '#f1f5f9', '#94a3b8'],
  ['p3', 'pants', '#e5e7eb', '#6b7280'],
  ['p4', 'jacket', '#ece8e1', '#857f76'],
  ['p5', 'dress', '#f5f0eb', '#b5a899'],
  ['p6', 'tee', '#f4f4f5', '#3f3f46'],
  ['p7', 'shirt', '#efeae4', '#c2b6a6'],
  ['p8', 'pants', '#eeeeee', '#9e9e9e'],
  ['p9', 'tee', '#e9eef0', '#7d8b91'],
  ['p10', 'hoodie', '#ebebeb', '#555555'],
  ['p11', 'dress', '#f3f3f1', '#7a7a74'],
  ['p12', 'tee', '#f2efe9', '#d6d0c4'],
];

mkdirSync('public/products', { recursive: true });
for (const [id, shape, bg, fg] of items) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
<rect width="500" height="500" fill="${bg}"/>
<path d="${shapes[shape]}" fill="${fg}" stroke="${fg}" stroke-width="2" stroke-linejoin="round" fill-opacity="0.85"/>
</svg>`;
  writeFileSync(`public/products/${id}.svg`, svg);
}
console.log('Generated', items.length, 'placeholders');
