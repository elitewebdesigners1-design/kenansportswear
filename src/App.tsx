import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { KitStudio } from '@/components/Customizer';
import { Gallery, GalleryDetail } from '@/components/Gallery';
import { Reveal } from '@/components/Reveal';
import { colorName, sizeSummary, type CustomDesign } from '@/lib/studio';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';

type Page = 'home' | 'shop' | 'custom' | 'story' | 'contact' | 'gallery';
type Category = 'All' | 'Football kits' | 'Tracksuits' | 'Training wear';
type Product = {
  id: number;
  name: string;
  category: Exclude<Category, 'All'>;
  price: number;
  image: string;
  tag: string;
  description: string;
  colors: string[];
  fabric: string;
  fit: string;
  crest: string;
  care: string;
};
type CartItem = { product: Product; quantity: number; size: string; custom?: CustomDesign };

const categoryPhotoSlots: Record<Exclude<Category, 'All'>, string[]> = {
  'Football kits': [
    '/assets/images/fe0a426b7e49e9a4c69c8f9f69d1c1fa.webp',
    '/assets/images/753b0aff971bdf7542f0b529ba4bb665.webp',
    '/assets/images/07355e7eb5d7861fa564565173e970c0.webp',
  ],
  Tracksuits: ['/assets/images/d52b87f05ff163606e4a9dbf8674b719.webp'],
  'Training wear': ['/assets/images/footballer-jersey.webp'],
};

const brand = {
  name: 'KENEAN',
  descriptor: 'SPORTSWEAR',
  instagram: 'https://www.tiktok.com/@keneansportswear',
};

const products: Product[] = [
  {
    id: 1,
    name: 'Origin Match Jersey',
    category: 'Football kits',
    price: 1850,
    image: categoryPhotoSlots['Football kits'][0],
    tag: 'Signature',
    description: 'A bold match-day silhouette built around the geometric identity of the Ethiopian game.',
    colors: ['#15171a', '#e95d45', '#164f46'],
    fabric: 'Recycled polyester moisture-wicking mesh',
    fit: 'Athletic / tailored match fit',
    crest: 'Embroidered woven crest & sponsor',
    care: 'Cold wash, inside out, no tumble dry',
  },
  {
    id: 2,
    name: 'Collective Team Kit',
    category: 'Football kits',
    price: 3200,
    image: categoryPhotoSlots['Football kits'][1],
    tag: 'Teamwear',
    description: 'A complete visual language for teams who want to arrive as one.',
    colors: ['#15171a', '#e95d45', '#e1a928'],
    fabric: 'Performance double-knit mesh',
    fit: 'Relaxed team fit',
    crest: 'Heat-pressed crest application',
    care: 'Cold wash, do not iron print',
  },
  {
    id: 3,
    name: 'Sideline Track Set',
    category: 'Tracksuits',
    price: 3650,
    image: categoryPhotoSlots.Tracksuits[0],
    tag: 'New season',
    description: 'Presentation layers that keep the team identity sharp before and after the whistle.',
    colors: ['#171b20', '#d7e4df', '#d7a74e'],
    fabric: 'Brushed cotton-blend fleece',
    fit: 'Regular / unisex',
    crest: 'Embroidered chest mark',
    care: 'Cold wash, hang dry',
  },
  {
    id: 4,
    name: 'Training Core Top',
    category: 'Training wear',
    price: 1450,
    image: categoryPhotoSlots['Training wear'][0],
    tag: 'Everyday',
    description: 'Lightweight, expressive training wear for sessions that demand more.',
    colors: ['#111315', '#2d8173', '#df6046'],
    fabric: 'Stretch performance jersey',
    fit: 'Slim athletic fit',
    crest: 'Woven label',
    care: 'Cold wash, do not bleach',
  },
];

const sizes = ['XS', 'S', 'M', 'L', 'XL'];
const money = (value: number) => `ETB ${value.toLocaleString()}`;

function parseRoute(): { page: Page; slug: string | null } {
  const raw = window.location.pathname.replace(/\/+$/, '') || '/';
  if (raw === '/shop') return { page: 'shop', slug: null };
  if (raw === '/custom') return { page: 'custom', slug: null };
  if (raw === '/story') return { page: 'story', slug: null };
  if (raw === '/contact') return { page: 'contact', slug: null };
  if (raw === '/gallery') return { page: 'gallery', slug: null };
  if (raw.startsWith('/gallery/')) return { page: 'gallery', slug: decodeURIComponent(raw.slice('/gallery/'.length)) };
  return { page: 'home', slug: null };
}

function routePath(page: Page, slug?: string | null): string {
  if (page === 'home') return '/';
  if (page === 'gallery') return slug ? `/gallery/${encodeURIComponent(slug)}` : '/gallery';
  return `/${page}`;
}

function App() {
  const [page, setPage] = useState<Page>(() => parseRoute().page);
  const [gallerySlug, setGallerySlug] = useState<string | null>(() => parseRoute().slug);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('kenean-cart') ?? '[]') as CartItem[];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [sort, setSort] = useState('featured');
  const [search, setSearch] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    localStorage.setItem('kenean-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const onPop = () => {
      const next = parseRoute();
      setPage(next.page);
      setGallerySlug(next.slug);
      setMenuOpen(false);
      setDetailProduct(null);
      setCartOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);

  const navigate = (nextPage: Page, slug: string | null = null) => {
    const target = routePath(nextPage, slug);
    if (window.location.pathname !== target) window.history.pushState({}, '', target);
    setPage(nextPage);
    setGallerySlug(nextPage === 'gallery' ? slug : null);
    setMenuOpen(false);
    setDetailProduct(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (product: Product, size = 'M', custom?: CustomDesign, quantity = 1) => {
    setCart((current) => {
      const existing = current.find(
        (item) => item.product.id === product.id && item.size === size && !custom && !item.custom,
      );
      if (existing) return current.map((item) => (item === existing ? { ...item, quantity: item.quantity + quantity } : item));
      return [...current, { product, quantity, size, custom }];
    });
    setNotice(`${product.name} added to your bag`);
    setCartOpen(true);
    setTimeout(() => setNotice(''), 2600);
  };

  const updateQuantity = (index: number, amount: number) =>
    setCart((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, quantity: Math.max(1, item.quantity + amount) } : item,
      ),
    );
  const removeItem = (index: number) => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index));

  return (
    <div className="app-shell">
      <div className="announcement">
        MADE FOR THE ONES WHO MOVE DIFFERENTLY <span>•</span> ETHIOPIA / 2026 COLLECTION
      </div>
      <Header cartCount={cartCount} menuOpen={menuOpen} onMenu={() => setMenuOpen(!menuOpen)} onCart={() => setCartOpen(true)} navigate={navigate} />
      {menuOpen && <MobileMenu navigate={navigate} onClose={() => setMenuOpen(false)} />}
      <main>
        {page === 'home' && (
          <Home
            navigate={navigate}
            onProduct={(product) => setDetailProduct(product)}
            onQuick={(product) => setQuickProduct(product)}
            onAdd={addToCart}
          />
        )}
        {page === 'shop' && (
          <Shop
            search={search}
            setSearch={setSearch}
            category={selectedCategory}
            setCategory={setSelectedCategory}
            sort={sort}
            setSort={setSort}
            onProduct={(product) => setDetailProduct(product)}
            onAdd={addToCart}
          />
        )}
        {page === 'custom' && (
          <KitStudio
            products={products}
            onBack={() => navigate('home')}
            onAdd={(product, size, custom, quantity) =>
              addToCart(products.find((item) => item.id === product.id) ?? products[0], size, custom, quantity)
            }
          />
        )}
        {page === 'gallery' && !gallerySlug && <Gallery onOpen={(slug) => navigate('gallery', slug)} />}
        {page === 'gallery' && gallerySlug && (
          <GalleryDetail slug={gallerySlug} onBack={() => navigate('gallery')} onOpen={(slug) => navigate('gallery', slug)} />
        )}
        {page === 'story' && <Story navigate={navigate} />}
        {page === 'contact' && <Contact />}
      </main>
      <Footer navigate={navigate} />
      {detailProduct && (
        <ProductDetail
          product={detailProduct}
          onClose={() => setDetailProduct(null)}
          onAdd={addToCart}
          navigate={navigate}
        />
      )}
      {quickProduct && (
        <ProductModal product={quickProduct} onClose={() => setQuickProduct(null)} onAdd={addToCart} />
      )}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          total={cartTotal}
          onClose={() => setCartOpen(false)}
          onUpdate={updateQuantity}
          onRemove={removeItem}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
          navigate={navigate}
        />
      )}
      {checkoutOpen && <Checkout total={cartTotal} cart={cart} onClose={() => setCheckoutOpen(false)} />}
      {notice && (
        <div className="toast">
          <Check size={16} /> {notice}
        </div>
      )}
    </div>
  );
}

function Header({
  cartCount,
  menuOpen,
  onMenu,
  onCart,
  navigate,
}: {
  cartCount: number;
  menuOpen: boolean;
  onMenu: () => void;
  onCart: () => void;
  navigate: (page: Page) => void;
}) {
  return (
    <header className="site-header">
      <div className="header-left">
        <button className="mobile-menu-button" aria-label="Open menu" onClick={onMenu}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className="desktop-nav">
          <button onClick={() => navigate('shop')}>Shop</button>
          <button onClick={() => navigate('custom')}>Custom</button>
          <button onClick={() => navigate('gallery')}>Gallery</button>
          <button onClick={() => navigate('story')}>Story</button>
        </nav>
      </div>
      <button className="wordmark" onClick={() => navigate('home')}>
        <span>KENEAN</span>
        <small>SPORTSWEAR</small>
      </button>
      <div className="header-actions">
        <button className="bag-button" onClick={onCart}>
          <ShoppingBag size={18} />
          <span>
            Bag {cartCount > 0 && <b>{cartCount}</b>}
          </span>
        </button>
      </div>
    </header>
  );
}

function MobileMenu({ navigate, onClose }: { navigate: (page: Page) => void; onClose: () => void }) {
  return (
    <div className="mobile-menu">
      <button onClick={() => navigate('shop')}>
        Shop <ArrowRight size={16} />
      </button>
      <button onClick={() => navigate('custom')}>
        Custom kits <ArrowRight size={16} />
      </button>
      <button onClick={() => navigate('gallery')}>
        Previous work <ArrowRight size={16} />
      </button>
      <button onClick={() => navigate('story')}>
        Our story <ArrowRight size={16} />
      </button>
      <button onClick={() => navigate('contact')}>
        Contact <ArrowRight size={16} />
      </button>
      <button className="mobile-close" onClick={onClose}>
        Close menu <X size={16} />
      </button>
    </div>
  );
}

/* =================== HOME =================== */
function Home({
  navigate,
  onProduct,
  onQuick,
  onAdd,
}: {
  navigate: (page: Page) => void;
  onProduct: (product: Product) => void;
  onQuick: (product: Product) => void;
  onAdd: (product: Product, size?: string) => void;
}) {
  const [category, setCategory] = useState<Category>('All');
  const [sort, setSort] = useState('featured');
  const visibleProducts = useMemo(
    () =>
      products
        .filter((product) => category === 'All' || product.category === category)
        .sort((a, b) =>
          sort === 'price-low' ? a.price - b.price : sort === 'price-high' ? b.price - a.price : a.id - b.id,
        ),
    [category, sort],
  );

  return (
    <>
      {/* 1. OVERSIZED CAMPAIGN HERO — full-bleed football photography, deep navy
          tone and one large headline. The landscape team photo fills wide screens
          and the portrait kit photo fills tall screens. */}
      <section className="hero-campaign">
        <div className="hero-media" aria-hidden="true">
          <img
            className="hero-photo hero-photo-wide"
            src="/assets/images/fe0a426b7e49e9a4c69c8f9f69d1c1fa.webp"
            alt=""
          />
          <img className="hero-photo hero-photo-tall" src="/assets/images/team-jersey.webp" alt="" />
        </div>
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-inner">
          <p className="hero-kicker">Kenean Sportswear / Teamwear 2026</p>
          <h1 className="hero-title">
            <span>Built</span>
            <span>
              <em>for the</em>
            </span>
            <span>Game.</span>
          </h1>
          <p className="hero-lead">
            Performance, identity and teamwear. Designed to make every team stand out.
          </p>
          <div className="hero-actions">
            <button type="button" className="button hero-cta-primary" onClick={() => navigate('shop')}>
              Shop Collection <ArrowDownRight size={16} />
            </button>
            <button type="button" className="button hero-cta-ghost" onClick={() => navigate('custom')}>
              Design Your Kit <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* 3. FEATURED 4-COLUMN ROW */}
      <section className="featured-row">
        <div className="section-heading-row">
          <h2 className="section-heading">
            Featured <span>Pieces</span>
          </h2>
          <button className="text-button dark-text" onClick={() => navigate('shop')}>
            View all <ArrowRight size={15} />
          </button>
        </div>
        <div className="featured-grid">
          {products.map((product) => (
            <article className="featured-card" key={product.id} onClick={() => onQuick(product)}>
              <div className="card-image">
                <img src={product.image} alt={product.name} />
              </div>
              <div className="card-meta">
                <div>
                  <p className="card-club">{product.category}</p>
                  <h3>{product.name}</h3>
                  <p className="card-edition">{product.tag} · 2026</p>
                </div>
                <strong>{money(product.price)}</strong>
              </div>
              <button className="card-add-button" onClick={(event) => { event.stopPropagation(); onAdd(product); }}>
                Add to cart <Plus size={14} />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* 4. ASYMMETRICAL EDITORIAL LOOKBOOK */}
      <section className="lookbook">
        <div className="lookbook-intro">
          <div>
            <p className="eyebrow">Lookbook / 2026</p>
            <h2 className="section-heading">
              The Field
              <br />
              <span>Is Yours.</span>
            </h2>
          </div>
          <p>Editorial moments from the 2026 collection — jerseys styled in real-world settings, built for movement and identity.</p>
        </div>
        <div className="lookbook-grid">
          <Reveal className="lookbook-cell lb-center" delay={0}>
            <img src="/assets/images/fe0a426b7e49e9a4c69c8f9f69d1c1fa.webp" alt="Kenean football team in black match jerseys" />
          </Reveal>
          <Reveal className="lookbook-cell lb-left" delay={160}>
            <img src="/assets/images/07355e7eb5d7861fa564565173e970c0.webp" alt="Kenean team in white match jerseys" />
          </Reveal>
          <Reveal className="lookbook-cell lb-top-right" delay={300}>
            <img src="/assets/images/753b0aff971bdf7542f0b529ba4bb665.webp" alt="Kenean team portrait in blue tracksuits" />
          </Reveal>
          <Reveal className="lookbook-cell lb-bottom-right" delay={440}>
            <img src="/assets/images/d52b87f05ff163606e4a9dbf8674b719.webp" alt="Kenean team walking in blue tracksuits" />
          </Reveal>
        </div>
      </section>

      {/* 5. SHOP COLLECTION GRID */}
      <section className="shop-page">
        <div className="shop-title">
          <p className="eyebrow">The Collection / 2026</p>
          <h1>
            SHOP <span>COLLECTION</span>
          </h1>
          <p>Real kit. Clear identity. Built for the game in front of you.</p>
        </div>
        <div className="shop-layout">
          <aside className="shop-filters">
            <div className="filter-label">Category</div>
            <div className="filter-list">
              {(['All', 'Football kits', 'Tracksuits', 'Training wear'] as Category[]).map((item) => (
                <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>
                  {item}
                </button>
              ))}
            </div>
            <div className="filter-label">Sort</div>
            <label className="sort-box">
              <SlidersHorizontal size={14} />
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </aside>
          <div>
            <div className="shop-count">
              {visibleProducts.length} pieces <span>Available now</span>
            </div>
            <div className="shop-grid">
              {visibleProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} onProduct={onProduct} onAdd={onAdd} />
              ))}
            </div>
          </div>
        </div>
        <section className="team-order">
          <div>
            <p className="eyebrow">For the whole squad</p>
            <h2>
              Need a custom
              <br />
              <span>team order?</span>
            </h2>
          </div>
          <div>
            <p>Bring your colours, crest, and character. Our kit studio is the fastest way to get started.</p>
            <button className="button button-dark" onClick={() => navigate('custom')}>
              Enter the kit studio <ArrowUpRight size={15} />
            </button>
          </div>
        </section>
      </section>
    </>
  );
}

function ProductCard({
  product,
  index,
  onProduct,
  onAdd,
}: {
  product: Product;
  index: number;
  onProduct: (product: Product) => void;
  onAdd: (product: Product, size?: string) => void;
}) {
  return (
    <article className="product-card" onClick={() => onProduct(product)}>
      <div className="product-image">
        <img src={product.image} alt={product.name} />
        <span className="product-index">0{index + 1}</span>
        <span className="product-tag">{product.tag}</span>
      </div>
      <div className="product-info">
        <div>
          <h3>{product.name}</h3>
          <p>{product.category}</p>
        </div>
        <strong>{money(product.price)}</strong>
      </div>
      <button className="card-add-button" onClick={(event) => { event.stopPropagation(); onAdd(product); }}>
        Add to cart <Plus size={14} />
      </button>
    </article>
  );
}

/* =================== SHOP PAGE =================== */
function Shop({
  search,
  setSearch,
  category,
  setCategory,
  sort,
  setSort,
  onProduct,
  onAdd,
}: {
  search: string;
  setSearch: (value: string) => void;
  category: Category;
  setCategory: (value: Category) => void;
  sort: string;
  setSort: (value: string) => void;
  onProduct: (product: Product) => void;
  onAdd: (product: Product, size?: string) => void;
}) {
  const filtered = useMemo(
    () =>
      products
        .filter(
          (product) =>
            (category === 'All' || product.category === category) &&
            product.name.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) =>
          sort === 'price-low' ? a.price - b.price : sort === 'price-high' ? b.price - a.price : a.id - b.id,
        ),
    [category, search, sort],
  );

  return (
    <section className="shop-page">
      <div className="shop-title">
        <p className="eyebrow">The Collection / 2026</p>
        <h1>
          SHOP <span>COLLECTION</span>
        </h1>
        <p>Real kit. Clear identity. Built for the game in front of you.</p>
      </div>
      <div className="shop-layout">
        <aside className="shop-filters">
          <div className="filter-label">Category</div>
          <div className="filter-list">
            {(['All', 'Football kits', 'Tracksuits', 'Training wear'] as Category[]).map((item) => (
              <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="filter-label">Search</div>
          <label className="search-box">
            <Search size={14} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search pieces" />
          </label>
          <div className="filter-label" style={{ marginTop: '24px' }}>
            Sort by
          </div>
          <label className="sort-box">
            <SlidersHorizontal size={14} />
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
            <ChevronDown size={13} />
          </label>
        </aside>
        <div>
          <div className="shop-count">
            {filtered.length} pieces <span>Available now</span>
          </div>
          {filtered.length > 0 ? (
            <div className="shop-grid">
              {filtered.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} onProduct={onProduct} onAdd={onAdd} />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <h2>No pieces found.</h2>
              <p>Try another search or category.</p>
            </div>
          )}
        </div>
      </div>
      <section className="team-order">
        <div>
          <p className="eyebrow">For the whole squad</p>
          <h2>
            Need a custom
            <br />
            <span>team order?</span>
          </h2>
        </div>
        <div>
          <p>Bring your colours, crest, and character. Our kit studio is the fastest way to get started.</p>
          <button className="button button-dark" onClick={() => onAdd(products[1])}>
            Add a team kit <Plus size={15} />
          </button>
        </div>
      </section>
    </section>
  );
}

/* =================== PRODUCT DETAIL (split view) =================== */
function ProductDetail({
  product,
  onClose,
  onAdd,
  navigate,
}: {
  product: Product;
  onClose: () => void;
  onAdd: (product: Product, size?: string) => void;
  navigate: (page: Page) => void;
}) {
  const [size, setSize] = useState('M');

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="product-detail-shell" style={{ width: 'min(1100px, 100%)', maxHeight: '92vh', overflow: 'auto' }} onMouseDown={(event) => event.stopPropagation()}>
        <div className="product-detail">
          <button className="detail-back" onClick={onClose}>
            <ArrowLeft size={15} /> Back to collection
          </button>
          <div className="detail-layout">
            {/* LEFT: one real product photograph (no repeated fake views) */}
            <div className="detail-gallery">
              <div className="gallery-img">
                <img src={product.image} alt={product.name} />
              </div>
            </div>

            {/* RIGHT: sticky info */}
            <div className="detail-sticky">
              <p className="eyebrow">
                {product.category} / {product.tag}
              </p>
              <h2>{product.name}</h2>
              <strong className="detail-price">{money(product.price)}</strong>
              <p className="detail-desc">{product.description}</p>

              <div className="detail-block">
                <span className="detail-label">Select size</span>
                <div className="size-picker">
                  {sizes.map((item) => (
                    <button key={item} className={size === item ? 'active' : ''} onClick={() => setSize(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="detail-block">
                <span className="detail-label">Available colourways</span>
                <div className="swatches">
                  {product.colors.map((color) => (
                    <span key={color} style={{ background: color }} />
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '24px' }}>
                <button
                  className="button button-dark full-button"
                  onClick={() => {
                    onAdd(product, size);
                    onClose();
                  }}
                >
                  Add to cart <ShoppingBag size={16} />
                </button>
                <button
                  className="modal-link"
                  style={{ display: 'flex', justifyContent: 'center', marginTop: '14px' }}
                  onClick={() => {
                    onClose();
                    navigate('custom');
                  }}
                >
                  Need a custom version? <span>Start a team enquiry <ArrowRight size={14} /></span>
                </button>
              </div>

              <div className="detail-specs">
                <ul>
                  <li>
                    <b>Fabric</b> {product.fabric}
                  </li>
                  <li>
                    <b>Fit</b> {product.fit}
                  </li>
                  <li>
                    <b>Crest</b> {product.crest}
                  </li>
                  <li>
                    <b>Care</b> {product.care}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =================== QUICK VIEW MODAL =================== */
function ProductModal({
  product,
  onClose,
  onAdd,
}: {
  product: Product;
  onClose: () => void;
  onAdd: (product: Product, size?: string) => void;
}) {
  const [size, setSize] = useState('M');
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="product-modal" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={18} />
        </button>
        <div className="modal-image">
          <img src={product.image} alt={product.name} />
        </div>
        <div className="modal-copy">
          <p className="eyebrow">
            {product.category} / {product.tag}
          </p>
          <h2>{product.name}</h2>
          <strong className="modal-price">{money(product.price)}</strong>
          <p>{product.description}</p>
          <div className="detail-block">
            <span className="detail-label">Select size</span>
            <div className="size-picker">
              {sizes.map((item) => (
                <button key={item} className={size === item ? 'active' : ''} onClick={() => setSize(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="detail-block">
            <span className="detail-label">Available colourways</span>
            <div className="swatches">
              {product.colors.map((color) => (
                <span key={color} style={{ background: color }} />
              ))}
            </div>
          </div>
          <button
            className="button button-dark full-button"
            onClick={() => {
              onAdd(product, size);
              onClose();
            }}
          >
            Add to bag <ShoppingBag size={16} />
          </button>
          <div className="modal-link">
            Need a custom version? <span>Start a team enquiry <ArrowRight size={14} /></span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =================== CART DRAWER =================== */
function CartDrawer({
  cart,
  total,
  onClose,
  onUpdate,
  onRemove,
  onCheckout,
  navigate,
}: {
  cart: CartItem[];
  total: number;
  onClose: () => void;
  onUpdate: (index: number, amount: number) => void;
  onRemove: (index: number) => void;
  onCheckout: () => void;
  navigate: (page: Page) => void;
}) {
  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside className="cart-drawer" onMouseDown={(event) => event.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <p className="eyebrow">Your selection</p>
            <h2>
              Bag <span>({cart.length})</span>
            </h2>
          </div>
          <button onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {cart.length === 0 ? (
          <div className="empty-cart">
            <ShoppingBag size={28} />
            <h3>Your bag is waiting.</h3>
            <p>Explore the collection and find your starting piece.</p>
            <button
              className="button button-dark"
              onClick={() => {
                onClose();
                navigate('shop');
              }}
            >
              Explore pieces <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item, index) => (
                <div className="cart-item" key={`${item.product.id}-${item.size}-${index}`}>
                  <img src={item.product.image} alt={item.product.name} />
                  <div className="cart-item-copy">
                    <p>{item.product.category}</p>
                    <h3>{item.product.name}</h3>
                    <span>Size {item.size}</span>
                    {item.custom && (
                      <small className="cart-custom-summary">
                        {item.custom.palette}
                        {item.custom.sizes ? ` · ${sizeSummary(item.custom.sizes)}` : ''}
                        {' · '}
                        {item.custom.playerName || 'Custom player'}
                        {item.custom.playerNumber && item.custom.playerNumber !== 'No number' ? ` #${item.custom.playerNumber}` : ''}
                      </small>
                    )}
                    {item.custom?.shorts && (
                      <small className="cart-custom-summary">
                        Shorts {colorName(item.custom.shorts.body)} · Socks{' '}
                        {colorName(item.custom.socks?.body ?? item.custom.shorts.body)} · {item.custom.kitMode}
                      </small>
                    )}
                    <div className="quantity">
                      <button onClick={() => onUpdate(index, -1)}>
                        <Minus size={12} />
                      </button>
                      <b>{item.quantity}</b>
                      <button onClick={() => onUpdate(index, 1)}>
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="cart-item-price">
                    <strong>{item.custom ? 'Quote on request' : money(item.product.price * item.quantity)}</strong>
                    <button onClick={() => onRemove(index)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="drawer-summary">
              <div>
                <span>Subtotal</span>
                <strong>{money(total)}</strong>
              </div>
              <p>
                {cart.some((item) => item.custom)
                  ? 'Custom kits need price confirmation. Submit your request and our team will review it. '
                  : ''}
                Delivery calculated with your order enquiry.
              </p>
              <button className="button button-dark full-button" onClick={onCheckout}>
                Continue to enquiry <ArrowRight size={16} />
              </button>
              <button className="continue-link" onClick={onClose}>
                Continue shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

/* =================== CHECKOUT =================== */
function Checkout({ total, cart, onClose }: { total: number; cart: CartItem[]; onClose: () => void }) {
  const [sent, setSent] = useState(false);
  const hasCustom = cart.some((item) => item.custom);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(true);
  };
  if (sent)
    return (
      <div className="modal-backdrop">
        <div className="confirmation">
          <div className="confirmation-icon">
            <Check size={26} />
          </div>
          <p className="eyebrow">Enquiry ready</p>
          <h2>
            Your order brief
            <br />
            <span>is prepared.</span>
          </h2>
          <p>This demo is ready for the company's WhatsApp number to be connected. No message has been sent yet.</p>
          <button className="button button-dark" onClick={onClose}>
            Back to the collection <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="checkout-modal" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={18} />
        </button>
        <div className="checkout-intro">
          <p className="eyebrow">Order enquiry</p>
          <h2>
            Make it <span>yours.</span>
          </h2>
          <p>Tell us where to send the pieces. We'll prepare the next step with you.</p>
          <div className="checkout-total">
            <span>Estimated total</span>
            <strong>{hasCustom ? (total > 0 ? `${money(total)} + custom kits on quote` : 'Price on request') : money(total)}</strong>
            <small>{cart.reduce((sum, item) => sum + item.quantity, 0)} pieces selected</small>
            {hasCustom && <small>Custom kits need price confirmation. Submit your request and our team will review it.</small>}
          </div>
        </div>
        <form onSubmit={submit} className="checkout-form">
          <label>
            Full name
            <input required placeholder="Your name" />
          </label>
          <div className="form-row">
            <label>
              Phone number
              <input required type="tel" placeholder="+251" />
            </label>
            <label>
              WhatsApp number
              <input type="tel" placeholder="Same as phone" />
            </label>
          </div>
          <label>
            City & delivery details
            <textarea required rows={3} placeholder="Where should we deliver?" />
          </label>
          <label>
            Special instructions
            <textarea rows={3} placeholder="Sizing notes, team details, anything we should know" />
          </label>
          <button className="button button-dark full-button" type="submit">
            Prepare order brief <ArrowRight size={16} />
          </button>
          <small className="form-note">WhatsApp handoff becomes active once the company contact is configured.</small>
        </form>
      </div>
    </div>
  );
}

/* =================== STORY =================== */
function Story({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <section className="story-page">
      <div className="story-hero">
        <img src="/assets/images/bbb.jpg" alt="Kenean brand identity" />
        <div>
          <p className="eyebrow light">Our point of view</p>
          <h1>
            MORE THAN
            <br />
            <span>SPORTSWEAR.</span>
            <br />A TEAM IDENTITY.
          </h1>
        </div>
      </div>
      <div className="story-copy">
        <p className="eyebrow">The Kenean way / 01</p>
        <div className="story-grid">
          <h2>
            WEAR
            <br />
            <span>WHAT MOVES</span>
            <br />
            YOU.
          </h2>
          <div>
            <p className="lead">Kenean is a canvas for identity in motion.</p>
            <p>
              We make football and training wear for the people who show up with intent. For the team that enters
              together. For the individual who knows exactly what they want to say before the game begins.
            </p>
            <p>
              Our story is still being written — with every kit, every colour, and every person who chooses to move
              differently.
            </p>
            <button className="text-button dark-text" onClick={() => navigate('custom')}>
              Build your own signal <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
      <div className="story-image">
        <img src="/assets/images/footballer-jersey.webp" alt="Athlete in Kenean jersey" />
        <div>
          <p className="eyebrow light">Designed in Ethiopia</p>
          <h2>
            THE FIELD
            <br />
            <span>IS YOURS.</span>
          </h2>
        </div>
      </div>
    </section>
  );
}

/* =================== CONTACT =================== */
function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <section className="contact-page">
      <div className="contact-title">
        <p className="eyebrow">Start a conversation</p>
        <h1>
          LET'S MAKE
          <br />
          <span>THE NEXT MOVE.</span>
        </h1>
        <p>For product questions, teamwear, or a custom idea — send a note and we'll take it from there.</p>
      </div>
      <div className="contact-grid">
        <form
          className="contact-form"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(true);
          }}
        >
          <label>
            Your name
            <input required placeholder="Full name" />
          </label>
          <label>
            Phone number
            <input required type="tel" placeholder="+251" />
          </label>
          <label>
            What are you looking for?
            <textarea required rows={6} placeholder="Tell us about your team, order or idea" />
          </label>
          <button className="button button-dark" type="submit">
            {sent ? 'Message prepared' : 'Send enquiry'} <ArrowRight size={16} />
          </button>
          {sent && (
            <p className="success-note">
              <Check size={14} /> Your message is prepared. Connect the company contact to send it.
            </p>
          )}
        </form>
        <div className="contact-aside">
          <div>
            <span className="aside-label">Social</span>
            <a href={brand.instagram} target="_blank" rel="noreferrer">
              @keneansportswear <ArrowUpRight size={14} />
            </a>
          </div>
          <div>
            <span className="aside-label">WhatsApp</span>
            <p>Contact details to be configured</p>
          </div>
          <div>
            <span className="aside-label">Location</span>
            <p>Ethiopia</p>
          </div>
          <div className="contact-stamp">
            K
            <br />
            <span>/ CONTACT</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =================== FOOTER =================== */
function Footer({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <button className="wordmark footer-mark" onClick={() => navigate('home')}>
          <span>KENEAN</span>
          <small>SPORTSWEAR</small>
        </button>
        <div className="footer-cta">
          <p className="eyebrow">Ready when you are</p>
          <button onClick={() => navigate('custom')}>
            Create your kit <ArrowUpRight size={15} />
          </button>
        </div>
      </div>
      <div className="footer-links">
        <div>
          <span className="aside-label">Explore</span>
          <button onClick={() => navigate('shop')}>Shop</button>
          <button onClick={() => navigate('custom')}>Custom kits</button>
          <button onClick={() => navigate('gallery')}>Previous work</button>
          <button onClick={() => navigate('story')}>Our story</button>
        </div>
        <div>
          <span className="aside-label">Connect</span>
          <a href={brand.instagram} target="_blank" rel="noreferrer">
            TikTok / @keneansportswear
          </a>
          <button onClick={() => navigate('contact')}>Contact</button>
        </div>
        <div>
          <span className="aside-label">Note</span>
          <p>
            Designed for movement.
            <br />
            Made in Ethiopia.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>(c) 2026 Kenean Sportswear</span>
        <span>
          Made by <b>Become Digital.</b>
        </span>
      </div>
    </footer>
  );
}

export default App;
