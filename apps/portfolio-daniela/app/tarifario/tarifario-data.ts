export interface RatePackage {
  id: string;
  tier: 'package' | 'monthly';
  badge?: string;
  featured?: boolean;
  name: string;
  subtitle: string;
  priceMxn: number;
  originalPriceMxn?: number;
  savingsLabel?: string;
  unitPriceLabel?: string;
  footnote?: string;
  deliverables: string[];
}

export interface RateExtra {
  id: string;
  name: string;
  description: string;
  priceMxn: number;
}

export interface RateClientMessage {
  id: string;
  text: string;
  tag: string;
}

export interface TarifarioData {
  year: string;
  eyebrow: string;
  creatorName: string;
  role: string;
  subtitle: string;
  headline: string;
  subheadline: string;
  metrics: { value: string; label: string }[];
  about: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    paragraphs: string[];
    personalNote: string;
  };
  packages: RatePackage[];
  extras: RateExtra[];
  monthlyPlans: RatePackage[];
  clientMessages: RateClientMessage[];
  cta: {
    eyebrow: string;
    titleLine1: string;
    titleEmphasis: string;
    description: string;
    email: string;
    notes: string[];
  };
}

export const TARIFARIO_DATA: TarifarioData = {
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
};
