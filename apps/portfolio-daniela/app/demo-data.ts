import type { PublicPortfolio } from '@ugc/shared';

export interface DemoHeroData {
  brandMark: string;
  location: string;
  firstName: string;
  lastName: string;
  role: string;
  specialty: string;
  description: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  sealText: string;
  portraitUrl: string;
  portraitAlt: string;
  floatingFrames: {
    id: string;
    imageUrl: string;
    alt: string;
    tag: string;
    duration: string;
  }[];
  highlights: {
    value: string;
    label: string;
  }[];
}

export interface DemoProcessStep {
  number: string;
  title: string;
  description: string;
}

export interface DemoTestimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  brand: string;
}

export interface DemoSocialLink {
  label: string;
  handle: string;
  url: string;
}

export interface DemoFeaturedReel {
  id: string;
  brand: string;
  title: string;
  category: string;
  highlight: string;
  duration: string;
  videoUrl: string;
  posterUrl: string;
}

export interface DemoSiteContent {
  hero: DemoHeroData;
  ticker: string[];
  featuredReels: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    description: string;
    items: DemoFeaturedReel[];
  };
  portfolio: PublicPortfolio;
  process: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    intro: string;
    steps: DemoProcessStep[];
    footnote: string;
  };
  about: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    intro: string;
    paragraphs: string[];
    imageUrl: string;
    imageAlt: string;
    accentImageUrl: string;
    accentImageAlt: string;
    highlights: string[];
    ctaLabel: string;
  };
  testimonials: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    items: DemoTestimonial[];
  };
  contact: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    description: string;
    email: string;
    availability: string;
    location: string;
    socials: DemoSocialLink[];
  };
}

export const DEMO_SITE_CONTENT: DemoSiteContent = {
  hero: {
    brandMark: 'DM',
    location: 'GUADALAJARA, MÉXICO',
    firstName: 'DANIELA',
    lastName: 'MORALES',
    role: 'UGC CREATOR',
    specialty: 'CREATIVE STORYTELLER',
    description: 'Una mirada propia. Historias cercanas. Contenido que conecta personas y marcas.',
    ctaLabel: 'TRABAJEMOS JUNTOS',
    secondaryCtaLabel: 'VER PORTAFOLIO',
    sealText: 'STORYTELLING · UGC · CONTENIDO · ',
    portraitUrl: '/images/daniela-camera.webp',
    portraitAlt: 'Daniela sonriendo con su cámara',
    floatingFrames: [
      {
        id: 'frame-beauty',
        imageUrl: '/images/daniela-beauty.webp',
        alt: 'Escena editorial de rutina de skincare y belleza',
        tag: 'SKINCARE REEL',
        duration: '00:18',
      },
      {
        id: 'frame-lifestyle',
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
  },
  ticker: [
    'UNA MIRADA AUTÉNTICA',
    'HISTORIAS CON INTENCIÓN',
    'CONTENIDO QUE CONECTA',
    'ESTÉTICA EDITORIAL',
    'UGC QUE CONVIERTE',
  ],
  featuredReels: {
    eyebrow: 'COLABORACIONES DESTACADAS',
    titleLine1: 'Reels que',
    titleEmphasis: 'dejan huella.',
    description:
      'Una selección curada de campañas clave en formato vertical, creadas para captar atención en los primeros 3 segundos.',
    items: [
      {
        id: 'feat-1',
        brand: 'Aura Botánica',
        title: 'Lanzamiento Sérum Botánico',
        category: 'Skincare',
        highlight: 'Campaña principal · Orgánico & Ads',
        duration: '00:18',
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
        videoUrl: '/demo/videos/reel-wellness.mp4',
        posterUrl: '/demo/images/ugc-wellness.jpg',
      },
    ],
  },
  portfolio: {
    slug: 'daniela-morales',
    displayName: 'Daniela Morales',
    headline: 'UGC Creator & Creative Storyteller en Guadalajara',
    bio: 'Creo piezas visuales cálidas, honestas y con dirección editorial para marcas de skincare, belleza, lifestyle y bienestar. Combino la naturalidad de una recomendación real con la estética de una campaña cuidada al detalle.',
    categories: [
      { slug: 'skincare', name: 'Skincare' },
      { slug: 'beauty', name: 'Beauty' },
      { slug: 'lifestyle', name: 'Lifestyle' },
      { slug: 'wellness', name: 'Wellness' },
    ],
    items: [
      {
        slug: 'ritual-matutino-serum',
        title: 'Ritual Matutino · Sérum Botánico',
        description: 'Reel UGC con narrativa sensorial, luz natural de mañana y enfoque en textura de producto.',
        categorySlug: 'skincare',
        media: {
          url: '/demo/videos/reel-skincare.mp4',
          alt: 'Video UGC de rutina de sérum botánico con luz matutina',
          kind: 'video',
        },
        thumbnail: {
          url: '/demo/images/ugc-skincare.jpg',
          alt: 'Portada del reel Ritual Matutino Sérum Botánico',
          kind: 'image',
        },
      },
      {
        slug: 'textura-glow-natural',
        title: 'Luz de Mañana · Fotografía de Producto',
        description: 'Serie fotográfica minimalista sobre piedra travertino pensada para e-commerce y lanzamientos.',
        categorySlug: 'skincare',
        media: {
          url: '/demo/images/ugc-skincare.jpg',
          alt: 'Frasco de sérum facial sobre piedra travertino con luz natural',
          kind: 'image',
        },
        thumbnail: null,
      },
      {
        slug: 'esenciales-golden-hour',
        title: 'Esenciales de Golden Hour',
        description: 'Video corto tipo GRWM y unbox estético diseñado para retener en los primeros 3 segundos.',
        categorySlug: 'beauty',
        media: {
          url: '/demo/videos/reel-beauty.mp4',
          alt: 'Video UGC editorial de cosméticos en tonos rosados',
          kind: 'video',
        },
        thumbnail: {
          url: '/demo/images/ugc-beauty.jpg',
          alt: 'Portada del reel Esenciales de Golden Hour',
          kind: 'image',
        },
      },
      {
        slug: 'paleta-seda-rubor',
        title: 'Seda & Rubor · Flatlay Editorial',
        description: 'Composición de producto sobre lino marfil con sombras cálidas para redes y newsletters.',
        categorySlug: 'beauty',
        media: {
          url: '/demo/images/ugc-beauty.jpg',
          alt: 'Flatlay de gloss, rubor y cinta de seda sobre lino marfil',
          kind: 'image',
        },
        thumbnail: null,
      },
      {
        slug: 'pausa-matcha-guadalajara',
        title: 'Pausa de Café · Diario Visual',
        description: 'Storytelling lifestyle con ritmo pausado para marcas de hospitalidad, café y accesorios.',
        categorySlug: 'lifestyle',
        media: {
          url: '/demo/videos/reel-lifestyle.mp4',
          alt: 'Video UGC lifestyle de café helado y mañana soleada',
          kind: 'video',
        },
        thumbnail: {
          url: '/demo/images/ugc-lifestyle.jpg',
          alt: 'Portada del reel Pausa de Café',
          kind: 'image',
        },
      },
      {
        slug: 'manana-en-la-mesa',
        title: 'Mañanas Lentas · Editorial Lifestyle',
        description: 'Fotografía orgánica que integra el producto en un momento cotidiano aspiracional.',
        categorySlug: 'lifestyle',
        media: {
          url: '/demo/images/ugc-lifestyle.jpg',
          alt: 'Matcha helado, croissant y cámara analógica sobre mesa soleada',
          kind: 'image',
        },
        thumbnail: null,
      },
      {
        slug: 'ritual-calma-aroma',
        title: 'Calma en Casa · Vela & Joyería',
        description: 'Pieza vertical con encuadres íntimos y ritmo envolvente ideal para pauta en Meta y TikTok.',
        categorySlug: 'wellness',
        media: {
          url: '/demo/videos/reel-wellness.mp4',
          alt: 'Video UGC de vela artesanal y joyería minimalista',
          kind: 'video',
        },
        thumbnail: {
          url: '/demo/images/ugc-wellness.jpg',
          alt: 'Portada del reel Calma en Casa',
          kind: 'image',
        },
      },
      {
        slug: 'detalles-en-oro-ceramica',
        title: 'Detalles en Oro & Cerámica',
        description: 'Capturas de detalle con luz lateral suave para destacar acabados y materiales.',
        categorySlug: 'wellness',
        media: {
          url: '/demo/images/ugc-wellness.jpg',
          alt: 'Aretes dorados minimalistas y vela de cerámica con botánicos secos',
          kind: 'image',
        },
        thumbnail: null,
      },
    ],
    brands: [
      { name: 'Aura Botánica' },
      { name: 'Luma Skin' },
      { name: 'Casa Nube' },
      { name: 'Atelier Sol' },
      { name: 'Velvet Ritual' },
      { name: 'Marea Studio' },
    ],
    services: [
      {
        title: 'Video UGC & Reels',
        description: 'Guión, grabación en 4K vertical, edición dinámica con ganchos de retención y variantes listas para orgánico o pauta.',
      },
      {
        title: 'Fotografía Editorial',
        description: 'Sets curados con luz natural, producto en uso y flatlays cálidos optimizados para tienda online, catálogo y redes.',
      },
      {
        title: 'Paquete Lanzamiento',
        description: 'Combinación de 3 videos UGC + 10 fotografías editadas y entregas en crudo para cubrir todo un mes de campaña.',
      },
    ],
  },
  process: {
    eyebrow: '02 / DETRÁS DE CADA HISTORIA',
    titleLine1: 'Menos anuncio.',
    titleEmphasis: 'Más conexión.',
    intro: 'El UGC pone las experiencias de las personas en el centro de la comunicación de una marca. Una mirada cercana, un detalle cotidiano, una historia que se siente real.',
    steps: [
      {
        number: '01',
        title: 'Escuchamos',
        description: 'Alineamos el objetivo de tu campaña, la audiencia ideal y el mensaje clave que quieres transmitir.',
      },
      {
        number: '02',
        title: 'Le damos forma',
        description: 'Diseño el concepto visual, los hooks iniciales y un guión claro para aprobar juntas antes de grabar.',
      },
      {
        number: '03',
        title: 'Creamos y afinamos',
        description: 'Producción cuidada con luz natural, edición limpia y entrega puntual lista para publicar o pautar.',
      },
    ],
    footnote: 'Proceso adaptable al alcance y calendario de cada colaboración.',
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
    imageUrl: '/images/daniela-lifestyle.webp',
    imageAlt: 'Daniela Morales en sesión editorial',
    accentImageUrl: '/images/daniela-beauty.webp',
    accentImageAlt: 'Daniela Morales en toma de belleza y cuidado de piel',
    highlights: [
      'Luz natural & dirección editorial',
      'Hooks pensados para retención',
      'Entregas listas para orgánico y ads',
    ],
    ctaLabel: 'Hagamos una historia juntas',
  },
  testimonials: {
    eyebrow: '04 / VOCES COMPARTIDAS',
    titleLine1: 'Las historias también',
    titleEmphasis: 'se cuentan de vuelta.',
    items: [
      {
        id: 't-1',
        quote: 'Daniela entendió la estética de nuestra marca desde el primer brief. Sus reels lograron la mejor tasa de retención del trimestre.',
        author: 'Sofía Mendoza',
        role: 'Brand Manager',
        brand: 'Aura Botánica',
      },
      {
        id: 't-2',
        quote: 'Cada toma se siente natural y aspiracional al mismo tiempo. La comunicación fue impecable y entregó antes de la fecha acordada.',
        author: 'Valeria Cruz',
        role: 'Fundadora',
        brand: 'Luma Skin',
      },
      {
        id: 't-3',
        quote: 'Usamos sus fotografías y videos tanto en Instagram como en nuestra tienda online; el cambio en la percepción visual fue inmediato.',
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
    description: 'Cuéntame sobre tu próximo lanzamiento o campaña y armemos una propuesta creativa pensada para tu audiencia.',
    email: 'hola@danielamorales.studio',
    availability: 'Agenda abierta · Colaboraciones y paquetes mensuales',
    location: 'Guadalajara, México · Envíos a todo el país',
    socials: [
      { label: 'Instagram', handle: '@danielamorales.ugc', url: 'https://instagram.com' },
      { label: 'TikTok', handle: '@danielamorales.ugc', url: 'https://tiktok.com' },
      { label: 'Pinterest', handle: 'danielamorales', url: 'https://pinterest.com' },
    ],
  },
};
