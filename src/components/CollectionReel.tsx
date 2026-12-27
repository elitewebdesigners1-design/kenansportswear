import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';

/*
  Cinematic Shop Collection.
  Wide screens: vertical page scroll drives the row horizontally while the
  product nearest the centre grows to the main focus and its neighbours stay
  smaller and partly visible at the sides.
  Small screens and reduced motion: the same row scrolls sideways by touch
  with scroll snapping, so every product is reachable without scroll hijacking.
*/

export type ReelProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  tag: string;
};

const money = (value: number) => `ETB ${value.toLocaleString()}`;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

type Metrics = { vw: number; travel: number; centers: number[]; count: number };

export function CollectionReel<T extends ReelProduct>({
  products,
  onProduct,
  onAdd,
  onCustom,
}: {
  products: T[];
  onProduct: (product: T) => void;
  onAdd: (product: T) => void;
  onCustom?: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const itemsRef = useRef<(HTMLElement | null)[]>([]);
  const scalesRef = useRef<(HTMLDivElement | null)[]>([]);
  const imgsRef = useRef<(HTMLImageElement | null)[]>([]);
  const metrics = useRef<Metrics>({ vw: 1200, travel: 0, centers: [], count: products.length });
  const [mode, setMode] = useState<'pinned' | 'swipe'>('pinned');
  const [sectionHeight, setSectionHeight] = useState(0);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  /* Pick the scroll model for this device. */
  useEffect(() => {
    const query = window.matchMedia('(max-width: 820px), (prefers-reduced-motion: reduce)');
    const apply = () => setMode(query.matches ? 'swipe' : 'pinned');
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  /* Reset to the first piece when the product list changes (filter, search, sort). */
  useEffect(() => {
    activeRef.current = 0;
    setActive(0);
    trackRef.current?.scrollTo({ left: 0 });
    window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }, [products]);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !sticky || !viewport || !track) return;

    const items = () => itemsRef.current.filter((el): el is HTMLElement => Boolean(el));

    const setActiveIndex = (index: number) => {
      if (index === activeRef.current) return;
      activeRef.current = index;
      setActive(index);
    };

    if (mode === 'pinned') {
      let frame = 0;
      let heightTimer = 0;

      const measure = () => {
        const vw = viewport.clientWidth;
        const list = items();
        const centers = list.map((el) => el.offsetLeft + el.offsetWidth / 2);
        const travel = Math.max(0, track.scrollWidth - vw);
        metrics.current = { vw, travel, centers, count: products.length };
        window.clearTimeout(heightTimer);
        heightTimer = window.setTimeout(() => {
          const next = Math.round(sticky.clientHeight + travel * 1.15);
          setSectionHeight(next);
        }, 40);
      };

      const paint = () => {
        frame = 0;
        const { vw, travel, centers } = metrics.current;
        const stickyHeight = sticky.clientHeight || window.innerHeight;
        const maxScroll = Math.max(1, section.offsetHeight - stickyHeight);
        const progress = clamp(-section.getBoundingClientRect().top / maxScroll, 0, 1);
        const list = items();
        /* One segment per piece. Each piece holds centred for a moment, then glides to the next. */
        const segments = Math.max(1, list.length - 1);
        const raw = progress * segments;
        const segment = Math.min(segments - 1, Math.floor(raw));
        const local = raw - segment;
        const glide = smooth(clamp((local - 0.14) / 0.72, 0, 1));
        const translate = ((segment + glide) / segments) * travel;
        track.style.transform = `translate3d(${-translate.toFixed(2)}px, 0, 0)`;

        const mid = vw / 2;
        let best = 0;
        let bestFocus = -1;
        list.forEach((el, index) => {
          const center = (centers[index] ?? el.offsetLeft + el.offsetWidth / 2) - translate;
          const dx = center - mid;
          const focus = clamp(1 - Math.abs(dx) / (vw * 0.5), 0, 1);
          const scale = 0.52 + 0.48 * Math.pow(focus, 2.1);
          const lift = (index % 2 === 0 ? 26 : -26) * (1 - focus);
          const scaleEl = scalesRef.current[index];
          const imgEl = imgsRef.current[index];
          if (scaleEl) scaleEl.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          if (imgEl) imgEl.style.transform = `translate3d(${(dx * -0.035).toFixed(2)}px, 0, 0) scale(1.07)`;
          el.style.zIndex = String(Math.round(focus * 100));
          el.style.setProperty('--info-opacity', String((0.22 + 0.78 * Math.pow(focus, 1.2)).toFixed(3)));
          if (index <= products.length && focus > bestFocus) {
            bestFocus = focus;
            best = index;
          }
        });
        setActiveIndex(best);
        if (barRef.current) barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      };

      const schedule = () => {
        if (frame) return;
        frame = window.requestAnimationFrame(paint);
      };

      measure();
      schedule();
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', measure);
      const observer = new ResizeObserver(() => {
        measure();
        schedule();
      });
      observer.observe(viewport);
      observer.observe(track);
      return () => {
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', measure);
        observer.disconnect();
        window.clearTimeout(heightTimer);
        if (frame) window.cancelAnimationFrame(frame);
      };
    }

    /* Swipe mode: native sideways scrolling with snap. */
    /* Clear any focus transforms that pinned mode left behind after a resize. */
    track.style.removeProperty('transform');
    items().forEach((el, index) => {
      el.style.removeProperty('z-index');
      el.style.removeProperty('--info-opacity');
      scalesRef.current[index]?.style.removeProperty('transform');
      imgsRef.current[index]?.style.removeProperty('transform');
    });

    const onScroll = () => {
      const { vw } = metrics.current;
      const list = items();
      const step = list.length > 1 ? (list[1].offsetLeft - list[0].offsetLeft) || 1 : 1;
      const max = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
      const progress = clamp(viewport.scrollLeft / max, 0, 1);
      const index = clamp(Math.round((viewport.scrollLeft + vw / 2 - (list[0]?.offsetLeft ?? 0) - (list[0]?.offsetWidth ?? 0) / 2) / step), 0, Math.max(0, products.length - 1));
      setActiveIndex(index);
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const measureSwipe = () => {
      metrics.current = { ...metrics.current, vw: viewport.clientWidth, count: products.length };
      onScroll();
    };

    measureSwipe();
    viewport.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureSwipe);
    return () => {
      viewport.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureSwipe);
    };
  }, [mode, products.length]);

  const count = products.length;

  return (
    <section
      className={`collection-reel reel-${mode}`}
      ref={sectionRef}
      style={mode === 'pinned' && sectionHeight > 0 ? { height: `${sectionHeight}px` } : undefined}
      aria-label="Shop collection"
    >
      <div className="reel-sticky" ref={stickyRef}>
        <div className="reel-stage-top">
          <span className="reel-eyebrow">The Collection / 2026</span>
          <span className="reel-counter" aria-live="polite">
            <b>{String(Math.min(active + 1, Math.max(1, count))).padStart(2, '0')}</b>
            <i>/</i>
            {String(count).padStart(2, '0')}
          </span>
          <span className="reel-hint">{mode === 'pinned' ? 'Keep scrolling' : 'Swipe'}</span>
        </div>

        <div className="reel-viewport" ref={viewportRef}>
          <div className="reel-track" ref={trackRef}>
            {products.map((product, index) => (
              <article
                key={product.id}
                className={`reel-item ${active === index ? 'is-active' : ''}`}
                ref={(el) => {
                  itemsRef.current[index] = el;
                }}
                aria-current={active === index ? 'true' : undefined}
              >
                <div
                  className="reel-scale"
                  ref={(el) => {
                    scalesRef.current[index] = el;
                  }}
                >
                  <button
                    type="button"
                    className="reel-frame"
                    onClick={() => onProduct(product)}
                    aria-label={`View ${product.name}`}
                  >
                    <span className="reel-shine" aria-hidden="true" />
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      draggable={false}
                      ref={(el) => {
                        imgsRef.current[index] = el;
                      }}
                    />
                    <span className="reel-tag">{product.tag}</span>
                  </button>
                </div>

                <div className="reel-info">
                  <div className="reel-info-main">
                    <span className="reel-num">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <p className="reel-cat">{product.category}</p>
                      <h3>{product.name}</h3>
                    </div>
                  </div>
                  <div className="reel-info-side">
                    <strong>{money(product.price)}</strong>
                    <div className="reel-actions">
                      <button type="button" className="reel-link" onClick={() => onProduct(product)}>
                        View piece <ArrowRight size={14} />
                      </button>
                      <button type="button" className="reel-add" onClick={() => onAdd(product)}>
                        Add to bag <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            {onCustom && (
              <article
                className="reel-item reel-end"
                ref={(el) => {
                  itemsRef.current[products.length] = el;
                }}
              >
                <div
                  className="reel-scale"
                  ref={(el) => {
                    scalesRef.current[products.length] = el;
                  }}
                >
                  <div className="reel-end-card">
                    <span className="reel-shine" aria-hidden="true" />
                    <p className="reel-cat">Kenean Kit Studio</p>
                    <h3>
                      Make it
                      <br />
                      yours.
                    </h3>
                    <p>Colours, pattern, crest and squad numbers for a full kit.</p>
                    <button type="button" className="button button-dark" onClick={onCustom}>
                      Design your kit <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>

        <div className="reel-foot">
          <div className="reel-bar" aria-hidden="true">
            <i ref={barRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
