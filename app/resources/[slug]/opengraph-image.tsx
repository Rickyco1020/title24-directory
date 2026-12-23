import { ImageResponse } from 'next/og'
import { ARTICLES } from '@/lib/resources'

export const runtime = 'edge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// See the rater OG route: `params` is a Promise in Next 16, so reading
// `params.slug` off the un-awaited object missed every article and served the
// generic fallback for all eleven.
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = ARTICLES[slug]
  const title = article?.title ?? 'Title 24 Resources'
  const tags = article?.tags ?? []

  return new ImageResponse(
    (
      <div
        style={{
          background: 'white',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          padding: '60px',
          fontFamily: 'sans-serif',
          borderTop: '12px solid #1d4ed8',
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 'auto' }}>
          <span style={{ color: '#1d4ed8', fontSize: '22px', fontWeight: 800 }}>Title24</span>
          <span style={{ color: '#374151', fontSize: '22px', fontWeight: 600 }}> Directory</span>
          <span style={{ color: '#9ca3af', fontSize: '22px', marginLeft: '12px' }}>· Resources</span>
        </div>
        {/* Tags */}
        {tags.length > 0 && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            {tags.map(tag => (
              <div key={tag} style={{ background: '#dbeafe', color: '#1e40af', fontSize: '18px', fontWeight: 700, padding: '6px 16px', borderRadius: '999px' }}>
                {tag}
              </div>
            ))}
          </div>
        )}
        {/* Title */}
        <div style={{ color: '#111827', fontSize: '52px', fontWeight: 800, lineHeight: 1.15, maxWidth: '1000px' }}>
          {title}
        </div>
        <div style={{ marginTop: '32px', color: '#6b7280', fontSize: '22px' }}>
          title24directory.com/resources
        </div>
      </div>
    ),
    { ...size }
  )
}
