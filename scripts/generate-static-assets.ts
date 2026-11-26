import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { siteConfig } from '../src/config/site';

function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const combined = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function createSolidIconPng(size: number, maskable: boolean): Buffer {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const pad = maskable ? Math.floor(size * 0.2) : Math.floor(size * 0.12);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Clean orange rounded glyph on white or full-bleed orange for maskable
      const inSafeBox =
        x >= pad && x < size - pad && y >= pad && y < size - pad;
      const inKeycap =
        inSafeBox &&
        Math.abs(x - cx) < size * 0.26 &&
        Math.abs(y - cy) < size * 0.22;
      const isTStem =
        inSafeBox &&
        ((Math.abs(y - (cy - size * 0.08)) < size * 0.045 &&
          Math.abs(x - cx) < size * 0.14) ||
          (Math.abs(x - cx) < size * 0.045 &&
            y >= cy - size * 0.08 &&
            y <= cy + size * 0.12));

      if (maskable) {
        if (isTStem) {
          raw[idx] = 255;
          raw[idx + 1] = 122;
          raw[idx + 2] = 26;
          raw[idx + 3] = 255;
        } else if (inKeycap) {
          raw[idx] = 255;
          raw[idx + 1] = 255;
          raw[idx + 2] = 255;
          raw[idx + 3] = 255;
        } else {
          raw[idx] = 255;
          raw[idx + 1] = 122;
          raw[idx + 2] = 26;
          raw[idx + 3] = 255;
        }
      } else {
        if (isTStem) {
          raw[idx] = 255;
          raw[idx + 1] = 255;
          raw[idx + 2] = 255;
          raw[idx + 3] = 255;
        } else {
          raw[idx] = 255;
          raw[idx + 1] = 122;
          raw[idx + 2] = 26;
          raw[idx + 3] = 255;
        }
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createOgPlaceholderPng(): Buffer {
  const width = 1200;
  const height = 630;
  const raw = Buffer.alloc((width * 4 + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    const isTopBar = y < 14;
    const isBorderBox =
      xInRange(80, width - 80) && (y === 80 || y === height - 80);

    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      const inStripe = ((x + y) % 24) === 0;
      const inBadge =
        x >= 520 && x <= 680 && y >= 210 && y <= 370;
      const inT =
        (x >= 550 && x <= 650 && y >= 245 && y <= 272) ||
        (x >= 586 && x <= 614 && y >= 245 && y <= 340);

      if (isTopBar) {
        raw[idx] = 255;
        raw[idx + 1] = 122;
        raw[idx + 2] = 26;
        raw[idx + 3] = 255;
      } else if (inT) {
        raw[idx] = 255;
        raw[idx + 1] = 255;
        raw[idx + 2] = 255;
        raw[idx + 3] = 255;
      } else if (inBadge) {
        raw[idx] = 255;
        raw[idx + 1] = 122;
        raw[idx + 2] = 26;
        raw[idx + 3] = 255;
      } else if (isBorderBox || ((x === 80 || x === width - 80) && y >= 80 && y <= height - 80)) {
        raw[idx] = 239;
        raw[idx + 1] = 231;
        raw[idx + 2] = 224;
        raw[idx + 3] = 255;
      } else if (inStripe) {
        raw[idx] = 255;
        raw[idx + 1] = 243;
        raw[idx + 2] = 234;
        raw[idx + 3] = 255;
      } else {
        raw[idx] = 255;
        raw[idx + 1] = 255;
        raw[idx + 2] = 255;
        raw[idx + 3] = 255;
      }
    }
  }

  function xInRange(_a: number, _b: number): boolean {
    return true;
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const compressed = zlib.deflateSync(raw);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  // 1. CNAME from src/config/site.ts
  fs.writeFileSync(path.join(publicDir, 'CNAME'), `${siteConfig.domain}\n`, 'utf-8');

  // 2. robots.txt
  const robots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /dashboard/',
    'Disallow: /profile/',
    `Sitemap: ${siteConfig.url}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robots, 'utf-8');

  // 3. sitemap.xml
  const staticRoutes = [
    '/',
    '/test/',
    '/lessons/',
    '/texts/',
    '/ai/',
    '/games/',
    '/race/',
    '/leaderboard/',
    '/about/',
    '/faq/',
    '/privacy/',
    '/terms/',
    '/contact/',
  ];
  const lessonRoutes = Array.from({ length: 100 }, (_, idx) => `/lessons/${idx + 1}/`);
  const allRoutes = [...staticRoutes, ...lessonRoutes];
  const today = new Date().toISOString().split('T')[0];

  const sitemapEntries = allRoutes
    .map(
      (route) => `  <url>
    <loc>${siteConfig.url}${route}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route === '/' || route === '/test/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${route === '/' ? '1.0' : route === '/test/' ? '0.9' : '0.7'}</priority>
  </url>`
    )
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemap, 'utf-8');

  // 4. public/404.html fallback for GitHub Pages
  const html404 = `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>صفحه پیدا نشد (۴۰۴) | تایپلی</title>
    <style>
      body { font-family: Tahoma, system-ui, sans-serif; background: #FAFAF9; color: #1C1917; margin: 0; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
      .card { max-width: 440px; width: 100%; background: #FFFFFF; border: 1px solid #EFE7E0; border-radius: 20px; padding: 32px; text-align: center; box-shadow: 0 8px 24px rgba(28,25,23,0.06); }
      h1 { font-size: 24px; margin: 0 0 12px; }
      p { color: #78716C; line-height: 1.7; margin: 0 0 24px; }
      a { display: inline-block; background: #FF7A1A; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; }
      a:hover { background: #E8650B; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>صفحه مورد نظر پیدا نشد (۴۰۴)</h1>
      <p>نشانی واردشده وجود ندارد یا به مسیر دیگری منتقل شده است.</p>
      <a href="/">بازگشت به تایپلی</a>
    </main>
  </body>
</html>
`;
  fs.writeFileSync(path.join(publicDir, '404.html'), html404, 'utf-8');

  // 5. PWA & OG PNG assets (create if missing)
  const iconTargets: Array<{ file: string; gen: () => Buffer }> = [
    { file: 'pwa-192x192.png', gen: () => createSolidIconPng(192, false) },
    { file: 'pwa-512x512.png', gen: () => createSolidIconPng(512, false) },
    { file: 'pwa-maskable-512x512.png', gen: () => createSolidIconPng(512, true) },
    { file: 'apple-touch-icon.png', gen: () => createSolidIconPng(180, false) },
    { file: 'og.png', gen: () => createOgPlaceholderPng() },
  ];

  for (const target of iconTargets) {
    const outPath = path.join(publicDir, target.file);
    if (!fs.existsSync(outPath)) {
      fs.writeFileSync(outPath, target.gen());
    }
  }

  console.log('Generated CNAME, robots.txt, sitemap.xml, 404.html, and PNG icons.');
}

main();
