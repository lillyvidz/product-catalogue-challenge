import { useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { catalogueApi } from './api';
import type { CategoryProducts, Product } from './types';

function useLoad<T>(load: () => Promise<T>, dependencies: readonly unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    load().then((result) => {
      if (active) setData(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Something went wrong.');
    });
    return () => { active = false; };
  }, dependencies);

  return { data, error };
}

function Header() {
  const { data: categories } = useLoad(catalogueApi.categories);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/?q=${encodeURIComponent(query)}` : '/');
  }

  return (
    <header className="site-header">
      <Link to="/" className="wordmark" aria-label="Fieldwork home">FIELDWORK<span> / OBJECTS FOR EVERY DAY</span></Link>
      <nav className="category-nav" aria-label="Product categories">
        {categories?.map((category) => (
          <Link key={category} to={`/categories/${encodeURIComponent(category)}`}>{category}</Link>
        ))}
      </nav>
      <form className="search-form" role="search" onSubmit={submit}>
        <label className="visually-hidden" htmlFor="catalogue-search">Search products</label>
        <input id="catalogue-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the catalogue" />
        <button type="submit" aria-label="Search">Search</button>
      </form>
    </header>
  );
}

function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  return (
    <Link className="product-card" to={`/products/${product.id}`} style={{ animationDelay: `${index * 45}ms` }}>
      <div className="product-image"><img src={product.image} alt={product.title} loading="lazy" /></div>
      <div className="product-meta"><span>{product.category}</span><span>{product.rating?.rate ? `★ ${product.rating.rate.toFixed(1)}` : 'New'}</span></div>
      <h3>{product.title}</h3>
      <p className="price">${product.price.toFixed(2)}</p>
    </Link>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) return <p className="empty-state">No products found. Try another search.</p>;
  return <div className="product-grid">{products.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div>;
}

function HomePage() {
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const { data: featured, error: featuredError } = useLoad(catalogueApi.featured);
  const { data: results, error: searchError } = useLoad(() => catalogueApi.products(query), [query]);
  const { data: categories } = useLoad(catalogueApi.categories);

  return (
    <main>
      <section className="intro-band">
        <p className="eyebrow">A considered collection</p>
        <h1>Good things,<br /><em>chosen well.</em></h1>
        <p className="intro-copy">Useful objects for the everyday. Find a new favourite, or take a closer look at the pieces people love most.</p>
        <span className="intro-index">VOL. 01 &nbsp; / &nbsp; THE EDIT</span>
      </section>
      {query ? (
        <section className="content-section">
          <SectionHeading kicker="Search results" title={`“${query}”`} />
          {searchError ? <ErrorMessage message={searchError} /> : results ? <ProductGrid products={results} /> : <Loading />}
        </section>
      ) : (
        <section className="content-section">
          <SectionHeading kicker="The community edit" title="Top rated" note="Five favourites, selected by customer ratings." />
          {featuredError ? <ErrorMessage message={featuredError} /> : featured ? <ProductGrid products={featured} /> : <Loading />}
        </section>
      )}
      <section className="category-strip">
        <div><p className="eyebrow">Explore by type</p><h2>Find your corner.</h2></div>
        <div className="category-links">{categories?.map((category) => <Link key={category} to={`/categories/${encodeURIComponent(category)}`}>{category}<span aria-hidden="true">↗</span></Link>)}</div>
      </section>
    </main>
  );
}

function SectionHeading({ kicker, title, note }: { kicker: string; title: string; note?: string }) {
  return <div className="section-heading"><div><p className="eyebrow">{kicker}</p><h2>{title}</h2></div>{note && <p className="section-note">{note}</p>}</div>;
}

function CategoryPage() {
  const { category = '' } = useParams();
  const { data, error } = useLoad<CategoryProducts>(() => catalogueApi.category(category), [category]);

  return (
    <main className="page-content">
      <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><span>{category}</span></div>
      <SectionHeading kicker="Browse the collection" title={category} note="Customer favourites, followed by the full collection." />
      {error ? <ErrorMessage message={error} /> : data ? <>
        <h2 className="subheading">Top rated</h2><ProductGrid products={data.featured} />
        <h2 className="subheading additional-heading">More in {category}</h2><ProductGrid products={data.additional} />
      </> : <Loading />}
    </main>
  );
}

function ProductPage() {
  const { id = '' } = useParams();
  const { data: product, error } = useLoad(() => catalogueApi.product(id), [id]);
  const [enquiring, setEnquiring] = useState(false);

  if (error) return <main className="page-content"><ErrorMessage message={error} /></main>;
  if (!product) return <main className="page-content"><Loading /></main>;

  return (
    <main className="page-content">
      <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to={`/categories/${encodeURIComponent(product.category)}`}>{product.category}</Link><span>/</span><span>Details</span></div>
      <article className="product-detail">
        <div className="detail-image"><img src={product.image} alt={product.title} /></div>
        <div className="detail-copy">
          <p className="eyebrow">{product.category}{product.rating ? ` · ★ ${product.rating.rate.toFixed(1)} (${product.rating.count} reviews)` : ''}</p>
          <h1>{product.title}</h1>
          <p className="detail-price">${product.price.toFixed(2)}</p>
          <p className="description">{product.description}</p>
          <button className="primary-button" onClick={() => setEnquiring(true)}>Enquire about this piece <span aria-hidden="true">↗</span></button>
        </div>
      </article>
      {enquiring && <EnquiryDialog product={product} onClose={() => setEnquiring(false)} />}
    </main>
  );
}

function EnquiryDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await catalogueApi.enquire(product.id, {
        name: String(form.get('name') ?? ''),
        email: String(form.get('email') ?? ''),
        message: String(form.get('message') ?? ''),
      });
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your enquiry could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="enquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="enquiry-title">
        <button className="dialog-close" onClick={onClose} aria-label="Close enquiry">×</button>
        {sent ? <div className="thank-you"><p className="eyebrow">Message received</p><h2>Thank you.</h2><p>Your enquiry about {product.title} has been added to the sales inbox.</p><button className="primary-button" onClick={onClose}>Done</button></div> : <>
          <p className="eyebrow">A note to our team</p><h2 id="enquiry-title">Ask about this piece.</h2>
          <form className="enquiry-form" onSubmit={submit}>
            <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>What would you like to know?<textarea name="message" rows={4} required maxLength={2000} defaultValue={`I'm interested in ${product.title}.`} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'} <span aria-hidden="true">↗</span></button>
          </form>
        </>}
      </section>
    </div>
  );
}

function Loading() { return <p className="status-message" role="status">Loading the collection…</p>; }
function ErrorMessage({ message }: { message: string }) { return <p className="error-message" role="alert">{message}. Check that the catalogue service is running and try again.</p>; }

export default function App() {
  return <><Header /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/categories/:category" element={<CategoryPage />} />
    <Route path="/products/:id" element={<ProductPage />} />
    <Route path="*" element={<main className="page-content"><h1>Page not found</h1><Link to="/">Return to the catalogue</Link></main>} />
  </Routes><footer className="site-footer"><span>FIELDWORK / PRODUCT CATALOGUE</span><span>Selected with intention.</span></footer></>;
}