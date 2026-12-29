import { useEffect, useRef } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import '@/editorial.css';

/*
  Homepage editorial story: three sections between Featured Pieces and the
  Shop Collection reel. All photos are real Kenean Sportswear photos already
  used in the gallery and product pages. Scroll reveals and subtle parallax
  use one IntersectionObserver and one rAF scroll listener for the group.
*/

type EditorialTarget = 'shop' | 'custom' | 'gallery';

function useEditorialMotion() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const revealItems = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    const parallaxItems = Array.from(root.querySelectorAll<HTMLElement>('[data-parallax]'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -8% 0px' },
    );
    revealItems.forEach((item) => observer.observe(item));

    let frame = 0;
    const paint = () => {
      frame = 0;
      const vh = window.innerHeight || 1;
      parallaxItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -vh * 0.25 || rect.top > vh * 1.25) return;
        const center = rect.top + rect.height / 2;
        const progress = (center - vh / 2) / vh;
        const speed = Number(el.dataset.parallax ?? 0.05);
        el.style.setProperty('--shift', `${(progress * speed * -200).toFixed(1)}px`);
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return rootRef;
}

export function Editorial({ navigate }: { navigate: (page: EditorialTarget) => void }) {
  const rootRef = useEditorialMotion();

  return (
    <div className="editorial" ref={rootRef}>
      {/* 01 — BUILT FOR THE GAME */}
      <section className="editorial-section editorial-game" aria-labelledby="editorial-game-title">
        <div className="editorial-inner">
          <div className="editorial-copy">
            <p className="editorial-index" data-reveal>
              <span>01</span> Built for the game
            </p>
            <h2 className="editorial-title" id="editorial-game-title" data-reveal style={{ ['--delay' as string]: '80ms' }}>
              Sportswear that
              <br />
              <em>moves with the team.</em>
            </h2>
            <p className="editorial-lead" data-reveal style={{ ['--delay' as string]: '160ms' }}>
              A kit is more than cloth. It is the first signal of who a team is, before the whistle.
            </p>
            <p className="editorial-body" data-reveal style={{ ['--delay' as string]: '220ms' }}>
              Kenean Sportswear designs football and training wear for match days, warm-ups and travel days.
              Every piece starts from the same idea: clear colour, strong shape and a look that holds together
              on the pitch and off it.
            </p>
            <ul className="editorial-pillars" data-reveal style={{ ['--delay' as string]: '300ms' }}>
              <li>
                <strong>Movement</strong>
                <span>Cuts built for play</span>
              </li>
              <li>
                <strong>Identity</strong>
                <span>Colours, crest and numbers</span>
              </li>
              <li>
                <strong>Team</strong>
                <span>One kit for the whole squad</span>
              </li>
            </ul>
          </div>

          <div className="editorial-media editorial-game-media" data-reveal="media">
            <div className="editorial-frame editorial-frame-main">
              <div className="editorial-parallax">
                <img
                  src="/assets/images/team-jersey.webp"
                  alt="Three players in black Kenean match jerseys"
                  data-parallax="0.05"
                  loading="lazy"
                />
              </div>
            </div>
            <div className="editorial-frame editorial-frame-inset">
              <div className="editorial-parallax">
                <img
                  src="/assets/images/fe0a426b7e49e9a4c69c8f9f69d1c1fa.webp"
                  alt="Double Pass Ethiopia squad in black match jerseys"
                  data-parallax="0.09"
                  loading="lazy"
                />
              </div>
            </div>
            <span className="editorial-stamp" aria-hidden="true">
              Kenean
              <b>2026</b>
            </span>
          </div>
        </div>
      </section>

      {/* 02 — EVERY DETAIL MATTERS */}
      <section className="editorial-section editorial-detail" aria-labelledby="editorial-detail-title">
        <div className="editorial-inner editorial-inner-stack">
          <div className="editorial-head">
            <p className="editorial-index" data-reveal>
              <span>02</span> Every detail matters
            </p>
            <h2 className="editorial-title" id="editorial-detail-title" data-reveal style={{ ['--delay' as string]: '80ms' }}>
              Close up, the details
              <br />
              <em>carry the design.</em>
            </h2>
            <p className="editorial-lead editorial-lead-narrow" data-reveal style={{ ['--delay' as string]: '160ms' }}>
              Ribbed cuffs and collar bands, side panels, stitch lines, hem bands and fabric weave.
              In the kit studio each part is separate, so you set each one yourself.
            </p>
          </div>

          <div className="editorial-tiles">
            <figure className="editorial-tile editorial-tile-tall" data-reveal>
              <div className="editorial-parallax">
                <img
                  src="/assets/images/65cec450e446d8debc4f8874f9f049c5.webp"
                  alt="Close view of navy Kenean tracksuit tops, collar and crest detail"
                  data-parallax="0.05"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>01</span>
                <div>
                  <strong>Collar and crest</strong>
                  <small>Height, trim and fold.</small>
                </div>
              </figcaption>
            </figure>
            <figure className="editorial-tile" data-reveal style={{ ['--delay' as string]: '110ms' }}>
              <div className="editorial-parallax">
                <img
                  src="/assets/images/d52b87f05ff163606e4a9dbf8674b719.webp"
                  alt="Players walking onto the pitch in navy tracksuit tops, back view"
                  data-parallax="0.08"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>02</span>
                <div>
                  <strong>Back view</strong>
                  <small>Name and number follow the garment curve.</small>
                </div>
              </figcaption>
            </figure>
            <figure className="editorial-tile" data-reveal style={{ ['--delay' as string]: '220ms' }}>
              <div className="editorial-parallax">
                <img
                  src="/assets/images/07355e7eb5d7861fa564565173e970c0.webp"
                  alt="Double Pass Ethiopia team photo in white away kits with an orange goalkeeper kit"
                  data-parallax="0.06"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>03</span>
                <div>
                  <strong>Colour families</strong>
                  <small>Home, away and goalkeeper tones.</small>
                </div>
              </figcaption>
            </figure>
          </div>

          <ul className="editorial-detail-strip" data-reveal>
            <li>
              <i className="editorial-swatch editorial-swatch-weave" aria-hidden="true" />
              <span>
                <strong>Fabric weave</strong>
                <small>Matte jersey cloth with a fine knit texture</small>
              </span>
            </li>
            <li>
              <i className="editorial-swatch editorial-swatch-rib" aria-hidden="true" />
              <span>
                <strong>Rib knit</strong>
                <small>Collar, cuffs, waistbands and sock tops</small>
              </span>
            </li>
            <li>
              <i className="editorial-swatch editorial-swatch-panel" aria-hidden="true" />
              <span>
                <strong>Panels</strong>
                <small>Side panels, sleeves and shoulder yoke</small>
              </span>
            </li>
            <li>
              <i className="editorial-swatch editorial-swatch-stitch" aria-hidden="true" />
              <span>
                <strong>Stitch lines</strong>
                <small>Hems, seams and joins on every garment</small>
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* 03 — YOUR TEAM. YOUR IDENTITY. */}
      <section className="editorial-section editorial-identity" aria-labelledby="editorial-identity-title">
        <div className="editorial-inner editorial-identity-layout">
          <div className="editorial-identity-media" data-reveal="media">
            <div className="editorial-frame editorial-identity-main">
              <div className="editorial-parallax">
                <img
                  src="/assets/images/753b0aff971bdf7542f0b529ba4bb665.webp"
                  alt="Double Pass team portrait in navy tracksuits"
                  data-parallax="0.06"
                  loading="lazy"
                />
              </div>
            </div>
            <div className="editorial-frame editorial-identity-small">
              <div className="editorial-parallax">
                <img
                  src="/assets/images/footballer-jersey.webp"
                  alt="Player in a black Kenean match jersey during play"
                  data-parallax="0.1"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          <div className="editorial-identity-copy">
            <p className="editorial-index" data-reveal>
              <span>03</span> Your team. Your identity.
            </p>
            <h2 className="editorial-title" id="editorial-identity-title" data-reveal style={{ ['--delay' as string]: '80ms' }}>
              One look.
              <br />
              <em>Every piece.</em>
            </h2>
            <p className="editorial-lead" data-reveal style={{ ['--delay' as string]: '160ms' }}>
              Build the full kit in 3D: jersey, shorts, socks and tracksuit. Set colours, add your pattern,
              upload your logo, and place names and numbers.
            </p>
            <ul className="editorial-kit-list" data-reveal style={{ ['--delay' as string]: '230ms' }}>
              <li>
                <b>Jersey</b>
                <span>Short or long sleeve, collar, cuffs, side panels and crest placement.</span>
              </li>
              <li>
                <b>Shorts and socks</b>
                <span>Matched to the jersey or kept separate, with stripe and wordmark options.</span>
              </li>
              <li>
                <b>Tracksuit</b>
                <span>Zip jacket with stand collar and full-length trousers, styled together.</span>
              </li>
            </ul>
            <div className="editorial-actions" data-reveal style={{ ['--delay' as string]: '300ms' }}>
              <button type="button" className="button editorial-cta-primary" onClick={() => navigate('custom')}>
                Start your kit <ArrowUpRight size={16} />
              </button>
              <button type="button" className="button editorial-cta-ghost" onClick={() => navigate('shop')}>
                Explore the collection <ArrowDownRight size={16} />
              </button>
            </div>
            <button type="button" className="editorial-text-link" onClick={() => navigate('gallery')}>
              See previous work <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
