import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('tenant de Fer Zare aislado y consumo solo p?blico',()=>{const s=read('app/portfolio.tsx');assert.match(s,/fer-zare/);assert.match(s,/publicPortfolioSchema.parse/);assert.match(s,/credentials:'omit'/);assert.doesNotMatch(s,/api\/private|creator-1-demo|caro-demo/)});
test('movimiento accesible y composici?n responsive',()=>{const css=read('app/globals.css');for(const token of ['prefers-reduced-motion','100svh','max-width:600px','max-width:1024px','focus-visible'])assert.ok(css.includes(token));});
test('secciones navegables y medios aislados de otra creadora',()=>{const s=read('app/page.tsx')+read('app/portfolio.tsx');for(const id of ['portafolio','sobre-mi','servicios','contacto'])assert.ok(s.includes('id="'+id+'"'));assert.doesNotMatch(s,/daniela-camera\.webp|https:\/\/images\.unsplash/)});

test('hero editorial sin dependencia de fotos de otra creadora y paleta luminosa',()=>{const hero=read('app/hero.tsx');const css=read('app/hero.css');assert.doesNotMatch(hero,/daniela-camera\.webp|daniela-beauty\.webp|portrait\.svg|detail\.svg|paper-one|dm-collage/);for(const color of ['#faf5f1','#f0ddda','#d7a8a9','#a87580','#503943'])assert.ok(css.includes(color));assert.ok(css.includes('prefers-reduced-motion'));assert.ok(css.includes('overflow:clip'));});

test('paleta luminosa aplicada a todas las secciones',()=>{const css=read('app/globals.css');assert.ok(css.includes('color-scheme:light'));assert.doesNotMatch(css,/#2b2521|#805638|#e9dfd2|color-scheme:dark/);for(const name of ['.work','.photography','.about','.testimonials','.contact','footer'])assert.ok(css.includes(name));});
