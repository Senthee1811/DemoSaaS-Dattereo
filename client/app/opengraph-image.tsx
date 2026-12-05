import { ImageResponse } from 'next/og';
import { readFileSync } from 'fs';
import { join } from 'path';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const logoDataUri = `data:image/png;base64,${readFileSync(
  join(process.cwd(), 'public/brand/logo-dark.png'),
).toString('base64')}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          background: '#FAFAFB',
          fontFamily: 'serif',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori (next/og) requires a plain <img>, not next/image */}
        <img src={logoDataUri} alt="" width={340} height={190} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <span style={{ fontSize: 56, color: '#17191C', lineHeight: 1.15, maxWidth: 920 }}>
            AI cost control &amp; client attribution for software agencies
          </span>
          <span style={{ fontSize: 24, color: '#777B86' }}>
            Hard budgets enforced before the call goes out. BYOK. Real per-client attribution.
          </span>
        </div>

        <span style={{ fontSize: 16, color: '#6B7280', fontFamily: 'monospace' }}>
          by Dattreo
        </span>
      </div>
    ),
    { ...size },
  );
}
