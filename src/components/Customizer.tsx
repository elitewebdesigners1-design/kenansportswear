import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';

/* Three.js is heavy, so the 3D garment loads only when the studio opens. */
const Jersey3D = lazy(() =>
  import('@/components/Jersey3D').then((module) => ({ default: module.Jersey3D })),
);
import { getSupabaseClient } from '@/lib/supabase';
import {
  colorFamilies,
  colorName,
  colorOptions,
  coordinatedKit,
  defaultConfig,
  fonts,
  getFont,
  garments,
  getGarmentLabel,
  getKitStyle,
  getPattern,
  getPlacementLabel,
  jacketZones,
  kitStyles,
  logoPlacements,
  pantsZones,
  palettes,
  patterns,
  sanitizeSvg,
  shortsZones,
  sizeSummary,
  socksPatterns,
  socksZones,
  studioSizes,
  totalQuantity,
  validPlayerName,
  validPlayerNumber,
  zones,
  type CustomDesign,
  type FontId,
  type GarmentId,
  type KitConfig,
  type KitMode,
  type KitPartKey,
  type KitViewMode,
  type LogoPlacement,
  type Palette,
  type PatternId,
  type ShortsKey,
  type SocksKey,
  type SocksPattern,
  type StudioProduct,
  type TracksuitKey,
  type ZoneKey,
} from '@/lib/studio';

type StepId = 'kit' | 'colors' | 'patterns' | 'personalization' | 'sizes' | 'review';

const steps: { id: StepId; label: string }[] = [
  { id: 'kit', label: 'Kit' },
  { id: 'colors', label: 'Colors' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'personalization', label: 'Personalization' },
  { id: 'sizes', label: 'Size & Quantity' },
  { id: 'review', label: 'Review' },
];

const COLOR_STEP = 1;
const REVIEW_STEP = steps.length - 1;

const patternGroups = Array.from(new Set(patterns.map((item) => item.group))).map((group) => ({
  group,
  items: patterns.filter((item) => item.group === group),
}));

const PALETTE_KEYS = [
  'body',
  'sleeves',
  'collar',
  'shoulders',
  'sidePanel',
  'secondary',
  'textColor',
  'numberColor',
] as const;

type SavedDesign = {
  id: string;
  name: string;
  kit_type: string;
  configuration: Partial<KitConfig>;
};

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

function ColorControl({
  label,
  value,
  onChange,
  large = false,
  recent,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  large?: boolean;
  recent?: string[];
}) {
  const [hex, setHex] = useState(value.toUpperCase());
  useEffect(() => {
    setHex(value.toUpperCase());
  }, [value]);
  const applyHex = () => {
    const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (match) onChange(`#${match[1].toUpperCase()}`);
    else setHex(value.toUpperCase());
  };
  return (
    <fieldset className={`zone-color ${large ? 'zone-color-large' : ''}`}>
      <legend>
        <span>{label}</span>
        <span className="zone-color-current">
          <i style={{ background: value }} aria-hidden="true" />
          {colorName(value)}
        </span>
      </legend>
      <div className="swatch-families">
        {colorFamilies.map((family) => (
          <div className="swatch-family" key={family}>
            <span className="swatch-family-label">{family}</span>
            <div className="swatch-row" role="group" aria-label={`${label} ${family} colors`}>
              {colorOptions
                .filter((option) => option.family === family)
                .map((option) => {
                  const selected = value.toUpperCase() === option.hex.toUpperCase();
                  const light = option.hex === '#FFFFFF' || option.hex === '#F5F0E1' || option.hex === '#BFE3F2' || option.hex === '#A7F3D0' || option.hex === '#E8D8B0' || option.hex === '#E3D5B8' || option.hex === '#D9C7A0' || option.hex === '#C4B5FD' || option.hex === '#B8BDC4';
                  return (
                    <button
                      key={option.hex}
                      type="button"
                      title={option.name}
                      aria-label={`${label}: ${option.name}`}
                      aria-pressed={selected}
                      className={`swatch ${selected ? 'selected' : ''} ${light ? 'swatch-light' : ''}`}
                      style={{ background: option.hex }}
                      onClick={() => onChange(option.hex)}
                    />
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      <div className="swatch-row swatch-row-custom">
        <label className="swatch-custom" title="Pick a custom color">
          <input
            type="color"
            aria-label={`${label}: custom color`}
            value={value}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
          />
          <Plus size={14} />
          <span>Custom</span>
        </label>
      </div>
      <div className="color-inputs">
        <label className="hex-control">
          <span>Hex</span>
          <input
            value={hex}
            onChange={(event) => setHex(event.target.value.toUpperCase())}
            onBlur={applyHex}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyHex();
              }
            }}
            maxLength={7}
            spellCheck={false}
            aria-label={`${label} hex code`}
          />
        </label>
        {recent && recent.length > 0 && (
          <div className="recent-colors" role="group" aria-label={`Recent ${label} colors`}>
            <span>Recent</span>
            {recent.map((item) => (
              <button
                key={item}
                type="button"
                title={colorName(item)}
                aria-label={`${label}: recent ${colorName(item)}`}
                aria-pressed={value.toUpperCase() === item.toUpperCase()}
                className={`swatch ${value.toUpperCase() === item.toUpperCase() ? 'selected' : ''}`}
                style={{ background: item }}
                onClick={() => onChange(item)}
              />
            ))}
          </div>
        )}
      </div>
    </fieldset>
  );
}

export function KitStudio({
  products,
  onBack,
  onAdd,
}: {
  products: StudioProduct[];
  onBack: () => void;
  onAdd: (product: StudioProduct, size: string, custom: CustomDesign, quantity: number) => void;
}) {
  const [config, setConfig] = useState<KitConfig>(defaultConfig);
  const [stepIndex, setStepIndex] = useState(0);
  /* 0deg = front view, 90deg = side view, 180deg = back view. Drag the jersey to orbit it. */
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [resetToken, setResetToken] = useState(0);
  const [activeZone, setActiveZone] = useState<ZoneKey>('body');
  const [editGarment, setEditGarment] = useState<GarmentId>('jersey');
  const [completeKit, setCompleteKit] = useState(true);
  const [activeShorts, setActiveShorts] = useState<ShortsKey>('shortsBody');
  const [activeSocks, setActiveSocks] = useState<SocksKey>('socksBody');
  const [activeTracksuit, setActiveTracksuit] = useState<TracksuitKey>('tracksuitBody');
  const [tracksuitView, setTracksuitView] = useState<'full' | 'jacket' | 'trousers'>('full');
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [message, setMessage] = useState('');
  const [logoError, setLogoError] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const undoStack = useRef<KitConfig[]>([]);
  const redoStack = useRef<KitConfig[]>([]);
  const [historyTick, setHistoryTick] = useState(0);

  const step = steps[stepIndex].id;
  const view: 'front' | 'quarter' | 'side' | 'back' =
    rotation >= 180 ? 'back' : rotation >= 90 ? 'side' : rotation >= 45 ? 'quarter' : 'front';
  const product = products.find((item) => item.id === config.productId) ?? products[0];
  const kitStyle = getKitStyle(config.kitStyleId);
  const pattern = getPattern(config.pattern);
  const font = getFont(config.font);
  const quantity = totalQuantity(config.sizes);
  const sizesText = sizeSummary(config.sizes);
  const activePartLabel = zones.find((zone) => zone.key === activeZone)?.label ?? 'Main body';
  const activeShortsLabel = shortsZones.find((zone) => zone.key === activeShorts)?.label ?? 'Shorts body';
  const activeSocksLabel = socksZones.find((zone) => zone.key === activeSocks)?.label ?? 'Sock body';
  const activeTracksuitLabel =
    [...jacketZones, ...pantsZones].find((zone) => zone.key === activeTracksuit)?.label ?? 'Jacket body';
  const viewMode: KitViewMode = completeKit
    ? 'complete'
    : editGarment === 'tracksuit' && tracksuitView !== 'full'
      ? tracksuitView
      : editGarment;
  const canUndo = historyTick >= 0 && undoStack.current.length > 0;
  const canRedo = historyTick >= 0 && redoStack.current.length > 0;

  const update = (patch: Partial<KitConfig>, note?: string) => {
    undoStack.current = [...undoStack.current.slice(-49), config];
    redoStack.current = [];
    setConfig((current) => ({ ...current, ...coordinatedKit(patch, current) }));
    setAdded(false);
    setHistoryTick((value) => value + 1);
    if (note) setMessage(note);
  };

  /* Kit view: complete kit, or one garment at a time. */
  const showGarment = (id: GarmentId) => {
    setEditGarment(id);
    setCompleteKit(false);
    setTracksuitView('full');
  };
  const showCompleteKit = () => setCompleteKit(true);
  const showTracksuitPiece = (piece: 'full' | 'jacket' | 'trousers') => {
    setEditGarment('tracksuit');
    setCompleteKit(false);
    setTracksuitView(piece);
    setActiveTracksuit(piece === 'trousers' ? 'pantsBody' : 'tracksuitBody');
    if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
  };

  const setKitMode = (mode: KitMode) => {
    if (mode === config.kitMode) return;
    if (mode === 'match') update({ kitMode: 'match' }, 'Shorts and socks matched to the jersey colours.');
    else update({ kitMode: 'separate' }, 'Shorts and socks now keep their own colours.');
  };

  const setKitColor = (key: KitPartKey, value: string) => {
    update({ [key]: value } as Partial<KitConfig>);
    rememberColor(value);
  };

  const undo = () => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(config);
    setConfig(previous);
    setAdded(false);
    setHistoryTick((value) => value + 1);
    setMessage('Last change undone.');
  };

  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(config);
    setConfig(next);
    setAdded(false);
    setHistoryTick((value) => value + 1);
    setMessage('Change restored.');
  };

  const rememberColor = (value: string) =>
    setRecentColors((list) => [
      value.toUpperCase(),
      ...list.filter((item) => item.toUpperCase() !== value.toUpperCase()),
    ].slice(0, 8));

  const turnTo = (target: 0 | 45 | 90 | 180) => setRotation(target);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const panel = panelRef.current;
    if (panel?.requestFullscreen) {
      void panel.requestFullscreen().catch(() => setMessage('Full screen is not available in this browser.'));
    } else {
      setMessage('Full screen is not available in this browser.');
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const applyPalette = (name: string) => {
    const palette = palettes.find((item) => item.name === name);
    if (!palette) return;
    update({
      body: palette.body,
      sleeves: palette.sleeves,
      collar: palette.collar,
      shoulders: palette.shoulders,
      sidePanel: palette.sidePanel,
      secondary: palette.secondary,
      textColor: palette.textColor,
      numberColor: palette.numberColor,
    });
  };

  const isPaletteActive = (palette: Palette) =>
    PALETTE_KEYS.every((key) => palette[key].toUpperCase() === config[key].toUpperCase());

  const setZone = (zone: ZoneKey, value: string) => {
    update({ [zone]: value } as Partial<KitConfig>);
    rememberColor(value);
  };

  /* Studio search: real products, kits, patterns, colours, fonts and parts. */
  type SearchHit = { id: string; kind: string; label: string; hint: string; swatch?: string; apply: () => void };
  const searchHits: SearchHit[] = [];
  const q = query.trim().toLowerCase();
  if (q.length >= 2) {
    kitStyles.forEach((style) => {
      if (`${style.label} ${style.detail} kit cut`.toLowerCase().includes(q)) {
        searchHits.push({ id: `style-${style.id}`, kind: 'Kit', label: style.label, hint: style.detail, apply: () => { update({ kitStyleId: style.id }); setStepIndex(0); } });
      }
    });
    products.forEach((item) => {
      if (`${item.name} ${item.category} product`.toLowerCase().includes(q)) {
        searchHits.push({ id: `product-${item.id}`, kind: 'Product', label: item.name, hint: item.category, apply: () => { update({ productId: item.id }); setStepIndex(0); } });
      }
    });
    patterns.forEach((item) => {
      if (`${item.label} ${item.group} pattern`.toLowerCase().includes(q)) {
        searchHits.push({ id: `pattern-${item.id}`, kind: 'Pattern', label: item.label, hint: item.group, apply: () => { update({ pattern: item.id as PatternId }); setStepIndex(2); } });
      }
    });
    colorOptions.forEach((option) => {
      if (`${option.name} ${option.hex} colour color`.toLowerCase().includes(q)) {
        searchHits.push({ id: `color-${option.hex}`, kind: 'Colour', label: option.name, hint: `${activePartLabel} · ${option.hex}`, swatch: option.hex, apply: () => { setZone(activeZone, option.hex); setStepIndex(COLOR_STEP); } });
      }
    });
    fonts.forEach((item) => {
      if (`${item.label} font number name`.toLowerCase().includes(q)) {
        searchHits.push({ id: `font-${item.id}`, kind: 'Font', label: item.label, hint: 'Name and number font', apply: () => { update({ font: item.id as FontId }); setStepIndex(3); } });
      }
    });
    zones.forEach((zone) => {
      if (`${zone.label} part collar sleeve`.toLowerCase().includes(q)) {
        searchHits.push({ id: `zone-${zone.key}`, kind: 'Part', label: zone.label, hint: `Jersey · edit ${zone.label.toLowerCase()} colour`, apply: () => { setEditGarment('jersey'); setActiveZone(zone.key); setStepIndex(COLOR_STEP); } });
      }
    });
    shortsZones.forEach((zone) => {
      if (`${zone.label} shorts`.toLowerCase().includes(q)) {
        searchHits.push({ id: `zone-${zone.key}`, kind: 'Part', label: zone.label, hint: `Shorts · edit ${zone.label.toLowerCase()} colour`, apply: () => { setEditGarment('shorts'); setCompleteKit(false); setActiveShorts(zone.key); setStepIndex(COLOR_STEP); } });
      }
    });
    socksZones.forEach((zone) => {
      if (`${zone.label} socks`.toLowerCase().includes(q)) {
        searchHits.push({ id: `zone-${zone.key}`, kind: 'Part', label: zone.label, hint: `Socks · edit ${zone.label.toLowerCase()} colour`, apply: () => { setEditGarment('socks'); setCompleteKit(false); setActiveSocks(zone.key); setStepIndex(COLOR_STEP); } });
      }
    });
    jacketZones.forEach((zone) => {
      if (`${zone.label} tracksuit jacket`.toLowerCase().includes(q)) {
        searchHits.push({ id: `zone-${zone.key}`, kind: 'Part', label: zone.label, hint: `Tracksuit jacket · edit ${zone.label.toLowerCase()} colour`, apply: () => { setEditGarment('tracksuit'); setCompleteKit(false); setActiveTracksuit(zone.key); setStepIndex(COLOR_STEP); } });
      }
    });
    pantsZones.forEach((zone) => {
      if (`${zone.label} tracksuit trousers`.toLowerCase().includes(q)) {
        searchHits.push({ id: `zone-${zone.key}`, kind: 'Part', label: zone.label, hint: `Tracksuit trousers · edit ${zone.label.toLowerCase()} colour`, apply: () => { setEditGarment('tracksuit'); setCompleteKit(false); setActiveTracksuit(zone.key); setStepIndex(COLOR_STEP); } });
      }
    });
  }

  /* Pick a part on the jersey or in the parts row. It opens the color step. */
  const selectZone = (zone: ZoneKey) => {
    setActiveZone(zone);
    if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
  };

  const onGarmentZone = (zone: ZoneKey) => {
    selectZone(zone);
  };

  const resetView = () => {
    setZoom(1);
    turnTo(0);
    setResetToken((value) => value + 1);
  };

  const resetDesign = () => {
    undoStack.current = [];
    redoStack.current = [];
    setHistoryTick((value) => value + 1);
    setConfig(defaultConfig);
    setRotation(0);
    setZoom(1);
    setResetToken((value) => value + 1);
    setActiveZone('body');
    setEditGarment('jersey');
    setCompleteKit(true);
    setMessage('Design reset to the default studio kit.');
    setLogoError('');
    setAdded(false);
  };

  /* Saved designs: Supabase when configured, otherwise this browser only. */
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      try {
        const local = localStorage.getItem('kenean-saved-designs');
        if (local) setSavedDesigns(JSON.parse(local) as SavedDesign[]);
      } catch {
        setSavedDesigns([]);
      }
      return;
    }
    void client
      .from('saved_kit_designs')
      .select('id, name, kit_type, configuration')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setSavedDesigns(data as SavedDesign[]);
      });
  }, []);

  const saveDesign = async () => {
    const name = config.designName.trim() || 'Untitled kit';
    const saved: SavedDesign = {
      id: crypto.randomUUID(),
      name,
      kit_type: kitStyle.label,
      configuration: { ...config, designName: name },
    };
    const client = getSupabaseClient();
    if (client) {
      const { error } = await client.from('saved_kit_designs').insert({
        name: saved.name,
        kit_type: saved.kit_type,
        configuration: saved.configuration,
      });
      if (error) {
        setMessage('Could not save the design to the database. It was not saved.');
        return;
      }
    }
    const next = [saved, ...savedDesigns].slice(0, 12);
    setSavedDesigns(next);
    localStorage.setItem('kenean-saved-designs', JSON.stringify(next));
    setMessage(`Design "${name}" saved.`);
  };

  const loadDesign = (saved: SavedDesign) => {
    setConfig((current) => ({ ...defaultConfig, ...current, ...saved.configuration, designName: saved.name }));
    setMessage(`Design "${saved.name}" loaded.`);
    setAdded(false);
  };

  const handleLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLogoError('');
    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      setLogoError('Use a PNG, JPEG, WebP or SVG file.');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('The logo file must be 2 MB or smaller.');
      return;
    }
    setLogoBusy(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setLogoBusy(false);
      setLogoError('The logo file could not be read. Try again.');
    };
    reader.onload = () => {
      setLogoBusy(false);
      const result = String(reader.result);
      if (file.type === 'image/svg+xml') {
        const clean = sanitizeSvg(result);
        if (!clean) {
          setLogoError('This SVG file is not valid. Export it again and retry.');
          return;
        }
        update({ logo: clean });
      } else {
        update({ logo: result });
      }
      setMessage('Logo uploaded. Place it with the position and size controls.');
    };
    if (file.type === 'image/svg+xml') reader.readAsText(file);
    else reader.readAsDataURL(file);
  };

  const addToCart = () => {
    if (quantity < 1) {
      setMessage('Add at least one size with a quantity above zero.');
      setStepIndex(4);
      return;
    }
    const paletteLabel = `Custom ${kitStyle.label} + shorts, socks and tracksuit / ${pattern.label}`;
    const custom: CustomDesign = {
      palette: paletteLabel,
      body: config.body,
      sleeves: config.sleeves,
      collar: config.collar,
      accent: config.shoulders,
      text: config.textColor,
      number: config.numberColor,
      playerName: config.playerName.trim() || 'No name',
      playerNumber: config.playerNumber.trim() || 'No number',
      crest: config.logo,
      secondary: config.secondary,
      sidePanel: config.sidePanel,
      pattern: pattern.label,
      patternIntensity: config.patternIntensity,
      patternScale: config.patternScale ?? 1,
      kitStyle: kitStyle.label,
      font: font.label,
      logoPlacement: getPlacementLabel(config.logoPlacement),
      sizes: { ...config.sizes },
      designName: config.designName.trim() || 'Custom kit',
      teamName: config.teamName.trim(),
      kitMode: config.kitMode === 'match' ? 'Matched complete kit' : 'Customized separately',
      garments: 'Jersey, shorts, socks and tracksuit',
      shorts: { body: config.shortsBody, panel: config.shortsPanel, waist: config.shortsWaist, trim: config.shortsTrim },
      socks: { body: config.socksBody, cuff: config.socksCuff, stripe: config.socksStripe },
      tracksuit: {
        jacketBody: config.tracksuitBody,
        sleeves: config.tracksuitSleeves,
        panel: config.tracksuitPanel,
        zip: config.tracksuitZip,
        collar: config.tracksuitCollar,
        cuff: config.tracksuitCuff,
        pantsBody: config.pantsBody,
        pantsStripe: config.pantsStripe,
        pantsWaist: config.pantsWaist,
        pantsCuff: config.pantsCuff,
        pantsPocket: config.pantsPocket,
        matching: config.tracksuitMatch,
      },
    };
    onAdd(
      {
        ...product,
        id: product.id,
        name: `${product.name} — Custom`,
        tag: 'Custom studio',
        price: 0,
        description: `${kitStyle.label}, ${pattern.label} pattern. Jersey, shorts, socks and tracksuit. ${sizesText}.`,
      },
      sizesText,
      custom,
      quantity,
    );
    setAdded(true);
    setMessage('Custom design added to your bag.');
  };

  const totalSteps = steps.length;
  const atFirst = stepIndex === 0;
  const atLast = stepIndex === totalSteps - 1;
  const designName = config.designName.trim() || 'Untitled kit';

  const summaryRows = useMemo(
    () => [
      ['Product', product.name],
      ['Kit style', kitStyle.label],
      ['Garments', 'Jersey, shorts, socks and tracksuit'],
      ['Kit matching', config.kitMode === 'match' ? 'Complete kit matched' : 'Customized separately'],
      ['Jersey body', colorName(config.body)],
      ['Sleeves', colorName(config.sleeves)],
      ['Collar', colorName(config.collar)],
      ['Shoulder panels', colorName(config.shoulders)],
      ['Jersey side panels', colorName(config.sidePanel)],
      ['Shorts', `${colorName(config.shortsBody)} · side ${colorName(config.shortsPanel)} · waist ${colorName(config.shortsWaist)} · trim ${colorName(config.shortsTrim)}`],
      ['Socks', `${colorName(config.socksBody)} · cuff ${colorName(config.socksCuff)} · stripe, heel and toe ${colorName(config.socksStripe)}`],
      ['Sock design', socksPatterns.find((item) => item.id === config.socksPattern)?.label ?? 'Twin rings'],
      [
        'Tracksuit jacket',
        `${colorName(config.tracksuitBody)} · sleeves ${colorName(config.tracksuitSleeves)} · panels ${colorName(config.tracksuitPanel)} · zip ${colorName(config.tracksuitZip)} · collar ${colorName(config.tracksuitCollar)} · cuffs ${colorName(config.tracksuitCuff)}`,
      ],
      [
        'Tracksuit trousers',
        `${colorName(config.pantsBody)} · stripe ${colorName(config.pantsStripe)} · waist ${colorName(config.pantsWaist)} · pockets ${colorName(config.pantsPocket)} · cuffs ${colorName(config.pantsCuff)}`,
      ],
      ['Tracksuit matching', config.tracksuitMatch ? 'Trousers follow the jacket' : 'Jacket and trousers independent'],
      ['Pattern', `${pattern.label} (${Math.round(config.patternIntensity * 100)}% strength, ${Math.round((config.patternScale ?? 1) * 100)}% scale). Jersey, shorts, tracksuit jacket and trousers share it.`],
      ['Logo', config.logo ? `Uploaded, ${getPlacementLabel(config.logoPlacement)}` : 'None'],
      ['Player name', config.playerName.trim() || 'None'],
      ['Number', config.playerNumber.trim() || 'None'],
      ['Shorts number', config.shortsNumber && config.playerNumber.trim() ? 'Yes, right leg' : 'None'],
      ['Sock wordmark', config.socksBrand ? 'KENEAN' : 'None'],
      ['Font', font.label],
      ['Sizes', sizesText || 'None selected'],
    ],
    [product.name, kitStyle.label, config, pattern, font.label, sizesText],
  );

  return (
    <section className="studio-page kit-studio">
      <div className="studio-head">
        <button className="back-link" onClick={onBack}>
          <ArrowLeft size={15} /> Back
        </button>
        <p className="eyebrow">KENEAN SPORTS / KIT STUDIO</p>
        <h1>
          YOUR GAME.
          <br />
          <span>YOUR DESIGN.</span>
        </h1>
        <p>Build your football kit step by step. Every choice shows on the garment preview at once.</p>
      </div>

      <div className="studio-workspace">
        {/* ---------- Garment preview ---------- */}
        <div className="studio-preview-panel" ref={panelRef}>
          <div className="studio-preview-top">
            <span className="eyebrow">Garment preview</span>
            <div className="preview-top-actions">
              <span className="studio-preview-note">3D garment · drag to rotate</span>
              <button type="button" className="ghost-button preview-full" onClick={toggleFullscreen} aria-pressed={fullscreen}>
                {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {fullscreen ? 'Exit' : 'Full screen'}
              </button>
            </div>
          </div>

          <div className="kit-stage">
            <div className="kit-stage-glow" aria-hidden="true" />
            <Suspense
              fallback={
                <div className="kit-3d-loading" role="status">
                  Loading 3D garment…
                </div>
              }
            >
              <Jersey3D
                config={config}
                view={view}
                zoom={zoom}
                focus={viewMode}
                resetToken={resetToken}
                activeZone={step === 'colors' && editGarment === 'jersey' ? activeZone : null}
                onZoneSelect={onGarmentZone}
              />
            </Suspense>
          </div>

                    {/* Kit view: complete kit or a single garment */}
          <div className="garment-tabs kit-view-tabs" role="group" aria-label="Kit view">
            <button
              type="button"
              className={viewMode === 'complete' ? 'active' : ''}
              aria-pressed={viewMode === 'complete'}
              onClick={showCompleteKit}
            >
              Complete kit
            </button>
            {garments.map((item) => (
              <button
                key={item.id}
                type="button"
                className={viewMode === item.id ? 'active' : ''}
                aria-pressed={viewMode === item.id}
                onClick={() => showGarment(item.id)}
              >
                {item.label}
              </button>
            ))}
            {editGarment === 'tracksuit' && (
              <>
                <button
                  type="button"
                  className={viewMode === 'jacket' ? 'active' : ''}
                  aria-pressed={viewMode === 'jacket'}
                  onClick={() => showTracksuitPiece('jacket')}
                >
                  Jacket
                </button>
                <button
                  type="button"
                  className={viewMode === 'trousers' ? 'active' : ''}
                  aria-pressed={viewMode === 'trousers'}
                  onClick={() => showTracksuitPiece('trousers')}
                >
                  Trousers
                </button>
              </>
            )}
          </div>

          {/* Parts for the garment being edited */}
          <div className="parts-dock" role="group" aria-label="Kit parts">
            <span className="parts-label">Parts</span>
            {editGarment === 'jersey' &&
              zones.map((zone) => {
                const selected = activeZone === zone.key;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    className={`part-chip ${selected ? 'active' : ''}`}
                    aria-pressed={selected}
                    onClick={() => selectZone(zone.key)}
                  >
                    <i style={{ background: config[zone.key] }} aria-hidden="true" />
                    <span>{zone.label}</span>
                  </button>
                );
              })}
            {editGarment === 'shorts' &&
              shortsZones.map((zone) => {
                const selected = activeShorts === zone.key;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    className={`part-chip ${selected ? 'active' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setActiveShorts(zone.key);
                      if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
                    }}
                  >
                    <i style={{ background: config[zone.key] }} aria-hidden="true" />
                    <span>{zone.label}</span>
                  </button>
                );
              })}
            {editGarment === 'socks' &&
              socksZones.map((zone) => {
                const selected = activeSocks === zone.key;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    className={`part-chip ${selected ? 'active' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setActiveSocks(zone.key);
                      if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
                    }}
                  >
                    <i style={{ background: config[zone.key] }} aria-hidden="true" />
                    <span>{zone.label}</span>
                  </button>
                );
              })}
            {editGarment === 'tracksuit' &&
              [...jacketZones, ...pantsZones].map((zone) => {
                const selected = activeTracksuit === zone.key;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    className={`part-chip ${selected ? 'active' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setActiveTracksuit(zone.key);
                      if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
                    }}
                  >
                    <i style={{ background: config[zone.key] }} aria-hidden="true" />
                    <span>{zone.label}</span>
                  </button>
                );
              })}
          </div>

          <div className="studio-preview-controls">
            <div className="view-toggle" role="group" aria-label="Garment view">
              <button type="button" className={view === 'front' ? 'active' : ''} aria-pressed={view === 'front'} onClick={() => turnTo(0)}>
                Front
              </button>
              <button type="button" className={view === 'quarter' ? 'active' : ''} aria-pressed={view === 'quarter'} onClick={() => turnTo(45)}>
                3/4
              </button>
              <button type="button" className={view === 'side' ? 'active' : ''} aria-pressed={view === 'side'} onClick={() => turnTo(90)}>
                Side
              </button>
              <button type="button" className={view === 'back' ? 'active' : ''} aria-pressed={view === 'back'} onClick={() => turnTo(180)}>
                Back
              </button>
            </div>
            <div className="zoom-controls" role="group" aria-label="Zoom">
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.8, Number((value - 0.1).toFixed(2))))}>
                <Minus size={14} />
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5, Number((value + 0.1).toFixed(2))))}>
                <Plus size={14} />
              </button>
            </div>
            <button type="button" className="ghost-button" onClick={resetView}>
              <RotateCcw size={14} /> Reset view
            </button>
          </div>

          {step !== 'review' && (
            <div className="design-strip">
              <div>
                <strong>{designName}</strong>
                <span>
                  {kitStyle.label} · {config.kitMode === 'match' ? 'Matched kit' : 'Separate kit'} · {quantity}{' '}
                  {quantity === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
              <button type="button" className="ghost-button" onClick={() => setStepIndex(REVIEW_STEP)}>
                Review <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>

        {/* ---------- Step panel ---------- */}
        <div className="studio-panel-column">
          <div className="studio-step-head">
            <div>
              <p className="eyebrow">
                Step {String(stepIndex + 1).padStart(2, '0')} / {String(totalSteps).padStart(2, '0')}
              </p>
              <h2>{steps[stepIndex].label}</h2>
              {step === 'colors' && (
                <p className="editing-tag">
                  Editing: {getGarmentLabel(editGarment)} · {completeKit ? 'complete kit view' : 'single garment'}
                </p>
              )}
            </div>
            <div className="step-head-actions">
              <button type="button" className="ghost-button icon-button" aria-label="Undo last change" title="Undo" disabled={!canUndo} onClick={undo}>
                <Undo2 size={14} />
              </button>
              <button type="button" className="ghost-button icon-button" aria-label="Redo last change" title="Redo" disabled={!canRedo} onClick={redo}>
                <Redo2 size={14} />
              </button>
              <button type="button" className="ghost-button" onClick={resetDesign}>
                <RotateCcw size={14} /> Reset design
              </button>
            </div>
          </div>

          <div className="step-progress" aria-hidden="true">
            <i style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }} />
          </div>

          <div className="studio-search">
            <label className="studio-search-box">
              <Search size={14} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search kits, patterns, colours, fonts"
                aria-label="Search studio options"
              />
              {query && (
                <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQuery('')}>
                  <X size={13} />
                </button>
              )}
            </label>
            {q.length >= 2 && (
              <div className="studio-search-results">
                {searchHits.length === 0 ? (
                  <p className="search-empty">No match for "{query.trim()}". Try a kit, pattern, colour or font.</p>
                ) : (
                  searchHits.slice(0, 12).map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      className="search-hit"
                      onClick={() => {
                        hit.apply();
                        setQuery('');
                      }}
                    >
                      {hit.swatch ? <i style={{ background: hit.swatch }} aria-hidden="true" /> : null}
                      <span>
                        <strong>{hit.label}</strong>
                        <small>
                          {hit.kind} · {hit.hint}
                        </small>
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <ol className="step-track" aria-label="Design steps">
            {steps.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={index === stepIndex ? 'active' : index < stepIndex ? 'done' : ''}
                  aria-current={index === stepIndex ? 'step' : undefined}
                  onClick={() => setStepIndex(index)}
                >
                  <span>{index < stepIndex ? <Check size={12} /> : String(index + 1).padStart(2, '0')}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>

          <div className="studio-step-body">
            {step === 'kit' && (
              <>
                <h3 className="step-title">Select your kit</h3>
                <p className="step-help">Choose a product from the Kenean collection, then pick the cut.</p>
                <div className="kit-product-grid">
                  {products.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`kit-product-card ${config.productId === item.id ? 'selected' : ''}`}
                      aria-pressed={config.productId === item.id}
                      onClick={() => update({ productId: item.id })}
                    >
                      <img src={item.image} alt="" />
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.category}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <span className="detail-label field-gap">Cut</span>
                <div className="option-grid">
                  {kitStyles.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={config.kitStyleId === item.id ? 'selected' : ''}
                      aria-pressed={config.kitStyleId === item.id}
                      onClick={() => update({ kitStyleId: item.id })}
                    >
                      {item.label}
                      <small>{item.detail}</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 'colors' && (
              <>
                <h3 className="step-title">Choose your colors</h3>
                <p className="step-help">
                  Pick the garment to edit, then pick a part and a color. Only that part changes. The other parts stay as
                  they are.
                </p>
                <div className="garment-tabs" role="group" aria-label="Garment to edit">
                  {garments.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={editGarment === item.id ? 'active' : ''}
                      aria-pressed={editGarment === item.id}
                      onClick={() => showGarment(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {editGarment !== 'tracksuit' && (
                <div className="kit-mode">
                  <span className="detail-label">Complete kit matching</span>
                  <div className="option-grid kit-mode-options" role="group" aria-label="Kit coordination">
                    <button
                      type="button"
                      className={config.kitMode === 'match' ? 'selected' : ''}
                      aria-pressed={config.kitMode === 'match'}
                      onClick={() => setKitMode('match')}
                    >
                      Match Complete Kit
                      <small>Shorts and socks follow the jersey colors</small>
                    </button>
                    <button
                      type="button"
                      className={config.kitMode === 'separate' ? 'selected' : ''}
                      aria-pressed={config.kitMode === 'separate'}
                      onClick={() => setKitMode('separate')}
                    >
                      Customize Separately
                      <small>Shorts and socks keep their own colors</small>
                    </button>
                  </div>
                  <p className="panel-note">
                    {config.kitMode === 'match'
                      ? 'Matching is on. A jersey color change also updates the shorts and socks. Switch to Customize Separately to keep them independent.'
                      : 'Customize Separately is on. Shorts and socks keep their own colors when the jersey changes.'}
                  </p>
                </div>
                )}
                {editGarment === 'jersey' && (
                <>
                <span className="detail-label field-gap">Jersey parts</span>
                <div className="part-cards" role="group" aria-label="Garment parts">
                  {zones.map((zone) => {
                    const selected = activeZone === zone.key;
                    return (
                      <button
                        key={zone.key}
                        type="button"
                        className={`part-card ${selected ? 'active' : ''}`}
                        aria-pressed={selected}
                        onClick={() => setActiveZone(zone.key)}
                      >
                        <i style={{ background: config[zone.key] }} aria-hidden="true" />
                        <span>
                          <strong>{zone.label}</strong>
                          <small>{colorName(config[zone.key])}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="active-part-panel">
                  <ColorControl
                    key={activeZone}
                    label={`${activePartLabel} color`}
                    value={config[activeZone]}
                    onChange={(value) => setZone(activeZone, value)}
                    recent={recentColors}
                    large
                  />
                </div>
                <span className="detail-label field-gap">Quick palettes</span>
                <p className="step-help palette-help">A palette sets all parts at once. You can still change any part after.</p>
                <div className="palette-grid">
                  {palettes.map((palette) => {
                    const active = isPaletteActive(palette);
                    return (
                      <button
                        key={palette.name}
                        type="button"
                        className={active ? 'selected' : ''}
                        aria-pressed={active}
                        onClick={() => applyPalette(palette.name)}
                      >
                        <span className="palette-swatches">
                          <i style={{ background: palette.body }} />
                          <i style={{ background: palette.sleeves }} />
                          <i style={{ background: palette.collar }} />
                          <i style={{ background: palette.secondary }} />
                        </span>
                        <strong>{palette.name}</strong>
                      </button>
                    );
                  })}
                </div>
                </>
                )}

                {editGarment === 'shorts' && (
                  <>
                    <span className="detail-label field-gap">Shorts parts</span>
                    <div className="part-cards" role="group" aria-label="Shorts parts">
                      {shortsZones.map((zone) => {
                        const selected = activeShorts === zone.key;
                        return (
                          <button
                            key={zone.key}
                            type="button"
                            className={`part-card ${selected ? 'active' : ''}`}
                            aria-pressed={selected}
                            onClick={() => setActiveShorts(zone.key)}
                          >
                            <i style={{ background: config[zone.key] }} aria-hidden="true" />
                            <span>
                              <strong>{zone.label}</strong>
                              <small>{colorName(config[zone.key])}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="active-part-panel">
                      <ColorControl
                        key={activeShorts}
                        label={`${activeShortsLabel} color`}
                        value={config[activeShorts]}
                        onChange={(value) => setKitColor(activeShorts, value)}
                        recent={recentColors}
                        large
                      />
                    </div>
                    <p className="panel-note kit-part-note">
                      The shorts use the jersey pattern ({pattern.label}) with the pattern color. The shape has a gathered
                      waist, a ribbed waistband, two legs with drape folds, side panels, seams and hem trim.
                    </p>
                  </>
                )}

                {editGarment === 'tracksuit' && (
                  <>
                    <div className="kit-mode">
                      <span className="detail-label">Jacket and trousers matching</span>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={config.tracksuitMatch}
                          onChange={(event) => {
                            update(
                              { tracksuitMatch: event.target.checked },
                              event.target.checked
                                ? 'Trousers now follow the jacket colours.'
                                : 'Jacket and trousers now keep their own colours.',
                            );
                          }}
                        />
                        <span>Match the trousers to the jacket automatically</span>
                      </label>
                      <p className="panel-note">
                        {config.tracksuitMatch
                          ? 'Matching is on. A jacket colour change also updates the trousers. Turn it off to keep the trousers as you set them.'
                          : 'Matching is off. Jacket and trousers keep their own colours. A jacket change never overwrites the trousers.'}
                      </p>
                    </div>
                    <span className="detail-label field-gap">Jacket parts</span>
                    <div className="part-cards" role="group" aria-label="Tracksuit jacket parts">
                      {jacketZones.map((zone) => {
                        const selected = activeTracksuit === zone.key;
                        return (
                          <button
                            key={zone.key}
                            type="button"
                            className={`part-card ${selected ? 'active' : ''}`}
                            aria-pressed={selected}
                            onClick={() => setActiveTracksuit(zone.key)}
                          >
                            <i style={{ background: config[zone.key] }} aria-hidden="true" />
                            <span>
                              <strong>{zone.label}</strong>
                              <small>{colorName(config[zone.key])}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="detail-label field-gap">Trouser parts</span>
                    <div className="part-cards" role="group" aria-label="Tracksuit trouser parts">
                      {pantsZones.map((zone) => {
                        const selected = activeTracksuit === zone.key;
                        return (
                          <button
                            key={zone.key}
                            type="button"
                            className={`part-card ${selected ? 'active' : ''}`}
                            aria-pressed={selected}
                            onClick={() => setActiveTracksuit(zone.key)}
                          >
                            <i style={{ background: config[zone.key] }} aria-hidden="true" />
                            <span>
                              <strong>{zone.label}</strong>
                              <small>{colorName(config[zone.key])}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="active-part-panel">
                      <ColorControl
                        key={activeTracksuit}
                        label={`${activeTracksuitLabel} color`}
                        value={config[activeTracksuit]}
                        onChange={(value) => setKitColor(activeTracksuit, value)}
                        recent={recentColors}
                        large
                      />
                    </div>
                    <p className="panel-note kit-part-note">
                      The tracksuit is a real two-piece set: zip jacket with stand collar, full sleeves, ribbed cuffs and hem, side
                      panels and pockets, over full-length trousers with waistband, drawstring, knee folds, side stripes, pockets and
                      ankle cuffs. The pattern follows the jacket and trousers colours.
                    </p>
                  </>
                )}

                {editGarment === 'socks' && (
                  <>
                    <span className="detail-label field-gap">Socks parts</span>
                    <div className="part-cards" role="group" aria-label="Socks parts">
                      {socksZones.map((zone) => {
                        const selected = activeSocks === zone.key;
                        return (
                          <button
                            key={zone.key}
                            type="button"
                            className={`part-card ${selected ? 'active' : ''}`}
                            aria-pressed={selected}
                            onClick={() => setActiveSocks(zone.key)}
                          >
                            <i style={{ background: config[zone.key] }} aria-hidden="true" />
                            <span>
                              <strong>{zone.label}</strong>
                              <small>{colorName(config[zone.key])}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="active-part-panel">
                      <ColorControl
                        key={activeSocks}
                        label={`${activeSocksLabel} color`}
                        value={config[activeSocks]}
                        onChange={(value) => setKitColor(activeSocks, value)}
                        recent={recentColors}
                        large
                      />
                    </div>
                    <span className="detail-label field-gap">Stripe design</span>
                    <div className="option-grid sock-pattern-options" role="group" aria-label="Sock stripe design">
                      {socksPatterns.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={config.socksPattern === item.id ? 'selected' : ''}
                          aria-pressed={config.socksPattern === item.id}
                          onClick={() => update({ socksPattern: item.id as SocksPattern })}
                        >
                          {item.label}
                          <small>{item.detail}</small>
                        </button>
                      ))}
                    </div>
                    <p className="panel-note kit-part-note">
                      The sock covers the calf, ankle, heel, foot, sole and toe. The stripe color also colors the heel and
                      toe blocks. Set the KENEAN wordmark in Personalization.
                    </p>
                  </>
                )}
              </>
            )}

            {step === 'patterns' && (
              <>
                <h3 className="step-title">Select a pattern</h3>
                <p className="step-help">Patterns are drawn inside the garment shape. They use the pattern color below.</p>
                <p className="panel-note pattern-kit-note">The pattern covers the jersey, the matching shorts and the tracksuit jacket and trousers. The socks stay solid. Pick the sock stripe design in Colors › Socks.</p>
                {patternGroups.map(({ group, items }) => (
                  <div className="pattern-group" key={group}>
                    <span className="detail-label">{group}</span>
                    <div className="pattern-row">
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`pattern-card ${config.pattern === item.id ? 'selected' : ''}`}
                          aria-pressed={config.pattern === item.id}
                          onClick={() => update({ pattern: item.id as PatternId })}
                        >
                          <span
                            className={`pattern-swatch pattern-${item.id}`}
                            style={{ '--pattern': config.secondary, '--swatch-body': config.body } as CSSProperties}
                            aria-hidden="true"
                          />
                          <strong>{item.label}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="zone-list">
                  <ColorControl
                    label="Pattern color"
                    value={config.secondary}
                    onChange={(value) => update({ secondary: value })}
                  />
                </div>
                <label className="range-control">
                  <span>
                    Pattern strength <b>{Math.round(config.patternIntensity * 100)}%</b>
                  </span>
                  <input
                    type="range"
                    min="0.15"
                    max="1"
                    step="0.05"
                    value={config.patternIntensity}
                    onChange={(event) => update({ patternIntensity: Number(event.target.value) })}
                  />
                </label>
                <label className="range-control">
                  <span>
                    Pattern scale <b>{Math.round((config.patternScale ?? 1) * 100)}%</b>
                  </span>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.05"
                    value={config.patternScale ?? 1}
                    onChange={(event) => update({ patternScale: Number(event.target.value) })}
                  />
                </label>
              </>
            )}

            {step === 'personalization' && (
              <>
                <h3 className="step-title">Add your identity</h3>
                <p className="step-help">
                  Upload a logo, place it, and add the player name and number. The jersey turns to the back when you type
                  the name or number.
                </p>

                <div className="field-block">
                  <span className="detail-label">Team logo</span>
                  <div className="logo-upload-row">
                    <label className="upload-box">
                      <span>
                        <Upload size={15} /> {config.logo ? 'Replace logo' : 'Upload logo'}
                      </span>
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogo} />
                    </label>
                    {config.logo && (
                      <div className="logo-thumb">
                        <img src={config.logo} alt="Uploaded logo" />
                        <button type="button" className="ghost-button danger" onClick={() => update({ logo: null })}>
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    )}
                  </div>
                  <small className="panel-note">PNG, JPEG, WebP or SVG. Max 2 MB. SVG files are cleaned before use.</small>
                  {logoBusy && <small className="panel-note">Reading file...</small>}
                  {logoError && <p className="field-error" role="alert">{logoError}</p>}
                </div>

                {config.logo && (
                  <>
                    <div className="field-block">
                      <span className="detail-label">Logo position</span>
                      <div className="option-grid">
                        {logoPlacements.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={config.logoPlacement === item.id ? 'selected' : ''}
                            aria-pressed={config.logoPlacement === item.id}
                            onClick={() => {
                              update({ logoPlacement: item.id as LogoPlacement });
                              turnTo(item.id === 'upper-back' ? 180 : 0);
                            }}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="range-control">
                      <span>
                        Logo size <b>{Math.round(config.logoScale * 100)}%</b>
                      </span>
                      <input
                        type="range"
                        min="0.6"
                        max="1.4"
                        step="0.05"
                        value={config.logoScale}
                        onChange={(event) => update({ logoScale: Number(event.target.value) })}
                      />
                    </label>
                  </>
                )}

                <div className="field-block text-inputs identity-inputs">
                  <label>
                    Player name
                    <input
                      maxLength={14}
                      value={config.playerName}
                      placeholder="PLAYER"
                      onChange={(event) => update({ playerName: validPlayerName(event.target.value) })}
                      onFocus={() => turnTo(180)}
                    />
                  </label>
                  <label>
                    Player number
                    <input
                      inputMode="numeric"
                      maxLength={2}
                      value={config.playerNumber}
                      placeholder="10"
                      onChange={(event) => update({ playerNumber: validPlayerNumber(event.target.value) })}
                      onFocus={() => turnTo(180)}
                    />
                  </label>
                  <label>
                    Team name (front)
                    <input
                      maxLength={16}
                      value={config.teamName}
                      placeholder="KENEAN"
                      onChange={(event) => update({ teamName: event.target.value.toUpperCase().slice(0, 16) })}
                      onFocus={() => turnTo(0)}
                    />
                  </label>
                </div>

                <span className="detail-label field-gap">Name and number font</span>
                <div className="option-grid">
                  {fonts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      style={{ fontFamily: item.family }}
                      className={config.font === item.id ? 'selected' : ''}
                      aria-pressed={config.font === item.id}
                      onClick={() => update({ font: item.id as FontId })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="zone-list">
                  <ColorControl label="Name color" value={config.textColor} onChange={(value) => update({ textColor: value })} />
                  <ColorControl label="Number color" value={config.numberColor} onChange={(value) => update({ numberColor: value })} />
                </div>

                <div className="field-block">
                  <span className="detail-label">Shorts and socks details</span>
                  <div className="kit-extras">
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={config.shortsNumber}
                        onChange={(event) => update({ shortsNumber: event.target.checked })}
                      />
                      <span>Print the player number on the right shorts leg</span>
                    </label>
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={config.socksBrand}
                        onChange={(event) => update({ socksBrand: event.target.checked })}
                      />
                      <span>Add the KENEAN wordmark to the socks</span>
                    </label>
                  </div>
                </div>
              </>
            )}

            {step === 'sizes' && (
              <>
                <h3 className="step-title">Size and quantity</h3>
                <p className="step-help">Choose how many pieces you need for each size. Add more than one size for a full squad.</p>
                <div className="size-quantity-list">
                  {studioSizes.map((size) => {
                    const count = config.sizes[size] ?? 0;
                    return (
                      <div className={`size-quantity-row ${count > 0 ? 'active' : ''}`} key={size}>
                        <strong>{size}</strong>
                        <div className="quantity">
                          <button
                            type="button"
                            aria-label={`Remove one ${size}`}
                            disabled={count === 0}
                            onClick={() => update({ sizes: { ...config.sizes, [size]: Math.max(0, count - 1) } })}
                          >
                            <Minus size={13} />
                          </button>
                          <b aria-label={`${size} quantity`}>{count}</b>
                          <button
                            type="button"
                            aria-label={`Add one ${size}`}
                            onClick={() => update({ sizes: { ...config.sizes, [size]: Math.min(99, count + 1) } })}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="size-total">
                  <span>Total pieces</span>
                  <strong>{quantity}</strong>
                </div>
                <p className="panel-note">
                  Custom kits need price confirmation. Submit your request and our team will review it.
                </p>
              </>
            )}

            {step === 'review' && (
              <>
                <h3 className="step-title">Review your design</h3>
                <p className="step-help">Check the jersey, shorts, socks and tracksuit, then add the kit to your bag. Drag the kit to turn it.</p>
                <label className="design-name-input">
                  Design name
                  <input
                    maxLength={40}
                    value={config.designName}
                    onChange={(event) => update({ designName: event.target.value })}
                  />
                </label>
                <dl className="review-list">
                  {summaryRows.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="review-quote-note">
                  Price: quote on request. Your custom design needs price confirmation. Submit your request and our team
                  will review it.
                </p>
                <div className="save-actions">
                  <button type="button" className="button button-outline" onClick={() => void saveDesign()}>
                    Save design
                  </button>
                  <button type="button" className="button button-dark" onClick={addToCart} disabled={quantity < 1}>
                    {added ? 'Added to bag' : 'Add to cart'} <ShoppingBag size={16} />
                  </button>
                </div>
                {quantity < 1 && <p className="field-error">Return to Size & Quantity and add at least one piece.</p>}
                {savedDesigns.length > 0 && (
                  <div className="saved-list">
                    <span className="detail-label">Saved designs on this device</span>
                    {savedDesigns.slice(0, 4).map((saved) => (
                      <button key={saved.id} type="button" onClick={() => loadDesign(saved)}>
                        {saved.name} <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {message && (
            <p className="studio-message" role="status">
              {message}
            </p>
          )}

          <div className="studio-nav">
            <button
              type="button"
              className="button button-outline"
              disabled={atFirst}
              onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
            >
              <ArrowLeft size={15} /> Back
            </button>
            {!atLast ? (
              <button type="button" className="button button-dark" onClick={() => setStepIndex((index) => Math.min(totalSteps - 1, index + 1))}>
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button type="button" className="button button-dark" onClick={addToCart} disabled={quantity < 1}>
                {added ? 'Added to bag' : 'Add to cart'} <ShoppingBag size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
