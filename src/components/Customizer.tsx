import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ArrowLeft, ArrowRight, Check, Minus, Plus, RotateCcw, ShoppingBag, Trash2, Upload } from 'lucide-react';
import { JerseyMockup } from '@/components/JerseyMockup';
import { getSupabaseClient } from '@/lib/supabase';
import {
  colorName,
  colorOptions,
  defaultConfig,
  fonts,
  getFont,
  getKitStyle,
  getPattern,
  getPlacementLabel,
  kitStyles,
  logoPlacements,
  palettes,
  patterns,
  sanitizeSvg,
  sizeSummary,
  studioSizes,
  totalQuantity,
  validPlayerName,
  validPlayerNumber,
  zones,
  type CustomDesign,
  type FontId,
  type KitConfig,
  type LogoPlacement,
  type Palette,
  type PatternId,
  type StudioProduct,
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  large?: boolean;
}) {
  return (
    <fieldset className={`zone-color ${large ? 'zone-color-large' : ''}`}>
      <legend>
        <span>{label}</span>
        <span className="zone-color-current">
          <i style={{ background: value }} aria-hidden="true" />
          {colorName(value)}
        </span>
      </legend>
      <div className="swatch-row" role="group" aria-label={`${label} color`}>
        {colorOptions.map((option) => {
          const selected = value.toUpperCase() === option.hex.toUpperCase();
          return (
            <button
              key={option.hex}
              type="button"
              title={option.name}
              aria-label={`${label}: ${option.name}`}
              aria-pressed={selected}
              className={`swatch ${selected ? 'selected' : ''} ${option.hex === '#FFFFFF' || option.hex === '#F5F0E1' ? 'swatch-light' : ''}`}
              style={{ background: option.hex }}
              onClick={() => onChange(option.hex)}
            />
          );
        })}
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
  /* 0deg = front face, 180deg = back face. Drag the jersey to turn it. */
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [activeZone, setActiveZone] = useState<ZoneKey>('body');
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [message, setMessage] = useState('');
  const [logoError, setLogoError] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startRot: 0, moved: false });

  const step = steps[stepIndex].id;
  const view: 'front' | 'back' = rotation >= 90 ? 'back' : 'front';
  const product = products.find((item) => item.id === config.productId) ?? products[0];
  const kitStyle = getKitStyle(config.kitStyleId);
  const pattern = getPattern(config.pattern);
  const font = getFont(config.font);
  const quantity = totalQuantity(config.sizes);
  const sizesText = sizeSummary(config.sizes);
  const activePartLabel = zones.find((zone) => zone.key === activeZone)?.label ?? 'Main body';

  const update = (patch: Partial<KitConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
    setAdded(false);
  };

  const turnTo = (target: 0 | 180) => setRotation(target);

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

  const setZone = (zone: ZoneKey, value: string) => update({ [zone]: value } as Partial<KitConfig>);

  /* Pick a part on the jersey or in the parts row. It opens the color step. */
  const selectZone = (zone: ZoneKey) => {
    setActiveZone(zone);
    if (stepIndex !== COLOR_STEP) setStepIndex(COLOR_STEP);
  };

  const onGarmentZone = (zone: ZoneKey) => {
    if (dragRef.current.moved) return;
    selectZone(zone);
  };

  /* Drag the garment left or right to turn it between front and back. */
  const onStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = { active: true, startX: event.clientX, startRot: rotation, moved: false };
    setDragging(true);
  };

  const onStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      /* Capture only after a real drag starts, so a plain tap still reaches the garment part. */
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is not available in some browsers; drag still works inside the stage */
      }
    }
    if (drag.moved) setRotation(Math.min(180, Math.max(0, drag.startRot + dx * 0.85)));
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    setDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    if (drag.moved) setRotation((value) => (value >= 90 ? 180 : 0));
  };

  const resetDesign = () => {
    setConfig(defaultConfig);
    setRotation(0);
    setZoom(1);
    setActiveZone('body');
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
    const paletteLabel = `Custom ${kitStyle.label} / ${pattern.label}`;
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
      kitStyle: kitStyle.label,
      font: font.label,
      logoPlacement: getPlacementLabel(config.logoPlacement),
      sizes: { ...config.sizes },
      designName: config.designName.trim() || 'Custom kit',
      teamName: config.teamName.trim(),
    };
    onAdd(
      {
        ...product,
        id: product.id,
        name: `${product.name} — Custom`,
        tag: 'Custom studio',
        price: 0,
        description: `${kitStyle.label}, ${pattern.label} pattern. ${sizesText}.`,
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
      ['Main body', colorName(config.body)],
      ['Sleeves', colorName(config.sleeves)],
      ['Collar', colorName(config.collar)],
      ['Shoulder panels', colorName(config.shoulders)],
      ['Side panels', colorName(config.sidePanel)],
      ['Pattern', `${pattern.label} (${Math.round(config.patternIntensity * 100)}%)`],
      ['Logo', config.logo ? `Uploaded, ${getPlacementLabel(config.logoPlacement)}` : 'None'],
      ['Player name', config.playerName.trim() || 'None'],
      ['Number', config.playerNumber.trim() || 'None'],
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
        <div className="studio-preview-panel">
          <div className="studio-preview-top">
            <span className="eyebrow">Garment preview</span>
            <span className="studio-preview-note">2D vector mockup · drag to turn</span>
          </div>

          <div
            className={`kit-stage ${dragging ? 'dragging' : ''}`}
            onPointerDown={onStagePointerDown}
            onPointerMove={onStagePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <div className="kit-stage-glow" aria-hidden="true" />
            <div className="kit-zoom" style={{ transform: `scale(${zoom})` }}>
              <div
                className="kit-flipper"
                style={{
                  transform: `rotateY(${-rotation}deg)`,
                  transition: dragging ? 'none' : 'transform 0.55s cubic-bezier(0.2, 0.7, 0.2, 1)',
                }}
              >
                <div className="kit-face kit-face-front" aria-hidden={view !== 'front'}>
                  <JerseyMockup
                    config={config}
                    view="front"
                    className="kit-svg"
                    activeZone={step === 'colors' ? activeZone : null}
                    onZoneSelect={view === 'front' ? onGarmentZone : undefined}
                  />
                </div>
                <div className="kit-face kit-face-back" aria-hidden={view !== 'back'}>
                  <JerseyMockup
                    config={config}
                    view="back"
                    className="kit-svg"
                    activeZone={step === 'colors' ? activeZone : null}
                    onZoneSelect={view === 'back' ? onGarmentZone : undefined}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Parts: the same pick action as tapping the garment */}
          <div className="parts-dock" role="group" aria-label="Kit parts">
            <span className="parts-label">Parts</span>
            {zones.map((zone) => {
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
          </div>

          <div className="studio-preview-controls">
            <div className="view-toggle" role="group" aria-label="Garment view">
              <button type="button" className={view === 'front' ? 'active' : ''} aria-pressed={view === 'front'} onClick={() => turnTo(0)}>
                Front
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
            <button type="button" className="ghost-button" onClick={() => { setZoom(1); turnTo(0); }}>
              <RotateCcw size={14} /> Reset view
            </button>
          </div>

          {step !== 'review' && (
            <div className="design-strip">
              <div>
                <strong>{designName}</strong>
                <span>
                  {kitStyle.label} · {pattern.label} · {quantity} {quantity === 1 ? 'piece' : 'pieces'}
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
            </div>
            <button type="button" className="ghost-button" onClick={resetDesign}>
              <RotateCcw size={14} /> Reset design
            </button>
          </div>

          <div className="step-progress" aria-hidden="true">
            <i style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }} />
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
                  Tap a part on the jersey, or pick a part below. Then choose a color. Only that part changes. The other parts
                  stay as they are.
                </p>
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

            {step === 'patterns' && (
              <>
                <h3 className="step-title">Select a pattern</h3>
                <p className="step-help">Patterns are drawn inside the garment shape. They use the pattern color below.</p>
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
                <p className="step-help">Check the front and back views, then add the design to your bag. Drag the jersey to turn it.</p>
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
