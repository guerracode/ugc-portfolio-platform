import type { Metadata } from 'next';
import TarifarioClient from './tarifario-client';

export const metadata: Metadata = {
  title: 'Tarifario 2026 | Fer Zare · Creadora UGC',
  description:
    'Tarifario oficial 2026 de paquetes UGC, extras y planes mensuales de Fer Zare.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function TarifarioPage() {
  return <TarifarioClient />;
}
