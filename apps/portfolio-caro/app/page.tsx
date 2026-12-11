import Portfolio from './portfolio';
export default function Page() {
  return <main className="mx-auto max-w-6xl px-6 py-8 md:px-12">
    <header className="flex items-center justify-between border-b border-stone-300 pb-6">
      <a href="/" className="text-xl font-semibold tracking-tight">estudio<span className="text-orange-700">.</span>ugc</a>
      <span className="text-xs uppercase tracking-[.2em]">Portafolio de prueba</span>
    </header>
    <Portfolio />
    <footer className="mt-20 border-t border-stone-300 py-8 text-sm text-stone-600">UGC Portfolio Platform · Contenido ficticio de demostración</footer>
  </main>;
}
