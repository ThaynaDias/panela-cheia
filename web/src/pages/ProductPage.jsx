import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, formatPrice } from '../api.js';
import { MAX_QUANTITY, useStore } from '../store.jsx';

export default function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useStore();

  useEffect(() => {
    api(`/products/${id}`).then(setProduct).catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="empty" data-testid="product-not-found">
        <p>{error}</p>
        <Link to="/" className="btn">Voltar ao cardápio</Link>
      </div>
    );
  }
  if (!product) return <p className="muted" data-testid="loading">Carregando…</p>;

  return (
    <article className="detail" data-testid="product-detail">
      <Link to="/" className="back" data-testid="back-to-menu">← Voltar ao cardápio</Link>
      <div className="detail-body">
        <span className="emoji big" aria-hidden="true">{product.emoji}</span>
        <div>
          <h1 data-testid="detail-name">{product.name}</h1>
          <p className="muted" data-testid="detail-description">{product.description}</p>
          <p className="price" data-testid="detail-price">{formatPrice(product.price)}</p>

          {product.available ? (
            <div className="detail-actions">
              <div className="stepper" aria-label="Quantidade">
                <button
                  type="button"
                  data-testid="quantity-decrease"
                  aria-label="Diminuir quantidade"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => q - 1)}
                >−</button>
                <span data-testid="quantity-value" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  data-testid="quantity-increase"
                  aria-label="Aumentar quantidade"
                  disabled={quantity >= MAX_QUANTITY}
                  onClick={() => setQuantity((q) => q + 1)}
                >+</button>
              </div>
              <button type="button" className="btn" data-testid="detail-add-to-cart" onClick={() => addItem(product, quantity)}>
                Adicionar {formatPrice(product.price * quantity)}
              </button>
            </div>
          ) : (
            <p className="alert" data-testid="detail-unavailable">Este prato está indisponível no momento.</p>
          )}
        </div>
      </div>
    </article>
  );
}
