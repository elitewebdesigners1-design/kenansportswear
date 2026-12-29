import { useId, type ReactNode } from 'react';
import {
  getFont,
  getKitStyle,
  type KitConfig,
  type LogoPlacement,
  type PatternId,
  type ZoneKey,
} from '@/lib/studio';

/*
  Realistic 2D football jersey mockup (SVG).
  Honest note: this is a 2D vector garment, not a 3D model.
  Every layer (zones, pattern, logo, name, number) is drawn from the
  live kit configuration, so the preview always matches the design.
  Parts of the garment are clickable so the customer can pick a part
  to change, like a professional kit customizer.
*/

const TORSO =
  'M 246 78 L 180 102 L 156 286 L 168 640 Q 300 674 432 640 L 444 286 L 420 102 L 354 78 Z';
const SLEEVE_SHORT_LEFT = 'M 184 98 L 62 236 L 106 326 L 160 274 L 172 148 Z';
const SLEEVE_SHORT_RIGHT = 'M 416 98 L 538 236 L 494 326 L 440 274 L 428 148 Z';
const SLEEVE_LONG_LEFT = 'M 184 98 L 48 366 L 118 410 L 160 274 L 172 148 Z';
const SLEEVE_LONG_RIGHT = 'M 416 98 L 552 366 L 482 410 L 440 274 L 428 148 Z';

const YOKE =
  'M 172 95 Q 214 80 246 75 Q 300 132 354 75 Q 386 80 428 95 L 458 148 Q 362 182 300 182 Q 238 182 142 148 Z';
const SIDE_LEFT = 'M 150 272 L 190 272 Q 202 480 190 650 L 168 640 Z';
const SIDE_RIGHT = 'M 450 272 L 410 272 Q 398 480 410 650 L 432 640 Z';
const COLLAR_FRONT = 'M 234 64 Q 300 142 366 64 L 350 53 Q 300 114 250 53 Z';
const COLLAR_BACK = 'M 240 68 Q 300 98 360 68 L 348 55 Q 300 78 252 55 Z';

type LogoBox = { cx: number; cy: number; size: number };

function logoBox(placement: LogoPlacement, scale: number): LogoBox {
  switch (placement) {
    case 'right-chest':
      return { cx: 392, cy: 208, size: 58 * scale };
    case 'center-chest':
      return { cx: 300, cy: 332, size: 124 * scale };
    case 'sleeve':
      return { cx: 98, cy: 250, size: 52 * scale };
    case 'upper-back':
      return { cx: 300, cy: 190, size: 104 * scale };
    case 'left-chest':
    default:
      return { cx: 208, cy: 208, size: 58 * scale };
  }
}

function PatternLayer({
  pattern,
  color,
  opacity,
  uid,
}: {
  pattern: PatternId;
  color: string;
  opacity: number;
  uid: string;
}) {
  if (pattern === 'solid') return null;

  if (pattern === 'fade') {
    return (
      <>
        <linearGradient id={`${uid}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="55%" stopColor={color} stopOpacity={opacity * 0.35} />
          <stop offset="100%" stopColor={color} stopOpacity={opacity} />
        </linearGradient>
        <rect x="140" y="60" width="320" height="640" fill={`url(#${uid}-fade)`} />
      </>
    );
  }

  let def: ReactNode = null;
  const fill = color;
  switch (pattern) {
    case 'classic-stripes':
      def = (
        <pattern id={`${uid}-pat`} width="72" height="80" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="36" height="80" fill={fill} />
        </pattern>
      );
      break;
    case 'pinstripes':
      def = (
        <pattern id={`${uid}-pat`} width="18" height="80" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="4" height="80" fill={fill} />
        </pattern>
      );
      break;
    case 'hoops':
      def = (
        <pattern id={`${uid}-pat`} width="80" height="58" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="80" height="28" fill={fill} />
        </pattern>
      );
      break;
    case 'diagonal':
      def = (
        <pattern
          id={`${uid}-pat`}
          width="110"
          height="110"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-32)"
        >
          <rect x="0" y="0" width="110" height="50" fill={fill} />
        </pattern>
      );
      break;
    case 'chevron':
      def = (
        <pattern id={`${uid}-pat`} width="64" height="42" patternUnits="userSpaceOnUse">
          <path d="M0 32 L32 6 L64 32 L64 46 L32 20 L0 46 Z" fill={fill} />
        </pattern>
      );
      break;
    case 'geometric':
      def = (
        <pattern id={`${uid}-pat`} width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M0 48 L24 0 L48 48 Z" fill={fill} />
          <path d="M0 0 L24 48 L48 0 Z" fill={fill} fillOpacity="0.45" />
        </pattern>
      );
      break;
    case 'tonal':
      def = (
        <pattern
          id={`${uid}-pat`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect x="0" y="0" width="3" height="16" fill={fill} />
        </pattern>
      );
      break;
    case 'halftone':
      def = (
        <pattern id={`${uid}-pat`} width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="13" cy="13" r="5" fill={fill} />
        </pattern>
      );
      break;
    case 'hexagon':
      def = (
        <pattern id={`${uid}-pat`} width="56" height="96" patternUnits="userSpaceOnUse">
          <path d="M28 0 L52 14 L52 42 L28 56 L4 42 L4 14 Z" fill={fill} fillOpacity="0.55" />
          <path d="M28 48 L52 62 L52 90 L28 104 L4 90 L4 62 Z" fill="none" stroke={fill} strokeWidth="4" />
          <path d="M28 -48 L52 -34 L52 -6 L28 8 L4 -6 L4 -34 Z" fill="none" stroke={fill} strokeWidth="4" />
        </pattern>
      );
      break;
    case 'honeycomb':
      def = (
        <pattern id={`${uid}-pat`} width="18" height="32" patternUnits="userSpaceOnUse">
          <path d="M9 2 L16 6 L16 14 L9 18 L2 14 L2 6 Z" fill={fill} />
          <path d="M9 18 L16 22 L16 30 L9 34 L2 30 L2 22 Z" fill={fill} fillOpacity="0.6" />
        </pattern>
      );
      break;
    case 'micro':
      def = (
        <pattern id={`${uid}-pat`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M6 1 L11 6 L6 11 L1 6 Z" fill={fill} />
        </pattern>
      );
      break;
    case 'angular':
      def = (
        <pattern id={`${uid}-pat`} width="52" height="120" patternUnits="userSpaceOnUse">
          <path d="M4 0 L30 0 L24 66 L-2 66 Z" fill={fill} />
          <path d="M34 78 L60 78 L64 120 L38 120 Z" fill={fill} fillOpacity="0.6" />
        </pattern>
      );
      break;
    case 'block':
      def = (
        <pattern id={`${uid}-pat`} width="200" height="260" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="68" height="260" fill={fill} />
          <path d="M112 0 L200 0 L200 100 Z" fill={fill} />
          <path d="M200 178 L132 260 L200 260 Z" fill={fill} />
          <path d="M60 90 L120 58 L140 96 L80 128 Z" fill={fill} fillOpacity="0.55" />
        </pattern>
      );
      break;
    case 'fade-stripes':
      def = (
        <>
          <linearGradient id={`${uid}-fs`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0" />
            <stop offset="55%" stopColor={color} stopOpacity={opacity * 0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={opacity} />
          </linearGradient>
          <pattern id={`${uid}-pat`} width="58" height="700" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="27" height="700" fill={`url(#${uid}-fs)`} />
          </pattern>
        </>
      );
      break;
    case 'lightning':
      def = (
        <pattern id={`${uid}-pat`} width="56" height="96" patternUnits="userSpaceOnUse">
          <path d="M32 0 L8 52 L24 52 L16 96 L50 40 L33 40 L44 0 Z" fill={fill} />
        </pattern>
      );
      break;
    case 'waves':
      def = (
        <pattern id={`${uid}-pat`} width="120" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 20 Q30 4 60 20 T120 20" fill="none" stroke={fill} strokeWidth="9" strokeLinecap="round" />
        </pattern>
      );
      break;
    case 'topographic':
      def = (
        <pattern id={`${uid}-pat`} width="110" height="110" patternUnits="userSpaceOnUse">
          <ellipse cx="55" cy="55" rx="16" ry="12" fill="none" stroke={fill} strokeWidth="3" />
          <ellipse cx="55" cy="55" rx="34" ry="26" fill="none" stroke={fill} strokeWidth="3" />
          <ellipse cx="55" cy="55" rx="52" ry="43" fill="none" stroke={fill} strokeWidth="3" />
        </pattern>
      );
      break;
    case 'textured':
      def = (
        <pattern id={`${uid}-pat`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect x="1" y="2" width="5" height="1.4" fill={fill} fillOpacity="0.5" />
          <rect x="9" y="8" width="6" height="1.4" fill={fill} fillOpacity="0.35" />
          <rect x="4" y="12" width="4" height="1.2" fill={fill} fillOpacity="0.45" />
        </pattern>
      );
      break;
    default:
      return null;
  }

  return (
    <>
      <defs>{def}</defs>
      <rect x="140" y="60" width="320" height="640" fill={`url(#${uid}-pat)`} opacity={opacity} />
    </>
  );
}

export function JerseyMockup({
  config,
  view,
  className,
  activeZone = null,
  onZoneSelect,
}: {
  config: KitConfig;
  view: 'front' | 'back';
  className?: string;
  activeZone?: ZoneKey | null;
  onZoneSelect?: (zone: ZoneKey) => void;
}) {
  const rawId = useId();
  const uid = `j${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const style = getKitStyle(config.kitStyleId);
  const font = getFont(config.font);
  const isLong = style.sleeve === 'long';
  const isBack = view === 'back';

  const sleeveLeft = isLong ? SLEEVE_LONG_LEFT : SLEEVE_SHORT_LEFT;
  const sleeveRight = isLong ? SLEEVE_LONG_RIGHT : SLEEVE_SHORT_RIGHT;
  const collar = isBack ? COLLAR_BACK : COLLAR_FRONT;

  /* Outlines that show which part of the garment is selected. */
  const outline: Record<ZoneKey, string[]> = {
    body: [TORSO],
    sleeves: [sleeveLeft, sleeveRight],
    collar: [collar],
    shoulders: [YOKE],
    sidePanel: [SIDE_LEFT, SIDE_RIGHT],
  };

  const embroideredNumber = config.playerNumber.trim();
  const playerName = config.playerName.trim();
  const teamName = config.teamName.trim();
  const box = logoBox(config.logoPlacement, config.logoScale);
  const showLogo = Boolean(config.logo) && (isBack ? config.logoPlacement === 'upper-back' : config.logoPlacement !== 'upper-back');
  const logoHalf = box.size / 2;
  const selectable = Boolean(onZoneSelect);

  const hit = (zone: ZoneKey, d: string) =>
    selectable ? (
      <path
        key={`${zone}-${d.slice(0, 12)}`}
        d={d}
        className="jersey-zone-hit"
        aria-hidden="true"
        focusable="false"
        onClick={(event) => {
          event.stopPropagation();
          onZoneSelect?.(zone);
        }}
      />
    ) : null;

  return (
    <svg
      className={className}
      viewBox="0 0 600 720"
      role="img"
      aria-label={`Football kit preview, ${view} view${selectable ? '. Click a part to choose its color.' : ''}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={`${uid}-torso`}>
          <path d={TORSO} />
        </clipPath>
        <clipPath id={`${uid}-garment`}>
          <path d={TORSO} />
          <path d={sleeveLeft} />
          <path d={sleeveRight} />
        </clipPath>
        <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="22%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="82%" stopColor="#000000" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-depth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="45%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {/* Sleeves (drawn first so the torso seam sits on top) */}
      <g>
        <path d={sleeveLeft} fill={config.sleeves} />
        <path d={sleeveRight} fill={config.sleeves} />
        {/* Cuff bands */}
        {isLong ? (
          <>
            <path d="M 52 358 L 118 402 L 112 414 L 46 370 Z" fill={config.collar} opacity="0.9" />
            <path d="M 548 358 L 482 402 L 488 414 L 554 370 Z" fill={config.collar} opacity="0.9" />
          </>
        ) : (
          <>
            <path d="M 66 226 L 106 318 L 114 312 L 74 220 Z" fill={config.collar} opacity="0.9" />
            <path d="M 534 226 L 494 318 L 486 312 L 526 220 Z" fill={config.collar} opacity="0.9" />
          </>
        )}
      </g>

      {/* Torso base */}
      <path d={TORSO} fill={config.body} />

      {/* Pattern, clipped to the torso only. Sleeves keep their own zone color. */}
      <g clipPath={`url(#${uid}-torso)`}>
        <PatternLayer pattern={config.pattern} color={config.secondary} opacity={config.patternIntensity} uid={`${uid}-p`} />
      </g>

      {/* Side panels + shoulder yoke, clipped to the garment */}
      <g clipPath={`url(#${uid}-torso)`}>
        <path d={SIDE_LEFT} fill={config.sidePanel} />
        <path d={SIDE_RIGHT} fill={config.sidePanel} />
        <path d={YOKE} fill={config.shoulders} />
      </g>

      {/* Collar */}
      <path d={collar} fill={config.collar} />
      <path d={collar} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="1.5" />

      {/* Fabric shading + subtle folds, clipped to the garment silhouette */}
      <g clipPath={`url(#${uid}-garment)`} pointerEvents="none">
        <rect x="0" y="0" width="600" height="720" fill={`url(#${uid}-shade)`} />
        <rect x="0" y="0" width="600" height="720" fill={`url(#${uid}-depth)`} />
        <path d="M 232 220 Q 222 430 234 644" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="4" />
        <path d="M 368 220 Q 378 430 366 644" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="4" />
        <path d="M 252 226 Q 244 430 254 642" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
        {/* Shoulder seam */}
        <path d="M 180 102 L 156 286" fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="2" />
        <path d="M 420 102 L 444 286" fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="2" />
        {/* Hem stitch */}
        <path d="M 178 628 Q 300 658 422 628" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="6 4" />
      </g>

      {!isBack && (
        <g pointerEvents="none">
          {/* Small brand mark when the left chest is free */}
          {config.logoPlacement !== 'left-chest' && (
            <text
              x="208"
              y="214"
              textAnchor="middle"
              fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
              fontWeight="800"
              fontSize="15"
              letterSpacing="1.5"
              fill={config.numberColor}
            >
              KENEAN
            </text>
          )}
          {/* Team name as chest sponsor when the center chest is free */}
          {teamName && config.logoPlacement !== 'center-chest' && (
            <text
              x="300"
              y="342"
              textAnchor="middle"
              fontFamily={font.family}
              fontWeight={font.weight}
              fontSize="34"
              letterSpacing="2"
              fill={config.numberColor}
            >
              {teamName}
            </text>
          )}
        </g>
      )}

      {isBack && (
        <g pointerEvents="none">
          {playerName && (
            <text
              x="300"
              y="270"
              textAnchor="middle"
              fontFamily={font.family}
              fontWeight={font.weight}
              fontSize="46"
              letterSpacing={font.tracking}
              fill={config.textColor}
            >
              {playerName}
            </text>
          )}
          {embroideredNumber && (
            <text
              x="300"
              y="486"
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={font.family}
              fontWeight={font.weight}
              fontSize="196"
              letterSpacing={font.tracking}
              fill={config.numberColor}
            >
              {embroideredNumber}
            </text>
          )}
          {!playerName && !embroideredNumber && (
            <text
              x="300"
              y="440"
              textAnchor="middle"
              fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
              fontSize="20"
              letterSpacing="3"
              fill="rgba(255,255,255,0.55)"
            >
              NAME AND NUMBER PREVIEW
            </text>
          )}
        </g>
      )}

      {showLogo && config.logo && (
        <image
          href={config.logo}
          x={box.cx - logoHalf}
          y={box.cy - logoHalf}
          width={box.size}
          height={box.size}
          preserveAspectRatio="xMidYMid meet"
          pointerEvents="none"
        />
      )}

      {/* Selected part outline */}
      {activeZone && (
        <g className="jersey-active-outline" pointerEvents="none" aria-hidden="true">
          {outline[activeZone].map((d) => (
            <path key={`active-${d.slice(0, 12)}`} d={d} />
          ))}
        </g>
      )}

      {/* Clickable part areas. Drawn on top by design; they are invisible until hover. */}
      {selectable && (
        <g className="jersey-zone-layer">
          {hit('body', TORSO)}
          {hit('sleeves', sleeveLeft)}
          {hit('sleeves', sleeveRight)}
          {hit('shoulders', YOKE)}
          {hit('sidePanel', SIDE_LEFT)}
          {hit('sidePanel', SIDE_RIGHT)}
          {selectable && (
            <path
              d={collar}
              className="jersey-zone-hit jersey-zone-hit-wide"
              aria-hidden="true"
              focusable="false"
              onClick={(event) => {
                event.stopPropagation();
                onZoneSelect?.('collar');
              }}
            />
          )}
        </g>
      )}
    </svg>
  );
}
