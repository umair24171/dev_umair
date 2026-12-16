import { ImageResponse } from 'next/og';

export const alt = "BuildZn: AI product and automation pricing";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function SocialImage() {
  return new ImageResponse(
    <div style={{ background: '#edf5ff', color: '#0b1b37', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '64px 76px', justifyContent: 'space-between', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', fontSize: 30, fontWeight: 700 }}>Build<span style={{ color: '#1547ed' }}>Zn</span></div>
      <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 1000 }}>AI product and automation pricing</div>
      <div style={{ display: 'flex', color: '#1547ed', fontSize: 25 }}>Project estimates and monthly support.</div>
    </div>, size);
}
