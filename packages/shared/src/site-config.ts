import { z } from 'zod';

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido (#RRGGBB)');
const shortText = z.string().max(240);
const longText = z.string().max(4000);
const mediaId = z.string().max(120).nullable().optional();
const safeUrl = z
  .string()
  .max(500)
  .refine(
    (v) =>
      v === '' ||
      v.startsWith('/') ||
      v.startsWith('https://') ||
      v.startsWith('http://localhost:'),
    'URL inválida'
  );

export const displayFontIds = [
  'cormorant',
  'playfair',
  'bodoni',
  'dm-serif',
  'syne',
] as const;

export const bodyFontIds = [
  'jakarta',
  'inter',
  'dm-sans',
  'manrope',
] as const;

export const portfolioSectionIds = [
  'ticker',
  'featuredReels',
  'featuredPhotos',
  'videos',
  'photography',
  'brands',
  'services',
  'process',
  'about',
  'testimonials',
  'contact',
] as const;

export type PortfolioSectionId = (typeof portfolioSectionIds)[number];

export const sectionLayoutItemSchema = z.object({
  id: z.enum(portfolioSectionIds),
  visible: z.boolean().default(true),
});

export const siteThemeSchema = z.object({
  fontDisplay: z.enum(displayFontIds).default('cormorant'),
  fontBody: z.enum(bodyFontIds).default('jakarta'),
  colors: z.object({
    bg: hexColor.default('#faf5f1'),
    surface: hexColor.default('#f0ddda'),
    accent: hexColor.default('#d7a8a9'),
    muted: hexColor.default('#a87580'),
    ink: hexColor.default('#503943'),
  }),
  animations: z.object({
    scrollGuide: z.boolean().default(true),
    heroParallax: z.boolean().default(true),
    scrollReveal: z.boolean().default(true),
    marquee: z.boolean().default(true),
    intensity: z.enum(['subtle', 'normal', 'cinematic']).default('normal'),
  }),
});

export const siteHeroFloatingFrameSchema = z.object({
  id: z.string().max(80),
  imageMediaId: mediaId,
  imageUrl: safeUrl.optional(),
  alt: shortText,
  tag: shortText,
  duration: z.string().max(24),
  visible: z.boolean().optional(),
  layer: z.enum(['front', 'back']).optional(),
});

export const siteHeroSchema = z.object({
  brandMark: z.string().max(16),
  location: shortText,
  availability: shortText,
  firstName: shortText,
  lastName: shortText,
  role: shortText,
  specialty: shortText,
  description: longText,
  ctaLabel: shortText,
  secondaryCtaLabel: shortText,
  navCtaLabel: shortText.optional(),
  sealText: shortText,
  portraitMediaId: mediaId,
  portraitUrl: safeUrl.optional(),
  portraitAlt: shortText,
  floatingFrames: z.array(siteHeroFloatingFrameSchema).max(4).optional(),
  highlights: z
    .array(z.object({ value: z.string().max(40), label: shortText }))
    .max(4),
  ticker: z.array(shortText).max(10),
});

export const siteScrollGuideSchema = z.object({
  poses: z.object({
    cameraMediaId: mediaId,
    cameraUrl: safeUrl.optional(),
    beautyMediaId: mediaId,
    beautyUrl: safeUrl.optional(),
    lifestyleMediaId: mediaId,
    lifestyleUrl: safeUrl.optional(),
  }),
  notes: z
    .object({
      featuredReels: shortText.optional(),
      featuredPhotos: shortText.optional(),
      videos: shortText.optional(),
      photography: shortText.optional(),
      services: shortText.optional(),
      process: shortText.optional(),
      about: shortText.optional(),
      testimonials: shortText.optional(),
      contact: shortText.optional(),
    })
    .optional(),
});

export const siteFeaturedReelSchema = z.object({
  id: z.string().max(80),
  brand: shortText,
  title: shortText,
  category: shortText,
  highlight: shortText,
  duration: z.string().max(24),
  videoMediaId: mediaId,
  posterMediaId: mediaId,
  videoUrl: safeUrl.optional(),
  posterUrl: safeUrl.optional(),
});

export const siteFeaturedReelsSchema = z.object({
  enabled: z.boolean().default(true),
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  description: longText,
  ctaLabel: shortText.optional(),
  items: z.array(siteFeaturedReelSchema).max(6),
});

export const siteFeaturedPhotoSchema = z.object({
  id: z.string().max(80),
  brand: shortText,
  title: shortText,
  category: shortText,
  highlight: shortText,
  imageMediaId: mediaId,
  imageUrl: safeUrl.optional(),
  imageAlt: shortText.optional(),
});

export const siteFeaturedPhotosSchema = z.object({
  enabled: z.boolean().default(true),
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  description: longText,
  ctaLabel: shortText.optional(),
  items: z.array(siteFeaturedPhotoSchema).max(6),
});

export const siteSectionHeaderSchema = z.object({
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  description: longText,
  ctaLabel: shortText.optional(),
});

export const siteProcessSchema = z.object({
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  intro: longText,
  footnote: shortText,
  steps: z
    .array(
      z.object({
        number: z.string().max(10),
        title: shortText,
        description: longText,
      })
    )
    .max(6),
});

export const siteAboutSchema = z.object({
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  intro: shortText,
  paragraphs: z.array(longText).max(6),
  highlights: z.array(shortText).max(6),
  ctaLabel: shortText,
  imageMediaId: mediaId,
  accentImageMediaId: mediaId,
  imageUrl: safeUrl.optional(),
  imageAlt: shortText,
  accentImageUrl: safeUrl.optional(),
  accentImageAlt: shortText,
});

export const siteTestimonialsSchema = z.object({
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  items: z
    .array(
      z.object({
        id: z.string().max(80),
        quote: longText,
        author: shortText,
        role: shortText,
        brand: shortText,
      })
    )
    .max(12),
});

export const socialIconIds = [
  'instagram',
  'tiktok',
  'pinterest',
  'youtube',
  'linkedin',
  'whatsapp',
  'x',
  'web',
] as const;

export type SocialIconId = (typeof socialIconIds)[number];

export const tarifarioSectionIds = [
  'about',
  'packages',
  'extras',
  'monthlyPlans',
  'clientMessages',
  'cta',
] as const;

export type TarifarioSectionId = (typeof tarifarioSectionIds)[number];

export const tarifarioSectionLayoutItemSchema = z.object({
  id: z.enum(tarifarioSectionIds),
  visible: z.boolean().default(true),
});

export const siteContactSchema = z.object({
  eyebrow: shortText,
  titleLine1: shortText,
  titleEmphasis: shortText,
  description: longText,
  email: shortText,
  availability: shortText,
  location: shortText,
  socials: z
    .array(
      z.object({
        label: shortText,
        handle: shortText,
        url: safeUrl,
        icon: z.enum(socialIconIds).optional(),
      })
    )
    .max(8),
});

export const siteRatePackageSchema = z.object({
  id: z.string().max(80),
  tier: z.enum(['package', 'monthly']),
  badge: shortText.optional(),
  featured: z.boolean().optional(),
  name: shortText,
  subtitle: shortText,
  priceMxn: z.number().nonnegative().max(10000000),
  originalPriceMxn: z.number().nonnegative().max(10000000).optional(),
  savingsLabel: shortText.optional(),
  unitPriceLabel: shortText.optional(),
  footnote: shortText.optional(),
  deliverables: z.array(shortText).max(12),
});

export const siteTarifarioSchema = z.object({
  enabled: z.boolean().default(true),
  sectionOrder: z.array(tarifarioSectionLayoutItemSchema).max(10).optional(),
  year: z.string().max(16),
  eyebrow: shortText,
  creatorName: shortText,
  role: shortText,
  subtitle: shortText,
  headline: shortText,
  subheadline: shortText,
  metrics: z.array(z.object({ value: z.string().max(40), label: shortText })).max(4),
  about: z.object({
    eyebrow: shortText,
    titleLine1: shortText,
    titleEmphasis: shortText,
    paragraphs: z.array(longText).max(6),
    personalNote: shortText,
  }),
  packages: z.array(siteRatePackageSchema).max(8),
  extras: z
    .array(
      z.object({
        id: z.string().max(80),
        name: shortText,
        description: longText,
        priceMxn: z.number().nonnegative().max(10000000),
      })
    )
    .max(12),
  monthlyPlans: z.array(siteRatePackageSchema).max(6),
  clientMessages: z
    .array(
      z.object({
        id: z.string().max(80),
        text: longText,
        tag: shortText,
      })
    )
    .max(10),
  cta: z.object({
    eyebrow: shortText,
    titleLine1: shortText,
    titleEmphasis: shortText,
    description: longText,
    email: shortText,
    whatsapp: z.string().max(40).optional(),
    notes: z.array(shortText).max(8),
  }),
});

export const siteConfigSchema = z.object({
  theme: siteThemeSchema,
  sectionOrder: z.array(sectionLayoutItemSchema).max(20).optional(),
  scrollGuide: siteScrollGuideSchema.optional(),
  hero: siteHeroSchema,
  featuredReels: siteFeaturedReelsSchema,
  featuredPhotos: siteFeaturedPhotosSchema.optional(),
  portfolioSection: siteSectionHeaderSchema,
  photographySection: siteSectionHeaderSchema,
  brandsSection: z.object({
    eyebrow: shortText,
    items: z
      .array(
        z.object({
          name: shortText,
          logoMediaId: mediaId,
          logoUrl: safeUrl.optional(),
        })
      )
      .max(20),
  }),
  servicesSection: siteSectionHeaderSchema.extend({
    items: z.array(z.object({ title: shortText, description: longText })).max(10),
  }),
  process: siteProcessSchema,
  about: siteAboutSchema,
  testimonials: siteTestimonialsSchema,
  contact: siteContactSchema,
  tarifario: siteTarifarioSchema,
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
export type SiteTheme = z.infer<typeof siteThemeSchema>;
export type SiteTarifario = z.infer<typeof siteTarifarioSchema>;
export type SectionLayoutItem = z.infer<typeof sectionLayoutItemSchema>;
export type TarifarioSectionLayoutItem = z.infer<typeof tarifarioSectionLayoutItemSchema>;

export const DEFAULT_TARIFARIO_SECTION_ORDER: TarifarioSectionLayoutItem[] = [
  { id: 'about', visible: true },
  { id: 'packages', visible: true },
  { id: 'extras', visible: true },
  { id: 'monthlyPlans', visible: true },
  { id: 'clientMessages', visible: true },
  { id: 'cta', visible: true },
];

export function normalizeTarifarioSectionOrder(
  order?: TarifarioSectionLayoutItem[] | null
): TarifarioSectionLayoutItem[] {
  const seen = new Set<TarifarioSectionId>();
  const result: TarifarioSectionLayoutItem[] = [];
  for (const item of order ?? []) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  for (const def of DEFAULT_TARIFARIO_SECTION_ORDER) {
    if (!seen.has(def.id)) {
      seen.add(def.id);
      result.push(def);
    }
  }
  return result;
}

export const DEFAULT_SECTION_ORDER: SectionLayoutItem[] = [
  { id: 'ticker', visible: true },
  { id: 'featuredReels', visible: true },
  { id: 'featuredPhotos', visible: true },
  { id: 'videos', visible: true },
  { id: 'photography', visible: true },
  { id: 'brands', visible: true },
  { id: 'services', visible: true },
  { id: 'process', visible: true },
  { id: 'about', visible: true },
  { id: 'testimonials', visible: true },
  { id: 'contact', visible: true },
];

export function normalizeSectionOrder(
  order?: SectionLayoutItem[] | null
): SectionLayoutItem[] {
  const seen = new Set<PortfolioSectionId>();
  const result: SectionLayoutItem[] = [];
  for (const item of order ?? []) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  for (const def of DEFAULT_SECTION_ORDER) {
    if (!seen.has(def.id)) {
      seen.add(def.id);
      result.push(def);
    }
  }
  return result;
}

export function collectSiteConfigMediaIds(config: SiteConfig): string[] {
  const ids = new Set<string>();
  const add = (id?: string | null) => {
    if (id && id.trim()) ids.add(id.trim());
  };
  add(config.hero.portraitMediaId);
  for (const frame of config.hero.floatingFrames ?? []) {
    add(frame.imageMediaId);
  }
  if (config.scrollGuide) {
    add(config.scrollGuide.poses.cameraMediaId);
    add(config.scrollGuide.poses.beautyMediaId);
    add(config.scrollGuide.poses.lifestyleMediaId);
  }
  add(config.about.imageMediaId);
  add(config.about.accentImageMediaId);
  for (const reel of config.featuredReels.items) {
    add(reel.videoMediaId);
    add(reel.posterMediaId);
  }
  for (const photo of config.featuredPhotos?.items ?? []) {
    add(photo.imageMediaId);
  }
  for (const brand of config.brandsSection.items) {
    add(brand.logoMediaId);
  }
  return Array.from(ids);
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  theme: {
    fontDisplay: 'cormorant',
    fontBody: 'jakarta',
    colors: {
      bg: '#faf5f1',
      surface: '#f0ddda',
      accent: '#d7a8a9',
      muted: '#a87580',
      ink: '#503943',
    },
    animations: {
      scrollGuide: true,
      heroParallax: true,
      scrollReveal: true,
      marquee: true,
      intensity: 'normal',
    },
  },
  sectionOrder: DEFAULT_SECTION_ORDER,
  scrollGuide: {
    poses: {
      cameraMediaId: null,
      cameraUrl: '/images/daniela-camera.webp',
      beautyMediaId: null,
      beautyUrl: '/images/daniela-beauty.webp',
      lifestyleMediaId: null,
      lifestyleUrl: '/images/daniela-lifestyle.webp',
    },
    notes: {
      featuredReels: '01 · Mis colaboraciones favoritas',
      featuredPhotos: '02 · Fotos destacadas',
      videos: '03 · Reels y videos UGC',
      photography: '04 · Fotografía con luz natural',
      services: '05 · Paquetes para tu marca',
      process: '06 · Así trabajamos juntas',
      about: '07 · La persona tras la cámara',
      testimonials: '08 · Lo que dicen las marcas',
      contact: '09 · ¿Creamos tu próxima campaña?',
    },
  },
  hero: {
    brandMark: 'DM',
    location: 'GUADALAJARA, MÉXICO',
    availability: 'AGENDA ABIERTA',
    firstName: 'DANIELA',
    lastName: 'MORALES',
    role: 'UGC CREATOR',
    specialty: 'CREATIVE STORYTELLER',
    description:
      'Una mirada propia. Historias cercanas. Contenido que conecta personas y marcas.',
    ctaLabel: 'TRABAJEMOS JUNTOS',
    secondaryCtaLabel: 'VER PORTAFOLIO',
    sealText: 'STORYTELLING · UGC · CONTENIDO · ',
    portraitMediaId: null,
    portraitUrl: '/images/daniela-camera.webp',
    portraitAlt: 'Daniela sonriendo con su cámara',
    floatingFrames: [
      {
        id: 'frame-beauty',
        imageMediaId: null,
        imageUrl: '/images/daniela-beauty.webp',
        alt: 'Escena editorial de rutina de skincare y belleza',
        tag: 'SKINCARE REEL',
        duration: '00:18',
      },
      {
        id: 'frame-lifestyle',
        imageMediaId: null,
        imageUrl: '/images/daniela-lifestyle.webp',
        alt: 'Escena editorial de estilo de vida frente al espejo',
        tag: 'LIFESTYLE UGC',
        duration: '00:24',
      },
    ],
    highlights: [
      { value: '9:16', label: 'Video vertical & Reels' },
      { value: '4K', label: 'Fotografía editorial' },
      { value: '100%', label: 'Enfoque orgánico' },
    ],
    ticker: [
      'UNA MIRADA AUTÉNTICA',
      'HISTORIAS CON INTENCIÓN',
      'CONTENIDO QUE CONECTA',
      'ESTÉTICA EDITORIAL',
      'UGC QUE CONVIERTE',
    ],
  },
  featuredReels: {
    enabled: true,
    eyebrow: 'COLABORACIONES DESTACADAS · VIDEO',
    titleLine1: 'Reels que',
    titleEmphasis: 'dejan huella.',
    description:
      'Una selección curada de campañas clave en formato vertical, creadas para captar atención en los primeros 3 segundos.',
    ctaLabel: 'Explorar todos los videos',
    items: [
      {
        id: 'feat-1',
        brand: 'Aura Botánica',
        title: 'Lanzamiento Sérum Botánico',
        category: 'Skincare',
        highlight: 'Campaña principal · Orgánico & Ads',
        duration: '00:18',
        videoMediaId: null,
        posterMediaId: null,
        videoUrl: '/demo/videos/reel-skincare.mp4',
        posterUrl: '/demo/images/ugc-skincare.jpg',
      },
      {
        id: 'feat-2',
        brand: 'Luma Skin',
        title: 'Esenciales de Golden Hour',
        category: 'Beauty',
        highlight: 'Colaboración destacada · Lanzamiento',
        duration: '00:22',
        videoMediaId: null,
        posterMediaId: null,
        videoUrl: '/demo/videos/reel-beauty.mp4',
        posterUrl: '/demo/images/ugc-beauty.jpg',
      },
      {
        id: 'feat-3',
        brand: 'Casa Nube',
        title: 'Ritual de Calma en Casa',
        category: 'Wellness',
        highlight: 'Storytelling sensorial · 9:16',
        duration: '00:24',
        videoMediaId: null,
        posterMediaId: null,
        videoUrl: '/demo/videos/reel-wellness.mp4',
        posterUrl: '/demo/images/ugc-wellness.jpg',
      },
    ],
  },
  featuredPhotos: {
    enabled: true,
    eyebrow: 'FOTOGRAFÍA DESTACADA · EDITORIAL',
    titleLine1: 'Imágenes que',
    titleEmphasis: 'enamoran.',
    description:
      'Fotografía UGC de producto y lifestyle pensada para e-commerce, lanzamientos y feeds con identidad propia.',
    ctaLabel: 'Explorar toda la fotografía',
    items: [
      {
        id: 'fphoto-1',
        brand: 'Aura Botánica',
        title: 'Luz de Mañana · Sérum',
        category: 'Skincare',
        highlight: 'Serie e-commerce · Luz natural',
        imageMediaId: null,
        imageUrl: '/demo/images/ugc-skincare.jpg',
        imageAlt: 'Fotografía editorial de sérum sobre piedra travertino',
      },
      {
        id: 'fphoto-2',
        brand: 'Luma Skin',
        title: 'Seda & Rubor · Flatlay',
        category: 'Beauty',
        highlight: 'Campaña visual · Golden hour',
        imageMediaId: null,
        imageUrl: '/demo/images/ugc-beauty.jpg',
        imageAlt: 'Flatlay editorial de belleza sobre lino marfil',
      },
      {
        id: 'fphoto-3',
        brand: 'Casa Nube',
        title: 'Mañanas Lentas · Café',
        category: 'Lifestyle',
        highlight: 'Contenido orgánico · Hospitalidad',
        imageMediaId: null,
        imageUrl: '/demo/images/ugc-lifestyle.jpg',
        imageAlt: 'Fotografía lifestyle de matcha y cámara analógica',
      },
    ],
  },
  portfolioSection: {
    eyebrow: '01 / EL TRABAJO HABLA · VIDEO UGC',
    titleLine1: 'Historias hechas',
    titleEmphasis: 'para conectar.',
    description:
      'Una selección de videos UGC y reels verticales pensados para detener el scroll y transmitir autenticidad.',
  },
  photographySection: {
    eyebrow: 'EL ARTE DE OBSERVAR',
    titleLine1: 'Lo cotidiano,',
    titleEmphasis: 'extraordinario.',
    description:
      'Fotografía UGC con luz natural, texturas suaves y dirección editorial.',
  },
  brandsSection: {
    eyebrow: 'MARCAS QUE CONFÍAN EN ESTA MIRADA',
    items: [
      { name: 'Aura Botánica' },
      { name: 'Luma Skin' },
      { name: 'Casa Nube' },
      { name: 'Atelier Sol' },
      { name: 'Velvet Ritual' },
      { name: 'Marea Studio' },
    ],
  },
  servicesSection: {
    eyebrow: '05 / CREEMOS ALGO JUNTAS',
    titleLine1: 'Contenido con',
    titleEmphasis: 'intención.',
    description:
      'Paquetes flexibles pensados para lanzamientos, pauta digital y presencia orgánica.',
    items: [
      {
        title: 'Video UGC & Reels',
        description:
          'Guión, grabación en 4K vertical, edición dinámica con ganchos de retención y variantes listas para orgánico o pauta.',
      },
      {
        title: 'Fotografía Editorial',
        description:
          'Sets curados con luz natural, producto en uso y flatlays cálidos optimizados para tienda online, catálogo y redes.',
      },
      {
        title: 'Paquete Lanzamiento',
        description:
          'Combinación de 3 videos UGC + 10 fotografías editadas y entregas en crudo para cubrir todo un mes de campaña.',
      },
    ],
  },
  process: {
    eyebrow: '02 / DETRÁS DE CADA HISTORIA',
    titleLine1: 'Menos anuncio.',
    titleEmphasis: 'Más conexión.',
    intro:
      'El UGC pone las experiencias de las personas en el centro de la comunicación de una marca. Una mirada cercana, un detalle cotidiano, una historia que se siente real.',
    footnote: 'Proceso adaptable al alcance y calendario de cada colaboración.',
    steps: [
      {
        number: '01',
        title: 'Escuchamos',
        description:
          'Alineamos el objetivo de tu campaña, la audiencia ideal y el mensaje clave que quieres transmitir.',
      },
      {
        number: '02',
        title: 'Le damos forma',
        description:
          'Diseño el concepto visual, los hooks iniciales y un guión claro para aprobar juntas antes de grabar.',
      },
      {
        number: '03',
        title: 'Creamos y afinamos',
        description:
          'Producción cuidada con luz natural, edición limpia y entrega puntual lista para publicar o pautar.',
      },
    ],
  },
  about: {
    eyebrow: '03 / MUCHO GUSTO',
    titleLine1: 'La persona',
    titleEmphasis: 'tras la cámara.',
    intro: 'Daniela Morales · Creadora UGC en Guadalajara, México.',
    paragraphs: [
      'Creo contenido auténtico, cálido y con intención editorial para marcas de skincare, belleza, lifestyle y bienestar. Me apasiona transformar productos cotidianos en historias visuales que se sienten cercanas, honestas y memorables.',
      'Trabajo cada pieza desde la dirección creativa hasta la edición final, cuidando la luz, el ritmo y la voz de tu marca para que conecte con tu comunidad sin sentirse forzado.',
    ],
    highlights: [
      'Luz natural & dirección editorial',
      'Hooks pensados para retención',
      'Entregas listas para orgánico y ads',
    ],
    ctaLabel: 'Hagamos una historia juntas',
    imageMediaId: null,
    accentImageMediaId: null,
    imageUrl: '/images/daniela-lifestyle.webp',
    imageAlt: 'Daniela Morales en sesión editorial',
    accentImageUrl: '/images/daniela-camera.webp',
    accentImageAlt: 'Daniela Morales con cámara',
  },
  testimonials: {
    eyebrow: '04 / VOCES COMPARTIDAS',
    titleLine1: 'Las historias también',
    titleEmphasis: 'se cuentan de vuelta.',
    items: [
      {
        id: 't-1',
        quote:
          'Daniela entendió la estética de nuestra marca desde el primer brief. Sus reels lograron la mejor tasa de retención del trimestre.',
        author: 'Sofía Mendoza',
        role: 'Brand Manager',
        brand: 'Aura Botánica',
      },
      {
        id: 't-2',
        quote:
          'Cada toma se siente natural y aspiracional al mismo tiempo. La comunicación fue impecable y entregó antes de la fecha acordada.',
        author: 'Valeria Cruz',
        role: 'Fundadora',
        brand: 'Luma Skin',
      },
      {
        id: 't-3',
        quote:
          'Usamos sus fotografías y videos tanto en Instagram como en nuestra tienda online; el cambio en la percepción visual fue inmediato.',
        author: 'Andrea Navarro',
        role: 'Directora Creativa',
        brand: 'Casa Nube',
      },
    ],
  },
  contact: {
    eyebrow: 'EL SIGUIENTE CAPÍTULO',
    titleLine1: 'Tu marca.',
    titleEmphasis: 'Una nueva historia.',
    description:
      'Cuéntame sobre tu próximo lanzamiento o campaña y armemos una propuesta creativa pensada para tu audiencia.',
    email: 'hola@danielamorales.studio',
    availability: 'Agenda abierta · Colaboraciones y paquetes mensuales',
    location: 'Guadalajara, México · Envíos a todo el país',
    socials: [
      { label: 'Instagram', handle: '@danielamorales.ugc', url: 'https://instagram.com', icon: 'instagram' },
      { label: 'TikTok', handle: '@danielamorales.ugc', url: 'https://tiktok.com', icon: 'tiktok' },
      { label: 'Pinterest', handle: 'danielamorales', url: 'https://pinterest.com', icon: 'pinterest' },
    ],
  },
  tarifario: {
    enabled: true,
    year: '2026',
    eyebrow: 'TARIFARIO PRIVADO · 2026',
    creatorName: 'Daniela Morales',
    role: 'Creadora UGC & Estratega Digital',
    subtitle: 'UGC para marcas y negocios digitales',
    headline: 'Contenido UGC para marcas que buscan resultados.',
    subheadline: 'Diseñado para conectar y convertir.',
    metrics: [
      { value: '+4 años', label: 'Creando contenido UGC' },
      { value: '+100', label: 'Marcas colaboradoras' },
      { value: '4K', label: 'Cámara profesional & edición' },
    ],
    about: {
      eyebrow: 'QUIÉN ESTÁ DETRÁS DEL CONTENIDO',
      titleLine1: 'Enfoque comercial,',
      titleEmphasis: 'mirada auténtica.',
      paragraphs: [
        'Soy Daniela Morales, creadora de contenido UGC y estratega digital de 24 años. Me especializo en crear contenido con enfoque comercial que conecta de forma auténtica con la audiencia y genera resultados reales.',
        'Actualmente gestiono de forma integral las redes sociales de dos restaurantes y colaboro con una empresa automotriz, creando UGC enfocado en ventas, posicionamiento y comunidad.',
        'Trabajo con cámara profesional y cuido cada detalle visual para que cada marca no solo se vea bien, sino que convierta, conecte y se posicione. Desde reels orgánicos hasta campañas pautadas, adapto la estrategia a cada industria sin perder creatividad ni intención.',
      ],
      personalNote: 'Ah, y sí: amo los perros, grabarme y crear sin parar.',
    },
    packages: [
      {
        id: 'pkg-1',
        tier: 'package',
        name: '1 Video UGC',
        subtitle: 'Ideal para probar formato o lanzar un producto puntual',
        priceMxn: 2500,
        deliverables: [
          '1 guion personalizado',
          'Grabado en calidad profesional',
          'Edición vertical con subtítulos',
          '1 revisión incluida',
          'Entrega en 5 días hábiles',
        ],
      },
      {
        id: 'pkg-3',
        tier: 'package',
        badge: 'Ahorras $400 MXN',
        name: 'Paquete x3 Videos',
        subtitle: 'Variedad de ángulos y hooks para una campaña',
        priceMxn: 7100,
        originalPriceMxn: 7500,
        savingsLabel: 'Ahorras $400 MXN',
        deliverables: [
          '3 guiones con enfoque estratégico',
          'Grabados y editados con subtítulos',
          '1 revisión incluida por video',
        ],
      },
      {
        id: 'pkg-5',
        tier: 'package',
        badge: 'Ahorras $600 MXN',
        featured: true,
        name: 'Paquete x5 Videos',
        subtitle: 'Contenido estructurado para redes y pauta',
        priceMxn: 11900,
        originalPriceMxn: 12500,
        savingsLabel: 'Ahorras $600 MXN',
        deliverables: [
          'Planeación de contenido por video',
          'Edición profesional + captions sugeridos',
          '1 revisión incluida por video',
        ],
      },
      {
        id: 'pkg-10',
        tier: 'package',
        badge: 'Ahorras $2,000 MXN',
        name: 'Paquete x10 Videos',
        subtitle: 'Biblioteca completa para campañas y lanzamientos',
        priceMxn: 23000,
        originalPriceMxn: 25000,
        savingsLabel: 'Ahorras $2,000 MXN',
        deliverables: [
          'Asesoría básica en estrategia de publicación',
          'Organización por fechas y formato',
          'Entrega en carpeta editable por plataforma',
        ],
      },
    ],
    extras: [
      {
        id: 'extra-hook',
        name: 'Hook / CTA Extra',
        description: 'Variante adicional de apertura o cierre para pruebas A/B en anuncios.',
        priceMxn: 600,
      },
      {
        id: 'extra-rights',
        name: 'Derechos de Uso',
        description: 'Licencia de uso comercial para pauta digital (1 mes).',
        priceMxn: 500,
      },
      {
        id: 'extra-ads-4m',
        name: '4 Meses de Pauta',
        description: 'Extensión de derechos de uso en anuncios pagados durante 4 meses.',
        priceMxn: 1750,
      },
    ],
    monthlyPlans: [
      {
        id: 'plan-starter',
        tier: 'monthly',
        badge: 'Ideal para empezar',
        name: 'Plan Mensual Starter',
        subtitle: '4 videos UGC al mes',
        priceMxn: 8500,
        unitPriceLabel: '$2,125 MXN por video',
        savingsLabel: 'Ahorras $1,500 MXN vs individuales',
        deliverables: [
          '1 video por semana',
          'Hook + CTA sencillo',
          'Grabación y edición vertical',
          'Subtítulos incluidos',
          'Entrega semanal',
        ],
      },
      {
        id: 'plan-pro',
        tier: 'monthly',
        badge: 'Más contratado ★',
        featured: true,
        name: 'Plan Mensual Pro',
        subtitle: '12 videos UGC al mes',
        priceMxn: 26000,
        unitPriceLabel: '$2,166 MXN por video',
        savingsLabel: 'Ahorras $4,000 MXN',
        footnote: 'El equilibrio perfecto entre constancia, estrategia y conversión.',
        deliverables: [
          '3 videos por semana',
          'Hooks + CTA estratégicos',
          'Planeación por semanas',
          '1 ajuste por video',
          'Prioridad en entrega',
        ],
      },
      {
        id: 'plan-premium',
        tier: 'monthly',
        badge: 'Para marcas que escalan',
        name: 'Plan Mensual Premium',
        subtitle: '16 videos UGC al mes',
        priceMxn: 35000,
        unitPriceLabel: '$2,187 MXN por video',
        savingsLabel: 'Ahorras $5,000 MXN',
        deliverables: [
          '4 videos por semana',
          'Hooks + CTA optimizados',
          'Planeación estratégica mensual',
          '2 ajustes por video',
          'Prioridad en entrega',
        ],
      },
    ],
    clientMessages: [
      {
        id: 'msg-1',
        text: 'Me encantó, sigamos así! Puntualidad, calidad. Y si te llega a interesar, podemos extender otras 3 sesiones por otros 3 videos.',
        tag: 'Renovación de campaña',
      },
      {
        id: 'msg-2',
        text: 'Muchas gracias por los videos, están padrísimos! Le han gustado a todo el equipo. Te hago llegar el segundo pago y estamos en contacto para futuras colaboraciones.',
        tag: 'Entrega aprobada',
      },
      {
        id: 'msg-3',
        text: 'Nombre te quedaron perrrísimos! Muchas felicidades!',
        tag: 'Feedback de marca',
      },
      {
        id: 'msg-4',
        text: 'Ya los vi! Están fregones Dani! Todo me encanta, aprobadísimo.',
        tag: 'Aprobación en primera entrega',
      },
    ],
    cta: {
      eyebrow: 'SIGUIENTE PASO',
      titleLine1: '¿Creamos contenido',
      titleEmphasis: 'que conecte y venda?',
      description:
        'Escríbeme con el paquete o plan que mejor se ajuste a tus objetivos y armamos el plan ideal para tu marca.',
      email: 'hola@danielamorales.studio',
      notes: [
        'Todos los precios están expresados en pesos mexicanos (MXN).',
        'Los tiempos de entrega inician una vez recibido el producto y aprobado el guion.',
        'Disponible para envíos de producto a Guadalajara y proyectos remotos en todo México.',
      ],
    },
  },
};
