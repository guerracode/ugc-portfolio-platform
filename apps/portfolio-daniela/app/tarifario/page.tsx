import type { Metadata } from 'next';
import TarifarioClient from './tarifario-client';

export const metadata: Metadata = {
  title: 'Tarifario 2026 | Daniela Morales · Creadora UGC',
  description:
    'Tarifario oficial 2026 de paquetes UGC, extras y planes mensuales de Daniela Morales.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function TarifarioPage() {
  return <TarifarioClient />;
}
