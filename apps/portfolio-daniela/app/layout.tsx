import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const displayFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const site = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  title: 'Daniela Morales | Creadora UGC en Guadalajara',
  description:
    'Contenido auténtico, historias que conectan. Portafolio UGC de Daniela Morales: fotografía, video y storytelling digital en Guadalajara, México.',
  ...(site ? { metadataBase: new URL(site), alternates: { canonical: '/' } } : {}),
  robots: { index: !!site, follow: !!site },
  openGraph: {
    title: 'Daniela Morales · Creadora UGC',
    description: 'Contenido auténtico. Historias que conectan.',
    type: 'website',
    locale: 'es_MX',
    ...(site ? { url: site } : {}),
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${displayFont.variable} ${sansFont.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
