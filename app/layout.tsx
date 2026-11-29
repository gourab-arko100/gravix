import type { Metadata } from 'next';
import './style.css';
const title='GRAVIX — Gravity Protocol';
const description='A free gravity puzzle-platformer with 60 handcrafted chambers, six worlds, and logic and real-time action.';
export const metadata:Metadata={title,description,applicationName:'GRAVIX',openGraph:{title,description,type:'website'},twitter:{card:'summary_large_image',title,description}};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
