import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Estudio UGC · Portafolio demo',
  description: 'Una muestra ficticia de historias, proyectos y contenido UGC.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
