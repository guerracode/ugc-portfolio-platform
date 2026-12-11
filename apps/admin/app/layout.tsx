import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'UGC · Administración', robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
