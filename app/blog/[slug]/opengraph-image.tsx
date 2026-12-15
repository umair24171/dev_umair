import { ImageResponse } from 'next/og';
import { getPostBySlug } from '@/lib/posts';
import { notFound } from 'next/navigation';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const title   = post?.title   ?? 'BuildZn Blog';
  const excerpt = post?.excerpt ?? 'AI agents and business automation insights.';
  const tags    = post?.tags    ?? ['AI agents', 'Automation'];
  const date    = post?.date
    ? new Date(post.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '';

  // Truncate long titles
  const shortTitle   = title.length   > 65 ? title.slice(0, 62)   + '...' : title;
  const shortExcerpt = excerpt.length > 110 ? excerpt.slice(0, 107) + '...' : excerpt;

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: '#edf5ff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 70px',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', color: '#0b1b37', fontSize: 30, fontWeight: 700 }}>
          Build<span style={{ color: '#1547ed' }}>Zn</span>
          <span style={{ color: '#445571', marginLeft: 26 }}>Insights</span>
        </div>

        {/* Middle: title + excerpt */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', flex: 1, justifyContent: 'center', marginTop: '20px' }}>
          <div style={{
            fontSize: title.length > 50 ? '42px' : '50px',
            fontWeight: '900',
            color: '#0b1b37',
            lineHeight: '1.15',
            letterSpacing: '-1px',
          }}>{shortTitle}</div>
          <div style={{
            fontSize: '20px',
            color: '#445571',
            lineHeight: '1.5',
          }}>{shortExcerpt}</div>
        </div>

        {/* Bottom: tags + date */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '24px' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            {tags.slice(0, 3).map((tag) => (
              <span key={tag} style={{
                padding: '6px 14px', borderRadius: '999px',
                background: '#dceaff',
                border: '1px solid #a5c3fb',
                color: '#1338ba', fontSize: '14px', fontWeight: '600',
              }}>{tag}</span>
            ))}
          </div>
          {date && (
            <span style={{ color: '#445571', fontSize: '15px' }}>{date}</span>
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
