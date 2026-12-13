import type { Metadata } from 'next';
import {
  Bodoni_Moda,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  Inter,
  Manrope,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Syne,
} from 'next/font/google';
import { SiteProvider } from './site-provider';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});
const bodoni = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-bodoni',
  display: 'swap',
});
const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-dm-serif',
  display: 'swap',
});
const syne = Syne({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-syne',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jakarta',
  display: 'swap',
});
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});
const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
  display: 'swap',
});
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-manrope',
  display: 'swap',
});

const fontClasses = [
  cormorant.variable,
  playfair.variable,
  bodoni.variable,
  dmSerif.variable,
  syne.variable,
  jakarta.variable,
  inter.variable,
  dmSans.variable,
  manrope.variable,
].join(' ');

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
    <html lang="es" className={fontClasses} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SiteProvider>{children}</SiteProvider>
      </body>
    </html>
  );
}
