import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formatPrice } from '../api.js';
import { useStore } from '../store.jsx';

export default function Menu() {
  const [params, setParams] = useSearchParams();
  const category = params.get('categoria') ?? '';
  const query = params.get('busca') ?? '';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(query);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const { addItem } = useStore();

  useEffect(() => {
    api('/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setStatus('loading');
    const qs = new URLSearchParams();
    if (category) qs.set('category', category);
    if (query) qs.set('q', query);
    api(`/products?${qs}`)
      .then((data) => { setProducts(data); setStatus('ready'); })
      .catch((err) => { setErrorMessage(err.message); setStatus('error'); });
  }, [category, query]);

  const updateParams = (next) => {
    const merged = { categoria: category, busca: query, ...next };
    const clean = Object.fromEntries(Object.entries(merged).filter(([, v]) => v));
    setParams(clean);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    updateParams({ busca: search.trim() });
  };

  return (
    <>
      <section className="hero">
        <h1>Comida de verdade, quentinha na sua porta.</h1>
        <p>Pedido mínimo de R$ 20,00. Entrega grátis acima de R$ 80,00.</p>
        <form className="search" role="search" onSubmit={submitSearch}>
          <label htmlFor="search-input" className="sr-only">Buscar prato</label>
          <input
            id="search-input"
            data-testid="search-input"
            type="search"
            placeholder="Buscar prato, ex.: tapioca"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn" data-testid="search-button">Buscar</button>
        </form>
      </section>

      <div className="chips" role="group" aria-label="Categorias" data-testid="category-list">
        <button
          type="button"
          className={`chip ${!category ? 'active' : ''}`}
          aria-pressed={!category}
          data-testid="category-todos"
          onClick={() => updateParams({ categoria: '' })}
        >
          Todos
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${category === c.id ? 'active' : ''}`}
            aria-pressed={category === c.id}
            data-testid={`category-${c.id}`}
            onClick={() => updateParams({ categoria: c.id })}
          >
            {c.name}
          </button>
        ))}
      </div>

      {query && (
        <p className="results-info" data-testid="search-summary">
          Resultados para “{query}”{' '}
          <button
            type="button"
            className="link-button"
            data-testid="clear-search"
            onClick={() => { setSearch(''); updateParams({ busca: '' }); }}
          >
            Limpar busca
          </button>
        </p>
      )}

      {status === 'loading' && <p className="muted" data-testid="loading">Carregando cardápio…</p>}
      {status === 'error' && <p className="alert error" role="alert" data-testid="menu-error">{errorMessage}</p>}
      {status === 'ready' && products.length === 0 && (
        <div className="empty" data-testid="empty-results">
          <p>Nenhum prato encontrado.</p>
          <p className="muted">Tente outro nome ou veja todas as categorias.</p>
        </div>
      )}

      {status === 'ready' && products.length > 0 && (
        <ul className="grid" data-testid="product-list">
          {products.map((p) => (
            <li key={p.id} className={`card ${p.available ? '' : 'unavailable'}`} data-testid={`product-card-${p.id}`}>
              <Link to={`/prato/${p.id}`} className="card-link" data-testid={`product-link-${p.id}`}>
                <span className="emoji" aria-hidden="true">{p.emoji}</span>
                <h2 className="card-title" data-testid="product-name">{p.name}</h2>
                <p className="card-desc">{p.description}</p>
              </Link>
              <div className="card-footer">
                <strong data-testid="product-price">{formatPrice(p.price)}</strong>
                {p.available ? (
                  <button type="button" className="btn small" data-testid={`add-to-cart-${p.id}`} onClick={() => addItem(p)}>
                    Adicionar
                  </button>
                ) : (
                  <span className="tag" data-testid={`unavailable-${p.id}`}>Indisponível</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
