import type { Metadata } from 'next';
import TarifarioClient from '../../tarifario/tarifario-client';

export const metadata: Metadata = {
  title: 'Tarifario | Creadora UGC',
  description: 'Tarifario privado de paquetes UGC y planes mensuales.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export function generateStaticParams() {
  return [{ slug: process.env.NEXT_PUBLIC_PORTFOLIO_SLUG || 'daniela-morales' }];
}

export default function CreatorSlugTarifarioPage() {
  return <TarifarioClient />;
}
