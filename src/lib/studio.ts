/* Shared studio model: real options only. The SVG preview, the controls and the
   cart snapshot all read from these definitions. */

export type SleeveLength = 'short' | 'long';

export type GarmentId = 'jersey' | 'shorts' | 'socks' | 'tracksuit';
export type KitMode = 'match' | 'separate';
export type KitViewMode = 'complete' | GarmentId;

export type SocksPattern = 'rings' | 'band' | 'hoops' | 'solid';
export const socksPatterns: { id: SocksPattern; label: string; detail: string }[] = [
  { id: 'rings', label: 'Twin rings', detail: 'Two classic rings below the cuff' },
  { id: 'band', label: 'Single band', detail: 'One wide band below the cuff' },
  { id: 'hoops', label: 'Hoops', detail: 'Thin repeated hoops down the calf' },
  { id: 'solid', label: 'No stripe', detail: 'Cuff and foot only' },
];

export type ShortsKey = 'shortsBody' | 'shortsPanel' | 'shortsWaist' | 'shortsTrim';
export type SocksKey = 'socksBody' | 'socksCuff' | 'socksStripe';
export type JacketKey =
  | 'tracksuitBody'
  | 'tracksuitSleeves'
  | 'tracksuitPanel'
  | 'tracksuitZip'
  | 'tracksuitCollar'
  | 'tracksuitCuff';
export type PantsKey = 'pantsBody' | 'pantsStripe' | 'pantsWaist' | 'pantsCuff' | 'pantsPocket';
export type TracksuitKey = JacketKey | PantsKey;
export type KitPartKey = ZoneKey | ShortsKey | SocksKey | TracksuitKey;

export const garments: { id: GarmentId; label: string }[] = [
  { id: 'jersey', label: 'Jersey' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'socks', label: 'Socks' },
  { id: 'tracksuit', label: 'Tracksuit' },
];

export const jacketZones: { key: JacketKey; label: string }[] = [
  { key: 'tracksuitBody', label: 'Jacket body' },
  { key: 'tracksuitSleeves', label: 'Sleeves' },
  { key: 'tracksuitPanel', label: 'Side panels' },
  { key: 'tracksuitZip', label: 'Zipper' },
  { key: 'tracksuitCollar', label: 'Collar' },
  { key: 'tracksuitCuff', label: 'Cuffs & hem' },
];

export const pantsZones: { key: PantsKey; label: string }[] = [
  { key: 'pantsBody', label: 'Trouser body' },
  { key: 'pantsStripe', label: 'Side stripe' },
  { key: 'pantsWaist', label: 'Waistband' },
  { key: 'pantsPocket', label: 'Pockets' },
  { key: 'pantsCuff', label: 'Ankle cuffs' },
];

export const shortsZones: { key: ShortsKey; label: string }[] = [
  { key: 'shortsBody', label: 'Shorts body' },
  { key: 'shortsPanel', label: 'Side panel' },
  { key: 'shortsWaist', label: 'Waistband' },
  { key: 'shortsTrim', label: 'Leg trim' },
];

export const socksZones: { key: SocksKey; label: string }[] = [
  { key: 'socksBody', label: 'Sock body' },
  { key: 'socksCuff', label: 'Upper cuff' },
  { key: 'socksStripe', label: 'Stripe, heel & toe' },
];

export type KitStyle = {
  id: string;
  label: string;
  detail: string;
  sleeve: SleeveLength;
};

export const kitStyles: KitStyle[] = [
  { id: 'match-short', label: 'Match Jersey', detail: 'Short sleeve match cut', sleeve: 'short' },
  { id: 'long-sleeve', label: 'Long Sleeve Jersey', detail: 'Full arm coverage', sleeve: 'long' },
  { id: 'training', label: 'Training Top', detail: 'Short sleeve training cut', sleeve: 'short' },
];

export type PatternId =
  | 'solid'
  | 'classic-stripes'
  | 'pinstripes'
  | 'hoops'
  | 'diagonal'
  | 'chevron'
  | 'geometric'
  | 'tonal'
  | 'halftone'
  | 'fade';

export type PatternDef = { id: PatternId; label: string; group: string };

export const patterns: PatternDef[] = [
  { id: 'solid', label: 'Solid', group: 'Minimal' },
  { id: 'classic-stripes', label: 'Classic stripes', group: 'Classic' },
  { id: 'pinstripes', label: 'Pinstripes', group: 'Classic' },
  { id: 'hoops', label: 'Hoops', group: 'Classic' },
  { id: 'diagonal', label: 'Diagonal panels', group: 'Geometric' },
  { id: 'chevron', label: 'Chevron', group: 'Geometric' },
  { id: 'geometric', label: 'Geometric', group: 'Geometric' },
  { id: 'tonal', label: 'Tonal lines', group: 'Tonal' },
  { id: 'halftone', label: 'Halftone dots', group: 'Tonal' },
  { id: 'fade', label: 'Fade', group: 'Performance' },
];

export type FontId = 'athletic' | 'classic' | 'modern';

export type FontDef = { id: FontId; label: string; family: string; weight: number; tracking: number };

export const fonts: FontDef[] = [
  { id: 'athletic', label: 'Athletic block', family: "'Arial Black', 'Arial Bold', Impact, sans-serif", weight: 900, tracking: 2 },
  { id: 'classic', label: 'Classic serif', family: "Georgia, 'Times New Roman', serif", weight: 700, tracking: 3 },
  { id: 'modern', label: 'Modern sans', family: "'Helvetica Neue', Helvetica, Arial, sans-serif", weight: 700, tracking: 6 },
];

export type LogoPlacement = 'left-chest' | 'right-chest' | 'center-chest' | 'sleeve' | 'upper-back';

export const logoPlacements: { id: LogoPlacement; label: string }[] = [
  { id: 'left-chest', label: 'Left chest' },
  { id: 'right-chest', label: 'Right chest' },
  { id: 'center-chest', label: 'Center chest' },
  { id: 'sleeve', label: 'Left sleeve' },
  { id: 'upper-back', label: 'Upper back' },
];

export type ColorOption = { name: string; hex: string };

export const colorOptions: ColorOption[] = [
  { name: 'Black', hex: '#0A0A0A' },
  { name: 'Charcoal', hex: '#262626' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Cream', hex: '#F5F0E1' },
  { name: 'Navy', hex: '#0B1E4B' },
  { name: 'Royal blue', hex: '#1D4ED8' },
  { name: 'Sky blue', hex: '#38BDF8' },
  { name: 'Red', hex: '#D92027' },
  { name: 'Maroon', hex: '#7F1D1D' },
  { name: 'Green', hex: '#15803D' },
  { name: 'Forest green', hex: '#064E3B' },
  { name: 'Yellow', hex: '#FACC15' },
  { name: 'Gold', hex: '#E1A928' },
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Grey', hex: '#9CA3AF' },
  { name: 'Purple', hex: '#7E22CE' },
  { name: 'Pink', hex: '#EC4899' },
  { name: 'Teal', hex: '#0D9488' },
];

export type ZoneKey = 'body' | 'sleeves' | 'collar' | 'shoulders' | 'sidePanel';

export const zones: { key: ZoneKey; label: string }[] = [
  { key: 'body', label: 'Main body' },
  { key: 'sleeves', label: 'Sleeves' },
  { key: 'collar', label: 'Collar' },
  { key: 'shoulders', label: 'Shoulder panels' },
  { key: 'sidePanel', label: 'Side panels' },
];

export type Palette = {
  name: string;
  body: string;
  sleeves: string;
  collar: string;
  shoulders: string;
  sidePanel: string;
  secondary: string;
  textColor: string;
  numberColor: string;
};

export const palettes: Palette[] = [
  {
    name: 'Midnight & Gold',
    body: '#0B1E4B', sleeves: '#0B1E4B', collar: '#E1A928', shoulders: '#E1A928', sidePanel: '#E1A928',
    secondary: '#E1A928', textColor: '#FFFFFF', numberColor: '#E1A928',
  },
  {
    name: 'Classic Black & White',
    body: '#0A0A0A', sleeves: '#0A0A0A', collar: '#FFFFFF', shoulders: '#0A0A0A', sidePanel: '#FFFFFF',
    secondary: '#FFFFFF', textColor: '#FFFFFF', numberColor: '#FFFFFF',
  },
  {
    name: 'Crimson & Obsidian',
    body: '#D92027', sleeves: '#0A0A0A', collar: '#0A0A0A', shoulders: '#0A0A0A', sidePanel: '#0A0A0A',
    secondary: '#0A0A0A', textColor: '#FFFFFF', numberColor: '#FFFFFF',
  },
  {
    name: 'Forest & Gold',
    body: '#15803D', sleeves: '#064E3B', collar: '#FACC15', shoulders: '#FACC15', sidePanel: '#064E3B',
    secondary: '#FACC15', textColor: '#FFFFFF', numberColor: '#FACC15',
  },
  {
    name: 'Royal & White',
    body: '#1D4ED8', sleeves: '#1D4ED8', collar: '#FFFFFF', shoulders: '#FFFFFF', sidePanel: '#FFFFFF',
    secondary: '#FFFFFF', textColor: '#FFFFFF', numberColor: '#FFFFFF',
  },
  {
    name: 'Ivory & Teal',
    body: '#F5F0E1', sleeves: '#0D9488', collar: '#0D9488', shoulders: '#0D9488', sidePanel: '#0D9488',
    secondary: '#0D9488', textColor: '#0D9488', numberColor: '#0D9488',
  },
  {
    name: 'Volt & Slate',
    body: '#262626', sleeves: '#262626', collar: '#FACC15', shoulders: '#FACC15', sidePanel: '#FACC15',
    secondary: '#FACC15', textColor: '#FFFFFF', numberColor: '#FACC15',
  },
  {
    name: 'Sunset Orange & Carbon',
    body: '#EA580C', sleeves: '#0A0A0A', collar: '#0A0A0A', shoulders: '#0A0A0A', sidePanel: '#0A0A0A',
    secondary: '#FFFFFF', textColor: '#FFFFFF', numberColor: '#FFFFFF',
  },
];

export const studioSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export type KitConfig = {
  productId: number;
  kitStyleId: string;
  body: string;
  sleeves: string;
  collar: string;
  shoulders: string;
  sidePanel: string;
  secondary: string;
  pattern: PatternId;
  patternIntensity: number;
  logo: string | null;
  logoPlacement: LogoPlacement;
  logoScale: number;
  playerName: string;
  playerNumber: string;
  teamName: string;
  font: FontId;
  textColor: string;
  numberColor: string;
  sizes: Record<string, number>;
  designName: string;
  kitMode: KitMode;
  shortsBody: string;
  shortsPanel: string;
  shortsWaist: string;
  shortsTrim: string;
  socksBody: string;
  socksCuff: string;
  socksStripe: string;
  shortsNumber: boolean;
  socksBrand: boolean;
  socksPattern: SocksPattern;
  tracksuitBody: string;
  tracksuitSleeves: string;
  tracksuitPanel: string;
  tracksuitZip: string;
  tracksuitCollar: string;
  tracksuitCuff: string;
  pantsBody: string;
  pantsStripe: string;
  pantsWaist: string;
  pantsCuff: string;
  pantsPocket: string;
  tracksuitMatch: boolean;
};

export const defaultConfig: KitConfig = {
  productId: 1,
  kitStyleId: 'match-short',
  body: '#0B1E4B',
  sleeves: '#0B1E4B',
  collar: '#E1A928',
  shoulders: '#E1A928',
  sidePanel: '#E1A928',
  secondary: '#E1A928',
  pattern: 'geometric',
  patternIntensity: 0.55,
  logo: null,
  logoPlacement: 'left-chest',
  logoScale: 1,
  playerName: '',
  playerNumber: '',
  teamName: 'KENEAN',
  font: 'athletic',
  textColor: '#FFFFFF',
  numberColor: '#E1A928',
  sizes: { M: 1 },
  designName: 'My Kenean kit',
  kitMode: 'match',
  shortsBody: '#0B1E4B',
  shortsPanel: '#E1A928',
  shortsWaist: '#E1A928',
  shortsTrim: '#E1A928',
  socksBody: '#0B1E4B',
  socksCuff: '#E1A928',
  socksStripe: '#E1A928',
  shortsNumber: true,
  socksBrand: true,
  socksPattern: 'rings',
  tracksuitBody: '#0B1E4B',
  tracksuitSleeves: '#0B1E4B',
  tracksuitPanel: '#E1A928',
  tracksuitZip: '#E1A928',
  tracksuitCollar: '#E1A928',
  tracksuitCuff: '#E1A928',
  pantsBody: '#0B1E4B',
  pantsStripe: '#E1A928',
  pantsWaist: '#E1A928',
  pantsCuff: '#E1A928',
  pantsPocket: '#E1A928',
  tracksuitMatch: true,
};

export type StudioProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  tag: string;
  description: string;
};

/* Cart snapshot for a custom kit. Stored inside the existing CartItem.custom field. */
export type CustomDesign = {
  palette: string;
  body: string;
  sleeves: string;
  collar: string;
  accent: string;
  text: string;
  number: string;
  playerName: string;
  playerNumber: string;
  crest: string | null;
  secondary?: string;
  sidePanel?: string;
  pattern?: string;
  kitStyle?: string;
  font?: string;
  logoPlacement?: string;
  sizes?: Record<string, number>;
  designName?: string;
  teamName?: string;
  kitMode?: string;
  garments?: string;
  shorts?: { body: string; panel: string; waist: string; trim: string };
  socks?: { body: string; cuff: string; stripe: string };
  tracksuit?: {
    jacketBody: string;
    sleeves: string;
    panel: string;
    zip: string;
    collar: string;
    cuff: string;
    pantsBody: string;
    pantsStripe: string;
    pantsWaist: string;
    pantsCuff: string;
    pantsPocket: string;
    matching: boolean;
  };
};

export function getGarmentLabel(id: GarmentId): string {
  return garments.find((item) => item.id === id)?.label ?? 'Jersey';
}

/* When the kit is matched, shorts and socks follow the jersey colours.
   A change to the jersey never overwrites a separate kit.
   For the tracksuit, jacket changes update the trousers only while the
   separate tracksuit match switch is on. Trouser choices never touch the jacket. */
export function coordinatedKit(patch: Partial<KitConfig>, base: KitConfig): Partial<KitConfig> {
  const next = { ...base, ...patch };
  let result: Partial<KitConfig> = { ...patch };

  const jerseyKeys: (keyof KitConfig)[] = [
    'body',
    'sleeves',
    'collar',
    'shoulders',
    'sidePanel',
    'secondary',
    'textColor',
    'numberColor',
    'kitMode',
  ];
  if (
    next.kitMode === 'match' &&
    patch.kitMode !== 'separate' &&
    jerseyKeys.some((key) => key in patch)
  ) {
    result = {
      ...result,
      shortsBody: next.body,
      shortsPanel: next.sidePanel,
      shortsWaist: next.collar,
      shortsTrim: next.collar,
      socksBody: next.body,
      socksCuff: next.collar,
      socksStripe: next.shoulders,
    };
  }

  const jacketKeys: (keyof KitConfig)[] = [
    'tracksuitBody',
    'tracksuitSleeves',
    'tracksuitPanel',
    'tracksuitCollar',
    'tracksuitCuff',
    'tracksuitZip',
  ];
  if (next.tracksuitMatch && (patch.tracksuitMatch === true || jacketKeys.some((key) => key in patch))) {
    result = {
      ...result,
      pantsBody: next.tracksuitBody,
      pantsStripe: next.tracksuitPanel,
      pantsWaist: next.tracksuitCollar,
      pantsCuff: next.tracksuitCuff,
      pantsPocket: next.tracksuitPanel,
    };
  }

  return result;
}

export function getKitStyle(id: string): KitStyle {
  return kitStyles.find((style) => style.id === id) ?? kitStyles[0];
}

export function getPattern(id: PatternId): PatternDef {
  return patterns.find((item) => item.id === id) ?? patterns[0];
}

export function getFont(id: FontId): FontDef {
  return fonts.find((item) => item.id === id) ?? fonts[0];
}

export function getPlacementLabel(id: LogoPlacement): string {
  return logoPlacements.find((item) => item.id === id)?.label ?? 'Left chest';
}

export function colorName(hex: string): string {
  return colorOptions.find((item) => item.hex.toUpperCase() === hex.toUpperCase())?.name ?? hex.toUpperCase();
}

export function totalQuantity(sizes: Record<string, number>): number {
  return Object.values(sizes).reduce((sum, value) => sum + (Number.isFinite(value) && value > 0 ? value : 0), 0);
}

export function sizeSummary(sizes: Record<string, number>): string {
  const parts = studioSizes
    .filter((size) => (sizes[size] ?? 0) > 0)
    .map((size) => `${size} x ${sizes[size]}`);
  return parts.join(', ');
}

export function validPlayerName(name: string): string {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9 .'-]/g, '')
    .slice(0, 14);
}

export function validPlayerNumber(value: string): string {
  return value.replace(/\D/g, '').slice(0, 2);
}

/* Clean an uploaded SVG string: remove active content and external references. */
export function sanitizeSvg(markup: string): string | null {
  try {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
    if (doc.querySelector('parsererror')) return null;
    doc.querySelectorAll('script, foreignObject, iframe, object, embed').forEach((node) => node.remove());
    doc.querySelectorAll('*').forEach((node) => {
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) node.removeAttribute(attr.name);
        if ((name === 'href' || name === 'xlink:href') && !/^(data:|#)/i.test(attr.value.trim())) {
          node.removeAttribute(attr.name);
        }
      }
    });
    /* Some exports have only a viewBox. The 3D logo texture needs a pixel size. */
    if (!root.getAttribute('width') || !root.getAttribute('height')) {
      const box = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
      const boxWidth = box.length === 4 && box[2] > 0 ? box[2] : 512;
      const boxHeight = box.length === 4 && box[3] > 0 ? box[3] : 512;
      const scale = Math.min(1, 512 / Math.max(boxWidth, boxHeight));
      root.setAttribute('width', String(Math.round(boxWidth * scale)));
      root.setAttribute('height', String(Math.round(boxHeight * scale)));
    }
    const serialized = new XMLSerializer().serializeToString(root);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
  } catch {
    return null;
  }
}
