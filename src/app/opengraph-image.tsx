import { ImageResponse } from 'next/og';

// The share card: the arc and the name, off-white on soft black, one crimson rule.
export const alt = 'Buffy Mods: game mods and 3D assets';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          background: '#0a0a0a', color: '#efefef', padding: 80, fontFamily: 'sans-serif',
        }}
      >
        <svg width="72" height="72" viewBox="0 0 24 24" fill="#efefef">
          <path d="M2.5 21.5V12a9.5 9.5 0 0 1 19 0v9.5h-6V12a3.5 3.5 0 0 0-7 0v9.5z" />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 140, letterSpacing: -6, lineHeight: 1 }}>Buffy Mods</div>
          <div style={{ width: 120, height: 6, background: '#e8394d', marginTop: 36, marginBottom: 28 }} />
          <div style={{ fontSize: 40, color: '#8c8c8c' }}>Game mods and 3D assets, ready to drop in</div>
        </div>
      </div>
    ),
    size,
  );
}
