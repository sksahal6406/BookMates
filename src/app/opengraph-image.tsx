import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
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
          background: '#faf6ee',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 64,
            left: 72,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: '#bc4a26',
              color: '#fbf3e7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              fontWeight: 700,
              fontFamily: 'serif',
            }}
          >
            B
          </div>
          <span
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: '#201c16',
              fontFamily: 'serif',
            }}
          >
            BookMates
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '0 100px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 72,
              fontWeight: 600,
              color: '#201c16',
              fontFamily: 'serif',
              textAlign: 'center',
              lineHeight: 1.1,
            }}
          >
            <span>Share stories,&nbsp;</span>
            <span style={{ fontStyle: 'italic', color: '#bc4a26' }}>not shelves</span>
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 30,
              color: '#6b6154',
              fontFamily: 'sans-serif',
              textAlign: 'center',
            }}
          >
            Borrow and lend books with neighbors in Ahmedabad
          </div>
        </div>
      </div>
    ),
    size,
  )
}
