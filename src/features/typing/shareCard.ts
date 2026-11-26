import type { Locale } from '@/lib/supabase/types';
import { siteConfig } from '@/config/site';

export interface ShareCardPayload {
  stars: number;
  netWpm: number;
  accuracy: number;
  elapsedFormatted: string;
  locale: Locale;
}

export async function generateResultPngDataUrl(
  payload: ShareCardPayload
): Promise<string> {
  const width = 900;
  const height = 500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Clean white card with subtle diagonal orange lines
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 122, 26, 0.08)';
  ctx.lineWidth = 1;
  for (let x = -height; x < width + height; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
  }

  // Top orange accent bar
  ctx.fillStyle = '#FF7A1A';
  ctx.fillRect(0, 0, width, 12);

  // Outer card frame
  ctx.strokeStyle = '#EFE7E0';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 44, width - 72, height - 88);

  const brandName =
    payload.locale === 'en' ? siteConfig.brand.en : siteConfig.brand.fa;

  // Brand title
  ctx.fillStyle = '#1C1917';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brandName, width / 2, 112);

  // Stars row
  const starY = 175;
  const starSpacing = 54;
  const startX = width / 2 - ((5 - 1) * starSpacing) / 2;
  for (let i = 0; i < 5; i++) {
    drawStar(
      ctx,
      startX + i * starSpacing,
      starY,
      20,
      i < payload.stars ? '#FF7A1A' : '#E7E5E4'
    );
  }

  // Net WPM primary metric
  ctx.fillStyle = '#C2410C';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText(`${payload.netWpm} WPM`, width / 2, 285);

  // Accuracy & Time row
  ctx.fillStyle = '#1C1917';
  ctx.font = '600 28px system-ui, sans-serif';
  const accText =
    payload.locale === 'en'
      ? `Accuracy: ${payload.accuracy}%  ·  Time: ${payload.elapsedFormatted}`
      : `دقت: ${payload.accuracy}٪  ·  زمان: ${payload.elapsedFormatted}`;
  ctx.fillText(accText, width / 2, 355);

  // Domain footer
  ctx.fillStyle = '#78716C';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText(siteConfig.domain, width / 2, 422);

  return canvas.toDataURL('image/png');
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  color: string
) {
  const spikes = 5;
  const innerRadius = outerRadius * 0.45;
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
