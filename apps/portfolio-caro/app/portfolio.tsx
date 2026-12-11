'use client';
import { useEffect, useState } from 'react';
import { publicPortfolioSchema, slugSchema, type PublicPortfolio } from '@ugc/shared';

type State = { status: 'loading' } | { status: 'error' } | { status: 'empty' } | { status: 'ready'; data: PublicPortfolio };
export default function Portfolio() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    setState({ status: 'loading' });
    async function load() {
      try {
        const base = process.env.NEXT_PUBLIC_API_URL;
        const slug = slugSchema.parse(process.env.NEXT_PUBLIC_PORTFOLIO_SLUG ?? 'caro-demo');
        if (!base) throw new Error('API URL missing');
        const response = await fetch(`${base.replace(/\/$/, '')}/api/public/portfolios/${encodeURIComponent(slug)}`, { signal: controller.signal, credentials: 'omit' });
        if (response.status === 404) { if (active) setState({ status: 'empty' }); return; }
        if (!response.ok) throw new Error('API error');
        const data = publicPortfolioSchema.parse(await response.json());
        if (active) setState({ status: 'ready', data });
      } catch { if (active) setState({ status: 'error' }); }
      finally { clearTimeout(timeout); }
    }
    void load();
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [attempt]);
  if (state.status === 'loading') return <p role="status" className="py-24 text-xl animate-pulse">Cargando historias…</p>;
  if (state.status === 'error') return <section role="alert" className="py-24"><h1 className="text-3xl">No pudimos cargar el portafolio.</h1><p className="mt-4">Inténtalo de nuevo en un momento.</p><button className="mt-6 rounded-full bg-stone-900 px-6 py-3 text-white" onClick={() => setAttempt(v => v + 1)}>Reintentar</button></section>;
  if (state.status === 'empty') return <section className="py-24"><h1 className="text-3xl">Este portafolio aún no está disponible.</h1><p className="mt-4">Pronto habrá nuevas historias aquí.</p></section>;
  const { data } = state;
  return <>
    <section className="grid gap-10 py-20 md:grid-cols-[2fr_1fr] md:py-28">
      <div><p className="mb-6 text-sm uppercase tracking-[.25em] text-orange-800">{data.displayName} / Creadora UGC</p><h1 className="max-w-3xl text-5xl leading-[1.08] tracking-tight md:text-7xl">{data.headline || data.displayName}</h1><p className="mt-8 max-w-xl text-lg leading-relaxed text-stone-600">{data.bio}</p><a href="#proyectos" className="mt-8 inline-block rounded-full bg-stone-900 px-7 py-4 text-white">Explora mi trabajo ↗</a></div>
      <div aria-hidden="true" className="flex min-h-64 items-center justify-center rounded-t-full bg-[#dfb7a3] p-8"><span className="rotate-[-12deg] font-serif text-7xl italic text-[#583929]">crear.<br/>conectar.</span></div>
    </section>
    <section id="proyectos"><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl">Historias en acción</h2><p className="text-sm text-stone-600">{data.categories.map(c => c.name).join(' / ')}</p></div>
      {data.items.length === 0 ? <p className="rounded-2xl border border-stone-300 p-8">Todavía no hay proyectos publicados.</p> : <div className="grid gap-6 md:grid-cols-2">{data.items.map(item => <article key={item.slug} className="overflow-hidden rounded-2xl border border-stone-300 bg-white/50">
        {item.media ? item.media.kind === 'video' ? <video className="aspect-video w-full object-cover" src={item.media.url} poster={item.thumbnail?.url} aria-label={item.media.alt} controls preload="metadata" /> : <img className="aspect-video w-full object-cover" src={item.media.url} alt={item.media.alt} loading="lazy" /> : <div className="flex aspect-video items-center justify-center bg-[#e7ded0] text-sm uppercase tracking-widest text-stone-600">Proyecto UGC</div>}
        <div className="p-6"><h3 className="text-2xl">{item.title}</h3><p className="mt-3 leading-relaxed text-stone-600">{item.description}</p></div>
      </article>)}</div>}
    </section>
    {data.services.length > 0 && <section className="mt-20"><h2 className="mb-8 text-3xl">Creemos algo juntas</h2><div className="grid gap-6 md:grid-cols-3">{data.services.map((s, i) => <article key={i} className="rounded-2xl bg-[#eee5d9] p-7"><h3 className="text-xl">{s.title}</h3><p className="mt-3 text-stone-600">{s.description}</p></article>)}</div></section>}
    {data.brands.length > 0 && <section className="mt-16"><h2 className="text-sm uppercase tracking-widest text-stone-600">Marcas e historias compartidas</h2><ul className="mt-6 flex flex-wrap gap-8 text-xl">{data.brands.map((b, i) => <li key={i}>{b.name}</li>)}</ul></section>}
  </>;
}
