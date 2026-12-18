import { ImageResponse } from 'next/og';

export const alt = 'Manabu - Japanese Dojo & Curriculum';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#082630',
          color: '#f0f4f6',
        }}
      >
        <div style={{ fontSize: 160, color: '#c74a4a' }}>学ぶ</div>
        <div style={{ fontSize: 64, fontWeight: 700 }}>Manabu</div>
        <div style={{ fontSize: 32, color: '#8fa2aa', marginTop: 16 }}>
          30 units · 450 lessons · FSRS spaced repetition
        </div>
      </div>
    ),
    size
  );
}
