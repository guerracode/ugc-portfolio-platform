'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Cms from './cms';
import { Icon } from './icons';

type Member = { slug: string; displayName: string; role: string };
type Me = { profile: { name: string; email: string }; tenants: Member[] };
type Dashboard = { tenant: { slug: string; displayName: string } };
const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';
class RequestError extends Error { constructor(public status: number, message: string) { super(message); } }

export default function Admin() {
  const [me, setMe] = useState<Me | null>(null), [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState(true), [error, setError] = useState(''), [selected, setSelected] = useState('');
  async function request<T>(path: string, body?: object): Promise<T> {
    let response:Response;
    try { response = await fetch(api + path, {signal:AbortSignal.timeout(20000), credentials: 'include', cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); }
    catch { throw new Error('No pudimos conectar con tu estudio. Revisa tu conexión e inténtalo de nuevo.'); }
    if (response.status === 401) { setMe(null); setDashboard(null); }
    if (!response.ok) throw new RequestError(response.status, response.status === 429 ? 'Demasiados intentos. Espera un minuto antes de volver a entrar.' : response.status === 401 ? 'No pudimos iniciar sesión. Revisa tu correo y contraseña.' : 'No pudimos conectar con tu estudio. Inténtalo de nuevo.');
    return response.json() as Promise<T>;
  }
  async function openTenant(slug: string) {
    setBusy(true); setError(''); setDashboard(null);
    try { await request('/api/private/select-tenant', { slug }); setDashboard(await request<Dashboard>('/api/private/dashboard')); setSelected(slug); }
    catch (e) { setError(e instanceof Error ? e.message : 'No pudimos abrir este portafolio.'); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    let active = true;
    void (async () => {
      try { const profile = await request<Me>('/api/private/me'); if (!active) return; setMe(profile); if (profile.tenants.length === 1) await openTenant(profile.tenants[0]!.slug); }
      catch (e) { if (active && !(e instanceof RequestError && e.status === 401)) setError(e instanceof Error ? e.message : 'No pudimos conectar.'); }
      finally { if (active) setBusy(false); }
    })();
    return () => { active = false; };
  }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const form = event.currentTarget, fields = new FormData(form);
    try {
      await request('/api/auth/sign-in/email', { email: fields.get('email'), password: fields.get('password') }); form.reset();
      const profile = await request<Me>('/api/private/me'); setMe(profile); setSelected(''); setDashboard(null);
      if (profile.tenants.length === 1) await openTenant(profile.tenants[0]!.slug);
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos iniciar sesión.'); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError('');
    try { await request('/api/auth/sign-out', {}); setMe(null); setDashboard(null); setSelected(''); }
    catch { setError('No pudimos cerrar tu sesión. Inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }
  if (!me) return <main className="login-page">
    <section className="login-story"><a href="/" className="brand"><span className="brand-symbol"><Icon name="spark" size={21}/></span>BaseLink<span className="brand-light"> studio</span><span className="brand-dot">.</span></a>
      <div className="login-story-content"><span className="eyebrow">UN ESPACIO PARA CREADORAS</span><h1>Todo tu trabajo.<br/>Toda tu esencia.<br/><em>Un solo lugar.</em></h1><p>Guarda tus ideas, dale forma a tus proyectos y construye un portafolio tan auténtico como tú.</p><div className="login-benefits"><span><Icon name="check" size={16}/>Tus archivos, organizados</span><span><Icon name="check" size={16}/>Tu portafolio, a tu manera</span></div></div>
      <footer>Creado para quienes ven las cosas diferente. <Icon name="spark" size={17}/></footer><div className="login-orbit" aria-hidden="true"/>
    </section>
    <section className="login-form-panel"><div className="login-form-wrap"><span className="login-greeting"><Icon name="spark" size={25}/></span><span className="eyebrow">BIENVENIDA A TU ESTUDIO</span><h2>Qué bueno verte.</h2><p className="muted">Entra y sigamos creando algo tuyo.</p>{error && <p className="notice error" role="alert">{error}</p>}
      <form onSubmit={login}><label>Tu correo<input name="email" type="email" autoComplete="username" placeholder="tu@correo.com" required/></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" required minLength={12} maxLength={128}/></label><button className="button primary login-submit" disabled={busy}>{busy ? 'Preparando tu espacio…' : 'Entrar a mi estudio'}<Icon name="arrow" size={18}/></button></form>
      <p className="login-help">Este espacio es privado. Si necesitas acceso, contacta a la persona que administra tu portafolio.</p>
    </div><span className="login-footer">TU CONTENIDO. TU VOZ. TU ESPACIO.</span></section>
  </main>;
  return <div className="app-shell"><header className="app-header"><a href="/" className="brand"><span className="brand-symbol"><Icon name="spark" size={20}/></span>BaseLink<span className="brand-light"> studio</span><span className="brand-dot">.</span></a>
    <div className="header-context"><span className="header-divider"/>{me.tenants.length > 1 ? <label className="tenant-switch"><span className="sr-only">Cambiar de portafolio</span><select disabled={busy} value={selected} onChange={e => { if (e.target.value) void openTenant(e.target.value); }}><option value="">Elige un portafolio</option>{me.tenants.map(t => <option value={t.slug} key={t.slug}>{t.displayName}</option>)}</select></label> : <span className="header-portfolio">{me.tenants[0]?.displayName ?? 'Mi estudio'}</span>}</div>
    <div className="account-menu"><span className="account-avatar">{me.profile.name.slice(0, 1).toUpperCase()}</span><span className="account-name">{me.profile.name}</span><button className="icon-button" disabled={busy} onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><Icon name="logout" size={18}/></button></div>
  </header>{error && <p className="notice error app-notice" role="alert">{error}</p>}
    {dashboard ? <Cms key={dashboard.tenant.slug} api={api} onExpired={() => { setMe(null); setDashboard(null); }} onBusy={setBusy}/> : <main className="tenant-picker"><span className="eyebrow">TUS ESPACIOS CREATIVOS</span><h1>{busy ? 'Abriendo tu estudio…' : '¿Con cuál vamos a crear hoy?'}</h1><p className="muted">Cada portafolio tiene sus propios archivos y proyectos.</p><div className="tenant-cards">{me.tenants.map(t => <button className="surface tenant-card" key={t.slug} disabled={busy} onClick={() => void openTenant(t.slug)}><span className="profile-avatar">{t.displayName.slice(0, 1).toUpperCase()}</span><strong>{t.displayName}</strong><span>Abrir mi estudio <Icon name="arrow" size={17}/></span></button>)}</div>{!me.tenants.length && <p className="notice info">Todavía no tienes un portafolio asignado. Contacta a quien administra la plataforma.</p>}</main>}
  </div>;
}
