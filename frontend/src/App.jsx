import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
/* Frontend-only mode: no backend server needed. Catalog lives in this file +
   admin-added products/inquiries in the browser localStorage. */
const assetUrl = (path) => path || '';
import MobileIconBadge from './components/MobileIconBadge.jsx';

/* Shop contact — set VITE_WHATSAPP_NUMBER / VITE_SHOP_EMAIL in frontend/.env */
const WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER || '923000000000';
const SHOP_EMAIL = import.meta.env.VITE_SHOP_EMAIL || 'hello@ranamobile.com';
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const fallbackImage = 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=85';
const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`;

const inventoryCategories = [
  { key: 'mobile', label: 'Mobiles', icon: 'bi-phone' },
  { key: 'lcd-display', label: 'LCD / Display', icon: 'bi-display' },
  { key: 'battery', label: 'Batteries', icon: 'bi-battery-half' },
  { key: 'charging-port', label: 'Charging Port', icon: 'bi-usb-plug' },
  { key: 'camera', label: 'Camera', icon: 'bi-camera' },
  { key: 'speaker', label: 'Speaker', icon: 'bi-volume-up' },
  { key: 'microphone', label: 'Microphone', icon: 'bi-mic' },
  { key: 'flex', label: 'Flex', icon: 'bi-bezier2' },
  { key: 'fingerprint', label: 'Fingerprint', icon: 'bi-fingerprint' },
  { key: 'vibration', label: 'Vibration', icon: 'bi-phone-vibrate' },
  { key: 'antenna', label: 'Antenna', icon: 'bi-broadcast' },
  { key: 'buttons', label: 'Buttons', icon: 'bi-toggle-on' },
  { key: 'other-parts', label: 'Other Parts', icon: 'bi-three-dots' },
  { key: 'panel', label: 'Panels', icon: 'bi-grid-3x3-gap' },
  { key: 'charger', label: 'Chargers', icon: 'bi-plug' },
  { key: 'leds', label: 'LEDs', icon: 'bi-lightbulb' },
  { key: 'charging-lead', label: 'Charging Leads', icon: 'bi-usb-plug' },
  { key: 'charging-ic', label: 'Charging IC', icon: 'bi-cpu' },
  { key: 'power-ic-pmic', label: 'Power IC / PMIC', icon: 'bi-cpu-fill' },
  { key: 'cpu-processor', label: 'CPU / Processor', icon: 'bi-memory' },
  { key: 'emmc-ufs', label: 'eMMC / UFS', icon: 'bi-device-ssd' },
  { key: 'ram', label: 'RAM', icon: 'bi-memory' },
  { key: 'audio-ic', label: 'Audio IC', icon: 'bi-soundwave' },
  { key: 'backlight-ic', label: 'Backlight IC', icon: 'bi-brightness-high' },
  { key: 'display-lcd-ic', label: 'Display / LCD IC', icon: 'bi-display' },
  { key: 'touch-ic', label: 'Touch IC', icon: 'bi-hand-index' },
  { key: 'usb-type-c-ic', label: 'USB / Type-C IC', icon: 'bi-usb-c' },
  { key: 'rf-network-ic', label: 'RF / Network IC', icon: 'bi-reception-4' },
  { key: 'wifi-bluetooth-ic', label: 'Wi-Fi / Bluetooth IC', icon: 'bi-wifi' },
  { key: 'flash-torch-ic', label: 'Flash / Torch IC', icon: 'bi-flashlight' },
  { key: 'battery-fuel-gauge-ic', label: 'Battery / Fuel Gauge IC', icon: 'bi-battery-charging' },
  { key: 'camera-ic', label: 'Camera IC', icon: 'bi-camera-reels' },
];
const categoryInfo = (key) => inventoryCategories.find((c) => c.key === key)
  || { key, label: String(key || 'Other').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), icon: 'bi-box-seam' };
function allCategories() {
  const known = new Map(inventoryCategories.map((c) => [c.key, c]));
  try {
    (JSON.parse(localStorage.getItem('rana_products')) || []).forEach((m) => {
      if (m.category && !known.has(m.category)) known.set(m.category, categoryInfo(m.category));
    });
  } catch { /* noop */ }
  return [...known.values()];
}
const brandLabel = (mobile) => mobile.brand?.name || mobile.name;

/* Shop catalog starts empty — products are added from the admin panel
   (/admin) and saved in the browser. No demo/sample data. */
const demoAll = [];
const demoByCategory = (cat) => demoAll.filter((m) => m.category === cat);

function localProducts() {
  try { return JSON.parse(localStorage.getItem('rana_products')) || []; } catch { return []; }
}
function getCatalog() { return [...localProducts(), ...demoAll]; }
function catalogBrands() {
  const map = new Map();
  getCatalog().forEach((m) => {
    const name = m.brand?.name; if (!name) return;
    const slug = m.brand.slug || name.toLowerCase();
    if (!map.has(slug)) map.set(slug, { _id: `brand-${name}`, name, slug, modelCount: 0 });
    map.get(slug).modelCount += 1;
  });
  return [...map.values()];
}
async function fetchOrDemo(path) {
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const catalog = getCatalog();
  if (pathname === '/brands') {
    const search = (params.get('search') || '').toLowerCase();
    return { data: catalogBrands().filter((b) => !search || b.name.toLowerCase().includes(search)), demo: false };
  }
  if (pathname.startsWith('/brands/')) {
    const slug = pathname.split('/')[2];
    const brand = catalogBrands().find((b) => b.slug === slug);
    return { data: brand ? { brand, mobiles: catalog.filter((m) => m.brand.slug === slug) } : null, demo: false };
  }
  if (pathname === '/mobiles') {
    let list = catalog;
    if (params.get('category')) list = list.filter((m) => m.category === params.get('category'));
    if (params.get('featured') === 'true') list = list.filter((m) => m.featured);
    if (params.get('stock') === 'true') list = list.filter((m) => m.stock);
    return { data: list, demo: false };
  }
  if (pathname.startsWith('/mobiles/')) {
    const slug = pathname.split('/')[2];
    const mobile = catalog.find((m) => m.slug === slug);
    return { data: mobile ? { mobile } : null, demo: false };
  }
  return { data: [], demo: false };
}

/* Favourites + Compare stored in localStorage, synced across components */
function useLocalList(key) {
  const [list, setList] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
  });
  useEffect(() => {
    const sync = () => { try { setList(JSON.parse(localStorage.getItem(key)) || []); } catch { /* noop */ } };
    window.addEventListener(`rana-${key}`, sync);
    return () => window.removeEventListener(`rana-${key}`, sync);
  }, [key]);
  const save = (next) => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(`rana-${key}`));
    setList(next);
  };
  const toggle = (item, max = 99) => {
    const exists = list.some((x) => x._id === item._id);
    if (exists) save(list.filter((x) => x._id !== item._id));
    else if (list.length < max) save([...list, item]);
    return !exists;
  };
  return { list, toggle, save, has: (id) => list.some((x) => x._id === id) };
}

function useReveal(dep) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.revealed)');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('revealed'); io.unobserve(e.target); } });
    }, { threshold: 0.1 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

function SplashScreen() {
  return (
    <main className="splash-screen">
      <div className="splash-logo">
        <span className="splash-mark">RM</span>
        <strong>RANA MOBILE</strong>
        <small>MOBILES · PARTS · ACCESSORIES</small>
        <div className="splash-bar"><i /></div>
      </div>
    </main>
  );
}


function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('rana_theme') || 'light');
  const [showTop, setShowTop] = useState(false);
  const compare = useLocalList('rana_compare');
  const location = useLocation();
  useReveal(location.pathname);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('rana_theme', theme);
  }, [theme]);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); setMenuOpen(false); }, [location.pathname]);

  const nav = [
    ['/', 'Home'], ['/brands', 'Brands'], ['/mobiles', 'Mobiles'],
    ['/inventory/battery', 'Batteries'], ['/inventory/panel', 'Panels'],
    ['/compare', 'Compare'], ['/contact', 'Contact'],
  ];
  return (
    <>
      <div className="top-strip">
        <span><i className="bi bi-truck" /> Pakistan bhar mein delivery</span>
        <span className="d-none d-md-inline"><i className="bi bi-shield-check" /> Checking warranty available</span>
        <a href={waLink('Assalam o Alaikum, mujhe mobile ke baray mein maloomat chahiye.')} target="_blank" rel="noreferrer">
          <i className="bi bi-whatsapp" /> WhatsApp par order karein
        </a>
      </div>
      <nav className="navbar navbar-expand-lg navbar-dark site-nav sticky-top">
        <div className="container">
          <Link className="navbar-brand" to="/"><span className="brand-mark">R</span> Rana <b>Mobile</b></Link>
          <button className="navbar-toggler" type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Toggle navigation">
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}>
            <div className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
              {nav.map(([to, label]) => (
                <Link key={to} className={`nav-link ${location.pathname === to ? 'active' : ''}`} to={to}>{label}</Link>
              ))}
              <button type="button" className="theme-toggle" aria-label="Dark / light mode"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
              </button>
              <Link className="nav-link nav-admin" to="/admin">Admin <i className="bi bi-arrow-up-right" /></Link>
            </div>
          </div>
        </div>
      </nav>
      {children}
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <h5><span className="brand-mark">R</span> Rana Mobile Shop</h5>
            <p>Mobiles, spare parts aur accessories — saaf maloomat, sahi qeemat, bharosa ke saath.</p>
            <div className="footer-social">
              <a href={waLink('Assalam o Alaikum')} target="_blank" rel="noreferrer" aria-label="WhatsApp"><i className="bi bi-whatsapp" /></a>
              <a href={`mailto:${SHOP_EMAIL}`} aria-label="Email"><i className="bi bi-envelope" /></a>
              <Link to="/contact" aria-label="Contact"><i className="bi bi-geo-alt" /></Link>
            </div>
          </div>
          <div>
            <small>Explore</small>
            <Link to="/brands">Brands</Link><Link to="/mobiles">Mobiles</Link>
            <Link to="/inventory/battery">Batteries</Link><Link to="/inventory/panel">Panels</Link>
          </div>
          <div>
            <small>Popular parts</small>
            <Link to="/inventory/lcd-display">LCD / Display</Link>
            <Link to="/inventory/charging-port">Charging Port</Link>
            <Link to="/inventory/camera">Camera</Link>
            <Link to="/inventory/charger">Chargers</Link>
          </div>
          <div>
            <small>Contact</small>
            <a href={waLink('Assalam o Alaikum')} target="_blank" rel="noreferrer">WhatsApp karein</a>
            <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>
            <Link to="/contact">Shop se rabta</Link>
          </div>
        </div>
        <div className="container copyright">
          <span>© {new Date().getFullYear()} Rana Mobile Shop. Built for better choices.</span>
          <span className="developer-credit">Website designed and developed by <strong>Hasnain</strong>.</span>
        </div>
      </footer>
      {compare.list.length > 0 && location.pathname !== '/compare' && (
        <div className="compare-bar">
          <span><i className="bi bi-bar-chart" /> {compare.list.length} mobile compare ke liye</span>
          <Link className="btn btn-sm btn-light" to="/compare">Compare karein</Link>
          <button type="button" className="compare-clear" onClick={() => compare.save([])} aria-label="Clear compare">×</button>
        </div>
      )}
      {showTop && (
        <button type="button" className="back-top" aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <i className="bi bi-arrow-up" />
        </button>
      )}
    </>
  );
}

function Loading() { return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>; }
function Skeletons({ count = 8 }) {
  return (
    <div className="mobile-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton-card" key={i}><div className="skeleton-img" /><div className="skeleton-line w60" /><div className="skeleton-line w40" /></div>
      ))}
    </div>
  );
}
function Empty({ text }) {
  return <div className="empty-state reveal"><i className="bi bi-box-seam" /><h4>{text}</h4><p>Try adjusting your search or check back soon.</p></div>;
}
function SectionHeading({ eyebrow, title, link, text }) {
  return (
    <div className="section-heading reveal">
      <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div>
      {link && <Link to={link}>{text} <i className="bi bi-arrow-up-right" /></Link>}
    </div>
  );
}
function BrandCard({ brand }) {
  return (
    <Link className="brand-card reveal" to={`/brands/${brand.slug}`}>
      <div className="logo-tile">{brand.logo ? <img src={assetUrl(brand.logo)} alt="" /> : <span>{brand.name?.slice(0, 1)}</span>}</div>
      <div><h5>{brand.name}</h5><p>{brand.modelCount || 0} models <i className="bi bi-arrow-up-right" /></p></div>
    </Link>
  );
}
function MobileCard({ mobile }) {
  const favs = useLocalList('rana_favs');
  const compare = useLocalList('rana_compare');
  const discount = mobile.oldPrice && mobile.oldPrice > mobile.price
    ? Math.round(((mobile.oldPrice - mobile.price) / mobile.oldPrice) * 100) : 0;
  const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  return (
    <Link className="mobile-card reveal" to={`/mobiles/${mobile.slug}`}>
      <div className="mobile-image">
        {mobile.featured && <span className="badge-sale">Featured</span>}
        {discount > 0 && <span className="badge-discount">-{discount}%</span>}
        <button type="button" aria-label="Favourite" className={`card-action fav ${favs.has(mobile._id) ? 'on' : ''}`}
          onClick={stop(() => favs.toggle(mobile))}>
          <i className={`bi ${favs.has(mobile._id) ? 'bi-heart-fill' : 'bi-heart'}`} />
        </button>
        <button type="button" aria-label="Compare" className={`card-action cmp ${compare.has(mobile._id) ? 'on' : ''}`}
          onClick={stop(() => compare.toggle(mobile))}>
          <i className="bi bi-bar-chart" />
        </button>
        <strong className="image-name-fallback">{mobile.name}</strong>
        {mobile.image
          ? <img src={assetUrl(mobile.image)} alt={mobile.name} loading="lazy"
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImage; }} />
          : <MobileIconBadge brandName={brandLabel(mobile)} category={mobile.category || 'mobile'} size="md" className="product-fallback-icon" />}
      </div>
      <div className="mobile-card-details">
        <small className="eyebrow">{mobile.brand?.name} · {categoryInfo(mobile.category).label}</small>
        <h5>{mobile.name}</h5>
        {mobile.specifications?.ram && (
          <p className="card-specs">{mobile.specifications.ram} RAM · {mobile.specifications.storage} · {mobile.specifications.battery}</p>
        )}
        <div className="d-flex justify-content-between align-items-center">
          <strong>{money(mobile.price)}</strong>
          {mobile.stock ? <span className="stock">In stock</span> : <span className="out-stock">Out of stock</span>}
        </div>
        {mobile.oldPrice > mobile.price && <del className="old-price">{money(mobile.oldPrice)}</del>}
      </div>
    </Link>
  );
}
function CategoryLinks({ selectedCategory, onSelectCategory }) {
  const navigate = useNavigate();
  return (
    <div className="category-link-grid home-category-grid">
      {allCategories().map((category) => (
        <button type="button" aria-pressed={selectedCategory === category.key}
          className={`category-link reveal ${selectedCategory === category.key ? 'active' : ''}`}
          key={category.key}
          onClick={() => { onSelectCategory(category.key); navigate(`/inventory/${category.key}`); }}>
          <i className={`bi ${category.icon}`} />
          <span>{category.label}</span>
          <i className="bi bi-arrow-up-right" />
        </button>
      ))}
    </div>
  );
}

function Home() {
  const [brands, setBrands] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('mobile');
  const [heroSearch, setHeroSearch] = useState('');
  const navigate = useNavigate();
  const selectedCategoryInfo = categoryInfo(selectedCategory);
  useReveal(latest.length + featured.length);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchOrDemo('/brands'),
      fetchOrDemo('/mobiles?featured=true'),
      fetchOrDemo(`/mobiles?category=${selectedCategory}`),
    ]).then(([b, f, l]) => {
      setBrands(b.data.slice(0, 6));
      setFeatured(f.data.slice(0, 4));
      setLatest(l.data.slice(0, 8));
      setDemo(b.demo || f.demo || l.demo);
    }).finally(() => setLoading(false));
  }, [selectedCategory]);

  return (
    <Layout>
      <section className="hero">
        <div className="hero-orb orb-a" /><div className="hero-orb orb-b" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="eyebrow light">THE SMARTER WAY TO SHOP</div>
            <h1>Find your<br /><em>perfect mobile.</em></h1>
            <p>Mobiles, batteries, panels aur har spare part — trusted brands, saaf details aur sahi qeemat ke saath.</p>
            <form className="hero-search" onSubmit={(e) => { e.preventDefault(); navigate(`/mobiles?search=${encodeURIComponent(heroSearch)}`); }}>
              <i className="bi bi-search" />
              <input value={heroSearch} onChange={(e) => setHeroSearch(e.target.value)} placeholder="Mobile ya part search karein" />
              <button type="submit">Search</button>
            </form>
            <div className="d-flex gap-3 flex-wrap mt-3">
              <Link className="btn btn-light btn-lg" to="/mobiles">Explore mobiles <i className="bi bi-arrow-up-right" /></Link>
              <Link className="btn btn-outline-light btn-lg" to="/brands">View brands</Link>
            </div>
            <div className="hero-stats">
              <div><strong>{brands.length}</strong><small>Brands</small></div>
              <div><strong>{allCategories().length}</strong><small>Categories</small></div>
              <div><strong>100%</strong><small>Checking warranty</small></div>
            </div>
          </div>
          <div className="hero-phone" aria-hidden="true">
            <div className="phone-frame">
              <div className="phone-notch" />
              <div className="phone-screen">
                <small>RANA MOBILE</small>
                <strong>Mobiles &amp; Parts</strong>
                <span className="phone-price">Sahi qeemat, bharosa</span>
                <div className="phone-chip-row"><span>Batteries</span><span>Panels</span></div>
                <div className="phone-chip-row"><span>Chargers</span><span>ICs</span></div>
                <span className="phone-cta">Order on WhatsApp</span>
              </div>
            </div>
            <span className="float-chip chip-a"><i className="bi bi-battery-charging" /> Batteries</span>
            <span className="float-chip chip-b"><i className="bi bi-display" /> Panels</span>
            <span className="float-chip chip-c"><i className="bi bi-cpu" /> ICs & Parts</span>
          </div>
        </div>
        <div className="brand-marquee" aria-hidden="true">
          <div className="brand-track">
            {[...inventoryCategories.slice(0, 8), ...inventoryCategories.slice(0, 8)].map((c, i) => <span key={i}>{c.label}<em>✦</em></span>)}
          </div>
        </div>
      </section>

      <main className="container py-5">
        <SectionHeading eyebrow="Shop by category" title="Har part, ek jagah" />
        <CategoryLinks selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

        <SectionHeading eyebrow="Latest arrivals" title={selectedCategoryInfo.label}
          link={`/inventory/${selectedCategoryInfo.key}`} text={`View all ${selectedCategoryInfo.label.toLowerCase()}`} />
        {loading ? <Skeletons /> : (
          <div className="mobile-grid">
            {latest.length ? latest.map((m) => <MobileCard key={m._id} mobile={m} />)
              : <Empty text="Abhi products add nahi hue — admin panel (/admin) se add karein." />}
          </div>
        )}

        <SectionHeading eyebrow="Top brands" title="Shop by brand" link="/brands" text="All brands" />
        <div className="brand-grid">{brands.map((b) => <BrandCard key={b._id} brand={b} />)}</div>

        <SectionHeading eyebrow="Editor's picks" title="Worth a closer look" link="/mobiles?featured=true" text="See all picks" />
        {loading ? <Skeletons count={4} /> : (
          <div className="mobile-grid">
            {featured.length ? featured.map((m) => <MobileCard key={m._id} mobile={m} />)
              : <Empty text="Abhi featured products nahi hain — admin panel se add karein." />}
          </div>
        )}

        <section className="why-section reveal">
          <div><div className="eyebrow">WHY RANA MOBILE</div><h2>Less guesswork.<br /><em>More confidence.</em></h2></div>
          <div className="why-grid">
            {[
              ['bi-stars', 'Curated selection', 'The models people are actually looking for.'],
              ['bi-search', 'Useful details', 'Specs that make comparing simple.'],
              ['bi-shield-check', 'Trust the choice', 'Clear, current information at a glance.'],
              ['bi-whatsapp', 'WhatsApp order', 'Ek message mein order aur maloomat.'],
              ['bi-tools', 'Har spare part', 'Battery se IC tak, sab categories.'],
              ['bi-arrow-repeat', 'Easy checking', 'Checking warranty ke saath tasalli.'],
            ].map(([icon, title, copy]) => (
              <div className="why-item" key={title}><i className={`bi ${icon}`} /><h5>{title}</h5><p>{copy}</p></div>
            ))}
          </div>
        </section>

        <section className="cta-band reveal">
          <div>
            <h2>Mobile ya part chahiye?</h2>
            <p>WhatsApp par message karein — model, qeemat aur availability foran bata denge.</p>
          </div>
          <a className="btn btn-light btn-lg" href={waLink('Assalam o Alaikum, mujhe mobile/part ki maloomat chahiye.')} target="_blank" rel="noreferrer">
            <i className="bi bi-whatsapp" /> WhatsApp karein
          </a>
        </section>
      </main>
    </Layout>
  );
}

function Brands() {
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [demo, setDemo] = useState(false);
  useReveal(brands.length);
  useEffect(() => {
    fetchOrDemo(`/brands${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then(({ data, demo: d }) => { setBrands(data); setDemo(d); });
  }, [search]);
  return (
    <Layout>
      <main className="container page-space">
        <SectionHeading eyebrow="The collection" title="Shop by brand" />
        <div className="search-box mb-4">
          <i className="bi bi-search" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search brands" />
        </div>
        <div className="brand-grid">
          {brands.length ? brands.map((b) => <BrandCard key={b._id} brand={b} />) : <Empty text="No brands found." />}
        </div>
      </main>
    </Layout>
  );
}

function Mobiles() {
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [brand, setBrand] = useState('');
  const [maxPrice, setMaxPrice] = useState(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [favsOnly, setFavsOnly] = useState(false);
  const favs = useLocalList('rana_favs');
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || '';
  const featuredOnly = searchParams.get('featured') === 'true';
  useReveal(all.length);

  useEffect(() => {
    setLoading(true);
    fetchOrDemo('/mobiles?category=mobile')
      .then(({ data, demo: d }) => { setAll(data); setDemo(d); })
      .finally(() => setLoading(false));
  }, []);

  const brandNames = useMemo(() => [...new Set(all.map((m) => m.brand?.name).filter(Boolean))], [all]);
  const filtered = useMemo(() => {
    let list = all.filter((m) =>
      (!search || m.name.toLowerCase().includes(search.toLowerCase()) || m.brand?.name?.toLowerCase().includes(search.toLowerCase())) &&
      (!brand || m.brand?.name === brand) &&
      (maxPrice === null || Number(m.price) <= maxPrice) &&
      (!inStockOnly || m.stock) &&
      (!featuredOnly || m.featured) &&
      (!favsOnly || favs.has(m._id)));
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [all, search, brand, maxPrice, inStockOnly, featuredOnly, favsOnly, sort, favs.list]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  return (
    <Layout>
      <main className="container page-space">
        <SectionHeading eyebrow="The collection" title="Find your next mobile" />
        <div className="filter-panel reveal">
          <div className="search-box grow">
            <i className="bi bi-search" />
            <input value={search} onChange={(e) => setParam('search', e.target.value)} placeholder="Search models ya brand" />
          </div>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand">
            <option value="">Sab brands</option>
            {brandNames.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort">
            <option value="">Recently added</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
          <label className="price-range">
            <span>{maxPrice === null ? 'Qeemat: koi limit nahi' : `Max ${money(maxPrice)}`}</span>
            <input type="range" min="0" max={Math.max(10000, ...all.map((m) => Number(m.price) || 0))}
              step="1000" value={maxPrice ?? Math.max(10000, ...all.map((m) => Number(m.price) || 0))}
              onChange={(e) => setMaxPrice(Number(e.target.value))} />
            {maxPrice !== null && <button type="button" className="btn btn-link btn-sm p-0 text-start" onClick={() => setMaxPrice(null)}>Limit khatam karein</button>}
          </label>
          <label className="check-chip"><input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} /> In stock</label>
          <label className="check-chip"><input type="checkbox" checked={favsOnly} onChange={(e) => setFavsOnly(e.target.checked)} /> <i className="bi bi-heart-fill" /> Favourites</label>
        </div>
        <p className="result-count">{filtered.length} mobile{filtered.length === 1 ? '' : 's'} mile</p>
        {loading ? <Skeletons /> : (
          <div className="mobile-grid">
            {filtered.length ? filtered.map((m) => <MobileCard key={m._id} mobile={m} />)
              : <Empty text="No mobile models found." />}
          </div>
        )}
      </main>
    </Layout>
  );
}

function InventoryPage() {
  const { category: requestedCategory } = useParams();
  const category = categoryInfo(requestedCategory);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  useReveal(items.length);

  useEffect(() => {
    setLoading(true);
    fetchOrDemo(`/mobiles?category=${category.key}&stock=true`)
      .then(({ data, demo: d }) => { setItems(data); setDemo(d); })
      .finally(() => setLoading(false));
  }, [category.key]);

  const filtered = items.filter((item) => {
    const term = search.toLowerCase();
    return !term || item.name.toLowerCase().includes(term) || item.brand?.name?.toLowerCase().includes(term);
  });
  const grouped = filtered.reduce((groups, item) => {
    const name = item.brand?.name || 'Other';
    (groups[name] = groups[name] || []).push(item);
    return groups;
  }, {});

  return (
    <Layout>
      <main className="container page-space">
        <SectionHeading eyebrow="Inventory section" title={category.label} />
        <div className="search-box mb-4">
          <i className="bi bi-search" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${category.label.toLowerCase()}`} />
        </div>
        <div className="category-chips">
          {allCategories().map((c) => (
            <Link key={c.key} to={`/inventory/${c.key}`} className={c.key === category.key ? 'active' : ''}>
              <i className={`bi ${c.icon}`} /> {c.label}
            </Link>
          ))}
        </div>
        {loading ? <Skeletons /> : Object.keys(grouped).length ? (
          <div className="brand-section-list">
            {Object.entries(grouped).map(([brandName, brandItems]) => (
              <section key={brandName} className="brand-section-panel mb-5">
                <div className="section-heading brand-section-heading">
                  <div><div className="eyebrow">Brand</div><h3>{brandName}</h3></div>
                </div>
                <div className="mobile-grid">{brandItems.map((item) => <MobileCard key={item._id} mobile={item} />)}</div>
              </section>
            ))}
          </div>
        ) : <Empty text={`No stock available in ${category.label.toLowerCase()} right now.`} />}
      </main>
    </Layout>
  );
}

function BrandDetails() {
  const { slug } = useParams();
  const [data, setData] = useState(undefined);
  useReveal(data?.mobiles?.length || 0);
  useEffect(() => {
    fetchOrDemo(`/brands/${slug}`).then(({ data: d }) => setData(d));
  }, [slug]);
  if (data === undefined) return <Layout><Loading /></Layout>;
  if (!data) return <Layout><main className="container page-space"><Empty text="Ye brand nahi mila." /></main></Layout>;
  return (
    <Layout>
      <main className="container page-space">
        <Link className="back-link" to="/brands"><i className="bi bi-arrow-left" /> All brands</Link>
        <div className="brand-hero reveal">
          <div className="logo-tile large">{data.brand.logo ? <img src={assetUrl(data.brand.logo)} alt="" /> : <span>{data.brand.name[0]}</span>}</div>
          <div>
            <div className="eyebrow">Brand collection</div>
            <h1>{data.brand.name}</h1>
            <p>{data.brand.description || `Explore the latest ${data.brand.name} models and compare the details that matter.`}</p>
            <small>{data.mobiles.length} models listed</small>
          </div>
        </div>
        <div className="mobile-grid">
          {data.mobiles.length ? data.mobiles.map((m) => <MobileCard key={m._id} mobile={m} />)
            : <Empty text="No mobile models found for this brand." />}
        </div>
      </main>
    </Layout>
  );
}

function MobileDetails() {
  const { slug } = useParams();
  const [data, setData] = useState(undefined);
  const [related, setRelated] = useState([]);
  const [months, setMonths] = useState(12);
  const [copied, setCopied] = useState(false);
  const favs = useLocalList('rana_favs');
  const compare = useLocalList('rana_compare');
  useReveal(related.length);

  useEffect(() => {
    fetchOrDemo(`/mobiles/${slug}`)
      .then(({ data: d }) => setData(d));
  }, [slug]);

  useEffect(() => {
    if (!data?.mobile) return;
    const m = data.mobile;
    fetchOrDemo(`/mobiles?category=${m.category || 'mobile'}`)
      .then(({ data: list }) => setRelated(
        list.filter((x) => x._id !== m._id && x.brand?.name === m.brand?.name)
          .concat(list.filter((x) => x._id !== m._id && x.brand?.name !== m.brand?.name))
          .slice(0, 4)));
  }, [data]);

  if (data === undefined) return <Layout><Loading /></Layout>;
  if (!data) return <Layout><main className="container page-space"><Empty text="Ye product nahi mila." /></main></Layout>;
  const { mobile } = data;
  const discount = mobile.oldPrice > mobile.price
    ? Math.round(((mobile.oldPrice - mobile.price) / mobile.oldPrice) * 100) : 0;
  const monthly = Math.ceil(Number(mobile.price) / months);
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* noop */ }
  };

  return (
    <Layout>
      <main className="container page-space">
        <Link className="back-link" to={`/brands/${mobile.brand.slug}`}>
          <i className="bi bi-arrow-left" /> Back to {mobile.brand.name}
        </Link>
        <div className="product-detail">
          <div className="product-photo reveal">
            {discount > 0 && <span className="badge-discount big">-{discount}% OFF</span>}
            {mobile.image
              ? <img src={assetUrl(mobile.image)} alt={mobile.name}
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImage; }} />
              : <MobileIconBadge brandName={brandLabel(mobile)} category={mobile.category || 'mobile'} size="lg" className="product-fallback-icon" />}
          </div>
          <div className="product-info reveal">
            <div className="eyebrow">{mobile.brand.name} · {categoryInfo(mobile.category).label}</div>
            <h1>{mobile.name}</h1>
            <p className="product-description">{mobile.description || 'A closer look at the features and details of this mobile.'}</p>
            <div className="price-line">
              <strong>{money(mobile.price)}</strong>
              {mobile.oldPrice > mobile.price && <del>{money(mobile.oldPrice)}</del>}
            </div>
            <p className={mobile.stock ? 'stock' : 'out-stock'}>
              <i className="bi bi-circle-fill" /> {mobile.stock ? 'In stock — order ke liye tayyar' : 'Currently unavailable'}
            </p>
            <div className="installment-box">
              <div>
                <small>Installment estimate</small>
                <strong>{money(monthly)}<span>/month</span></strong>
              </div>
              <div className="month-toggle">
                {[3, 6, 12].map((m) => (
                  <button key={m} type="button" className={months === m ? 'active' : ''} onClick={() => setMonths(m)}>{m} mo</button>
                ))}
              </div>
            </div>
            <div className="d-flex gap-2 mt-4 flex-wrap">
              <a className="btn btn-success btn-lg" target="_blank" rel="noreferrer"
                href={waLink(`Assalam o Alaikum, mujhe ${mobile.name} (${money(mobile.price)}) chahiye. Kya ye available hai?`)}>
                <i className="bi bi-whatsapp" /> WhatsApp inquiry
              </a>
              <button type="button" className="btn btn-outline-dark btn-lg" onClick={() => favs.toggle(mobile)}>
                <i className={`bi ${favs.has(mobile._id) ? 'bi-heart-fill text-danger' : 'bi-heart'}`} /> Favourite
              </button>
              <button type="button" className="btn btn-outline-dark btn-lg" onClick={() => compare.toggle(mobile)}>
                <i className="bi bi-bar-chart" /> Compare
              </button>
              <button type="button" className="btn btn-outline-secondary btn-lg" onClick={share}>
                <i className="bi bi-share" /> {copied ? 'Link copied!' : 'Share'}
              </button>
            </div>
            <div className="trust-row">
              <span><i className="bi bi-shield-check" /> Checking warranty</span>
              <span><i className="bi bi-truck" /> Delivery available</span>
              <span><i className="bi bi-cash-coin" /> Cash on delivery</span>
            </div>
          </div>
        </div>

        <section className="specs-section reveal">
          <div className="eyebrow">The details</div>
          <h2>Specifications</h2>
          <div className="spec-table">
            {Object.entries(mobile.specifications || {}).filter(([, v]) => v).map(([key, value]) => (
              <div key={key}><span>{key.replace(/([A-Z])/g, ' $1')}</span><strong>{value}</strong></div>
            ))}
          </div>
          {mobile.colors?.length > 0 && <p className="colors"><b>Available colors:</b> {mobile.colors.join(' · ')}</p>}
        </section>

        {related.length > 0 && (
          <>
            <SectionHeading eyebrow="You may also like" title="Related products" link="/mobiles" text="All mobiles" />
            <div className="mobile-grid">{related.map((m) => <MobileCard key={m._id} mobile={m} />)}</div>
          </>
        )}
      </main>
      <div className="sticky-buy">
        <div><small>{mobile.name}</small><strong>{money(mobile.price)}</strong></div>
        <a className="btn btn-success" target="_blank" rel="noreferrer"
          href={waLink(`Assalam o Alaikum, mujhe ${mobile.name} (${money(mobile.price)}) chahiye.`)}>
          <i className="bi bi-whatsapp" /> Order karein
        </a>
      </div>
    </Layout>
  );
}

function Compare() {
  const compare = useLocalList('rana_compare');
  const items = compare.list;
  const specKeys = [...new Set(items.flatMap((m) => Object.keys(m.specifications || {})))];
  return (
    <Layout>
      <main className="container page-space">
        <SectionHeading eyebrow="Side by side" title="Compare mobiles" link="/mobiles" text="Add more" />
        {items.length === 0 ? (
          <Empty text="Compare list khaali hai — kisi mobile par chart wala button dabayen." />
        ) : (
          <>
            <div className="compare-table-wrap reveal">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th />
                    {items.map((m) => (
                      <th key={m._id}>
                        {m.image && <img src={assetUrl(m.image)} alt={m.name} />}
                        <Link to={`/mobiles/${m.slug}`}>{m.name}</Link>
                        <button type="button" className="compare-remove" onClick={() => compare.toggle(m)}>Remove ×</button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Price</td>{items.map((m) => <td key={m._id}><strong>{money(m.price)}</strong></td>)}</tr>
                  <tr><td>Brand</td>{items.map((m) => <td key={m._id}>{m.brand?.name}</td>)}</tr>
                  <tr><td>Stock</td>{items.map((m) => <td key={m._id}>{m.stock ? 'In stock' : 'Out of stock'}</td>)}</tr>
                  {specKeys.map((key) => (
                    <tr key={key}>
                      <td>{key.replace(/([A-Z])/g, ' $1')}</td>
                      {items.map((m) => <td key={m._id}>{m.specifications?.[key] || '—'}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <td />
                    {items.map((m) => (
                      <td key={m._id}>
                        <a className="btn btn-success btn-sm" target="_blank" rel="noreferrer"
                          href={waLink(`Assalam o Alaikum, mujhe ${m.name} (${money(m.price)}) chahiye.`)}>
                          <i className="bi bi-whatsapp" /> Order
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <button type="button" className="btn btn-outline-danger mt-3" onClick={() => compare.save([])}>
              Compare list clear karein
            </button>
          </>
        )}
      </main>
    </Layout>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: '', product: '', message: '' });
  const send = (e) => {
    e.preventDefault();
    // Inquiry browser mein save hoti hai (admin panel mein dikhti hai); WhatsApp bhi khulta hai.
    try {
      const saved = JSON.parse(localStorage.getItem('rana_inquiries')) || [];
      saved.unshift({ ...form, at: new Date().toISOString() });
      localStorage.setItem('rana_inquiries', JSON.stringify(saved));
    } catch { /* noop */ }
    const text = `Assalam o Alaikum, mera naam ${form.name || '—'} hai. ` +
      (form.product ? `Mujhe ${form.product} ke baray mein maloomat chahiye. ` : '') + form.message;
    window.open(waLink(text), '_blank');
  };
  return (
    <Layout>
      <main className="container page-space narrow">
        <div className="eyebrow">We're here to help</div>
        <h1>Talk to the shop.</h1>
        <p className="lead">Have a question about a model, availability, or what to choose? Reach out and we'll help you find the right fit.</p>
        <div className="contact-list reveal">
          <a href={waLink('Assalam o Alaikum')} target="_blank" rel="noreferrer">
            <i className="bi bi-whatsapp" /><span><small>WhatsApp</small><b>Message karein</b></span><i className="bi bi-arrow-up-right" />
          </a>
          <a href={`mailto:${SHOP_EMAIL}`}>
            <i className="bi bi-envelope" /><span><small>Email</small><b>{SHOP_EMAIL}</b></span><i className="bi bi-arrow-up-right" />
          </a>
        </div>

        <form className="contact-form reveal" onSubmit={send}>
          <h3>Quick inquiry</h3>
          <input required placeholder="Aap ka naam" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Product / model (maslan Galaxy A15 battery)" value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })} />
          <textarea rows="4" placeholder="Aap ka sawal…" value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <button type="submit" className="btn btn-success btn-lg">
            <i className="bi bi-whatsapp" /> WhatsApp par bhejein
          </button>
        </form>

        <section className="faq reveal">
          <h3>Aksar sawal</h3>
          {[
            ['Kya delivery hoti hai?', 'Ji, Pakistan bhar mein delivery available hai. Order WhatsApp par confirm karein.'],
            ['Checking warranty milti hai?', 'Parts par checking warranty di jati hai — tafseel order ke waqt confirm kar lein.'],
            ['Payment kaise karun?', 'Cash on delivery aur advance payment dono options hain.'],
            ['Purana mobile exchange hota hai?', 'Model aur condition par depend karta hai — WhatsApp par photo bhej kar pooch lein.'],
          ].map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </section>
      </main>
    </Layout>
  );
}

/* Local admin — no backend, no limits. Password: rana123 (change below).
   Any product/category/brand/field can be added; data lives in localStorage. */
const ADMIN_PASSWORD = 'rana123';
const emptyForm = {
  name: '', brand: '', price: '', oldPrice: '', category: 'mobile', customCategory: '',
  image: '', description: '', colors: '', quantity: '', stock: true, featured: false,
  specs: [{ key: '', value: '' }],
};
function LocalAdmin() {
  const [unlocked, setUnlocked] = useState(sessionStorage.getItem('rana_admin') === '1');
  const [password, setPassword] = useState('');
  const [products, setProducts] = useState(localProducts);
  const [editingId, setEditingId] = useState(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [notice, setNotice] = useState('');
  const [inquiries, setInquiries] = useState(() => {
    try { return JSON.parse(localStorage.getItem('rana_inquiries')) || []; } catch { return []; }
  });
  const [form, setForm] = useState(emptyForm);
  useReveal(products.length);

  const saveProducts = (next) => { setProducts(next); localStorage.setItem('rana_products', JSON.stringify(next)); };
  const slugify = (t) => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';
  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 3500); };

  const buildProduct = (base = {}) => {
    const category = form.customCategory.trim() ? slugify(form.customCategory) : form.category;
    const specifications = {};
    form.specs.forEach(({ key, value }) => { if (key.trim() && value.trim()) specifications[key.trim()] = value.trim(); });
    return {
      ...base,
      _id: base._id || `local-${Date.now()}`,
      slug: base.slug || `${slugify(form.name)}-${Date.now().toString(36)}`,
      name: form.name.trim(),
      brand: { name: form.brand.trim() || 'Rana Mobile', slug: slugify(form.brand.trim() || 'Rana Mobile') },
      price: Number(form.price) || 0,
      oldPrice: Number(form.oldPrice) || null,
      image: form.image.trim() || null,
      category,
      stock: form.stock,
      featured: form.featured,
      quantity: Number(form.quantity) || 0,
      description: form.description.trim() || 'Rana Mobile Shop par available hai. WhatsApp par confirm karein.',
      specifications,
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
    };
  };

  const submitProduct = (e) => {
    e.preventDefault();
    if (editingId) {
      saveProducts(products.map((m) => (m._id === editingId ? buildProduct(m) : m)));
      flash('Product update ho gaya ✔');
    } else {
      saveProducts([buildProduct(), ...products]);
      flash('Product add ho gaya ✔ Website par dikh raha hoga.');
    }
    setForm(emptyForm); setEditingId(null);
  };

  const startEdit = (m) => {
    setEditingId(m._id);
    setForm({
      name: m.name, brand: m.brand?.name || '', price: m.price ?? '', oldPrice: m.oldPrice ?? '',
      category: inventoryCategories.some((c) => c.key === m.category) ? m.category : 'mobile',
      customCategory: inventoryCategories.some((c) => c.key === m.category) ? '' : categoryInfo(m.category).label,
      image: m.image && !m.image.startsWith('data:') ? m.image : '',
      description: m.description || '', colors: (m.colors || []).join(', '),
      quantity: m.quantity ?? '', stock: m.stock !== false, featured: !!m.featured,
      specs: Object.entries(m.specifications || {}).length
        ? Object.entries(m.specifications).map(([key, value]) => ({ key, value }))
        : [{ key: '', value: '' }],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onPhoto = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        setForm((f) => ({ ...f, image: canvas.toDataURL('image/jpeg', 0.82) }));
        flash('Photo lag gayi ✔');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const bulkAdd = () => {
    const rows = bulkText.split('\n').map((r) => r.trim()).filter(Boolean);
    const added = rows.map((row, i) => {
      const [name, brand = 'Rana Mobile', price = '0', category = 'mobile'] = row.split(',').map((x) => x.trim());
      return {
        _id: `local-${Date.now()}-${i}`, slug: `${slugify(name)}-${Date.now().toString(36)}${i}`,
        name, brand: { name: brand, slug: slugify(brand) }, price: Number(price) || 0,
        oldPrice: null, image: null, category: slugify(category), stock: true, featured: false,
        quantity: 0, description: 'Rana Mobile Shop par available hai. WhatsApp par confirm karein.',
        specifications: {}, colors: [],
      };
    }).filter((m) => m.name);
    if (!added.length) return flash('Pehle lines likho: Naam, Brand, Qeemat, Category');
    saveProducts([...added, ...products]);
    setBulkText('');
    flash(`${added.length} products add ho gaye ✔`);
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ products, inquiries }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rana-mobile-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importBackup = (file) => {
    if (!file) return;
    file.text().then((text) => {
      try {
        const data = JSON.parse(text);
        const list = Array.isArray(data) ? data : data.products;
        if (!Array.isArray(list)) throw new Error('bad file');
        saveProducts(list);
        if (Array.isArray(data.inquiries)) {
          setInquiries(data.inquiries);
          localStorage.setItem('rana_inquiries', JSON.stringify(data.inquiries));
        }
        flash('Backup restore ho gaya ✔');
      } catch { flash('Ye backup file sahi nahi hai'); }
    });
  };

  if (!unlocked) {
    return (
      <Layout>
        <main className="container page-space narrow">
          <div className="eyebrow">Admin</div>
          <h1>Shop admin login</h1>
          <form className="contact-form" onSubmit={(e) => {
            e.preventDefault();
            if (password === ADMIN_PASSWORD) { sessionStorage.setItem('rana_admin', '1'); setUnlocked(true); }
            else alert('Password ghalat hai');
          }}>
            <input type="password" placeholder="Admin password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
            <button className="btn btn-dark btn-lg" type="submit">Login</button>
          </form>
        </main>
      </Layout>
    );
  }

  const visible = products.filter((m) =>
    !adminSearch || m.name.toLowerCase().includes(adminSearch.toLowerCase())
    || m.brand?.name?.toLowerCase().includes(adminSearch.toLowerCase())
    || categoryInfo(m.category).label.toLowerCase().includes(adminSearch.toLowerCase()));
  const brandSuggestions = [...new Set(products.map((m) => m.brand?.name).filter(Boolean))];

  return (
    <Layout>
      <main className="container page-space">
        <SectionHeading eyebrow="Admin panel" title="Kuch bhi add karein — koi limit nahi" />
        {notice && <div className="demo-banner" style={{ background: '#dcfce7', borderColor: '#86efac', color: '#14532d' }}>{notice}</div>}

        <div className="filter-panel" style={{ display: 'block' }}>
          <h4>{editingId ? 'Product edit karein' : 'Naya product add karein'}</h4>
          <p className="text-muted">Sirf naam zaroori hai — baqi sab optional. Mobile, panel, battery, charger, ya koi bhi cheez.</p>
          <form className="contact-form" style={{ border: 0, padding: 0, marginTop: 12 }} onSubmit={submitProduct}>
            <input required placeholder="Product naam * — maslan Samsung Galaxy A16 / A15 Panel / 5000mAh Battery" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Brand — maslan Samsung, Infinix, ya koi bhi naya brand" value={form.brand} list="brand-suggestions"
              onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            <datalist id="brand-suggestions">{brandSuggestions.map((b) => <option key={b} value={b} />)}</datalist>
            <div className="d-flex gap-2 flex-wrap">
              <input type="number" min="0" placeholder="Qeemat Rs. (optional)" value={form.price} style={{ flex: 1 }}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <input type="number" min="0" placeholder="Purani qeemat (discount ke liye)" value={form.oldPrice} style={{ flex: 1 }}
                onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} />
              <input type="number" min="0" placeholder="Quantity" value={form.quantity} style={{ flex: 1 }}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {allCategories().map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <input placeholder="Ya nayi category likho — maslan Covers, Handsfree, Memory Card (ye category ban jayegi)" value={form.customCategory}
              onChange={(e) => setForm({ ...form, customCategory: e.target.value })} />
            <label className="check-chip" style={{ justifyContent: 'center', padding: 14 }}>
              <i className="bi bi-camera" /> Computer/mobile se photo lagao
              <input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files[0])} />
            </label>
            {form.image?.startsWith('data:') && <img src={form.image} alt="" style={{ maxWidth: 220, borderRadius: 12 }} />}
            <input placeholder="Ya photo ka link (optional)" value={form.image.startsWith('data:') ? '' : form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })} />
            <textarea rows="3" placeholder="Description (optional)" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <input placeholder="Colors — comma se alag: Black, Blue, White" value={form.colors}
              onChange={(e) => setForm({ ...form, colors: e.target.value })} />
            <div>
              <b>Specifications</b> <small className="text-muted">(jitni chaho add karo — RAM, Battery, Size, Warranty…)</small>
              {form.specs.map((spec, i) => (
                <div className="d-flex gap-2 mt-2" key={i}>
                  <input placeholder="Naam — RAM" value={spec.key} style={{ flex: 1 }}
                    onChange={(e) => setForm({ ...form, specs: form.specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)) })} />
                  <input placeholder="Value — 8 GB" value={spec.value} style={{ flex: 1 }}
                    onChange={(e) => setForm({ ...form, specs: form.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                  <button type="button" className="btn btn-outline-danger"
                    onClick={() => setForm({ ...form, specs: form.specs.filter((_, j) => j !== i) })}>×</button>
                </div>
              ))}
              <button type="button" className="btn btn-outline-dark btn-sm mt-2"
                onClick={() => setForm({ ...form, specs: [...form.specs, { key: '', value: '' }] })}>+ Specification add karo</button>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <label className="check-chip"><input type="checkbox" checked={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.checked })} /> In stock</label>
              <label className="check-chip"><input type="checkbox" checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured (home par dikhao)</label>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <button className="btn btn-success btn-lg" type="submit">{editingId ? 'Update karein' : 'Product add karein'}</button>
              {editingId && <button type="button" className="btn btn-outline-secondary btn-lg"
                onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}
            </div>
          </form>
        </div>

        <div className="filter-panel" style={{ display: 'block' }}>
          <h4>Ek saath bohat saare products</h4>
          <p className="text-muted">Har line mein: <code>Naam, Brand, Qeemat, Category</code> — maslan:<br />
            <code>Samsung Galaxy A16, Samsung, 52000, mobile</code><br />
            <code>A15 Battery, Samsung, 2850, battery</code></p>
          <textarea rows="5" className="form-control" placeholder="Yahan lines paste karo…" value={bulkText}
            onChange={(e) => setBulkText(e.target.value)} />
          <button type="button" className="btn btn-dark mt-3" onClick={bulkAdd}>Saare add karein</button>
        </div>

        <div className="d-flex gap-2 flex-wrap mt-4">
          <button type="button" className="btn btn-outline-dark" onClick={exportBackup}>
            <i className="bi bi-download" /> Backup download karein</button>
          <label className="btn btn-outline-dark">
            <i className="bi bi-upload" /> Backup restore karein
            <input type="file" accept="application/json" hidden onChange={(e) => importBackup(e.target.files[0])} />
          </label>
        </div>

        <h3 className="mt-5">Mere products ({products.length})</h3>
        <div className="search-box mb-4">
          <i className="bi bi-search" />
          <input placeholder="Product, brand ya category search karein" value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)} />
        </div>
        {visible.length ? (
          <div className="mobile-grid">
            {visible.map((m) => (
              <div key={m._id}>
                <MobileCard mobile={m} />
                <div className="d-flex gap-2 mt-2 flex-wrap">
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => startEdit(m)}>Edit</button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => {
                    saveProducts([{ ...m, _id: `local-${Date.now()}`, slug: `${m.slug}-copy-${Date.now().toString(36)}`, name: `${m.name} (Copy)` }, ...products]);
                    flash('Copy ban gayi ✔');
                  }}>Copy</button>
                  <button type="button" className="btn btn-outline-danger btn-sm"
                    onClick={() => saveProducts(products.filter((x) => x._id !== m._id))}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        ) : <Empty text="Abhi koi product nahi — upar form se pehla product add karein." />}

        <h3 className="mt-5">Customer inquiries ({inquiries.length})</h3>
        {inquiries.length ? inquiries.map((inq, i) => (
          <div className="faq" key={i} style={{ marginTop: 10 }}>
            <details open>
              <summary>{inq.name} — {inq.product || 'General inquiry'}</summary>
              <p>{inq.message}</p>
              <small>{new Date(inq.at).toLocaleString()}</small>
            </details>
          </div>
        )) : <Empty text="Abhi koi inquiry nahi aayi." />}
        {inquiries.length > 0 && (
          <button type="button" className="btn btn-outline-danger mt-3" onClick={() => {
            localStorage.removeItem('rana_inquiries'); setInquiries([]);
          }}>Inquiries clear karein</button>
        )}
      </main>
    </Layout>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 1400);
    return () => window.clearTimeout(timer);
  }, []);
  if (showSplash) return <SplashScreen />;
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/brands" element={<Brands />} />
      <Route path="/brands/:slug" element={<BrandDetails />} />
      <Route path="/mobiles" element={<Mobiles />} />
      <Route path="/inventory/:category" element={<InventoryPage />} />
      <Route path="/mobiles/:slug" element={<MobileDetails />} />
      <Route path="/compare" element={<Compare />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/admin" element={<LocalAdmin />} />
      <Route path="/admin/*" element={<LocalAdmin />} />
      <Route path="*" element={<Layout><div className="container page-space"><h1>Page not found.</h1><Link to="/">Return home</Link></div></Layout>} />
    </Routes>
  );
}
