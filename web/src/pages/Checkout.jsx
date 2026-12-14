import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { useQuote } from '../useQuote.js';
import Summary from '../components/Summary.jsx';

const emptyAddress = { cep: '', street: '', number: '', complement: '', neighborhood: '', city: '' };

const fields = [
  { name: 'cep', label: 'CEP', placeholder: '00000-000', required: 'Informe o CEP.' },
  { name: 'street', label: 'Rua', required: 'Informe a rua.' },
  { name: 'number', label: 'Número', required: 'Informe o número.' },
  { name: 'complement', label: 'Complemento (opcional)' },
  { name: 'neighborhood', label: 'Bairro', required: 'Informe o bairro.' },
  { name: 'city', label: 'Cidade', required: 'Informe a cidade.' },
];

export default function Checkout() {
  const { cart, coupon, session, clearCart, logout } = useStore();
  const totals = useQuote(cart, coupon);
  const navigate = useNavigate();
  const [address, setAddress] = useState(emptyAddress);
  const [payment, setPayment] = useState('pix');
  const [changeFor, setChangeFor] = useState('');
  const [errors, setErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  if (!session) return <Navigate to="/login?redirect=/checkout" replace />;
  if (cart.length === 0) return <Navigate to="/carrinho" replace />;

  const update = (name) => (e) => setAddress((a) => ({ ...a, [name]: e.target.value }));

  const validate = () => {
    const next = {};
    for (const f of fields) {
      if (f.required && !address[f.name].trim()) next[f.name] = f.required;
    }
    if (address.cep.trim() && !/^\d{5}-?\d{3}$/.test(address.cep.trim())) next.cep = 'CEP inválido.';
    if (payment === 'dinheiro' && changeFor && totals && Math.round(Number(changeFor.replace(',', '.')) * 100) < totals.total) {
      next.changeFor = 'O valor do troco deve ser maior que o total.';
    }
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerErrors([]);
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const order = await api('/orders', {
        method: 'POST',
        token: session.token,
        body: {
          items: cart.map(({ productId, quantity }) => ({ productId, quantity })),
          address,
          payment,
          coupon,
          changeFor: payment === 'dinheiro' && changeFor ? Math.round(Number(changeFor.replace(',', '.')) * 100) : null,
        },
      });
      clearCart();
      navigate(`/pedido/${order.id}`, { state: { order } });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login?redirect=/checkout');
        return;
      }
      setServerErrors(err.details?.length ? err.details : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="two-cols" onSubmit={submit} noValidate>
      <section>
        <h1>Finalizar pedido</h1>

        {serverErrors.length > 0 && (
          <div className="alert error" role="alert" data-testid="checkout-error">
            <ul>{serverErrors.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        )}

        <fieldset className="form">
          <legend>Endereço de entrega</legend>
          <div className="address-grid">
            {fields.map((f) => (
              <div className={`field field-${f.name}`} key={f.name}>
                <label htmlFor={`address-${f.name}`}>{f.label}</label>
                <input
                  id={`address-${f.name}`}
                  data-testid={`address-${f.name}`}
                  placeholder={f.placeholder}
                  value={address[f.name]}
                  onChange={update(f.name)}
                  aria-invalid={Boolean(errors[f.name])}
                />
                {errors[f.name] && <span className="field-error" data-testid={`error-${f.name}`}>{errors[f.name]}</span>}
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="form">
          <legend>Pagamento na entrega</legend>
          <div className="radios" role="radiogroup">
            {[['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map(([value, label]) => (
              <label key={value} className="radio">
                <input
                  type="radio"
                  name="payment"
                  value={value}
                  data-testid={`payment-${value}`}
                  checked={payment === value}
                  onChange={() => setPayment(value)}
                />
                {label}
              </label>
            ))}
          </div>
          {payment === 'dinheiro' && (
            <div className="field">
              <label htmlFor="change-for">Troco para quanto? (opcional)</label>
              <input
                id="change-for"
                data-testid="change-for"
                inputMode="decimal"
                placeholder="Ex.: 100"
                value={changeFor}
                onChange={(e) => setChangeFor(e.target.value)}
              />
              {errors.changeFor && <span className="field-error" data-testid="error-changeFor">{errors.changeFor}</span>}
            </div>
          )}
        </fieldset>
      </section>

      <aside className="panel">
        <h2>Resumo</h2>
        <ul className="mini-list" data-testid="checkout-items">
          {cart.map((i) => (
            <li key={i.productId}>{i.quantity}× {i.name}</li>
          ))}
        </ul>
        <Summary totals={totals} />
        <button type="submit" className="btn full" data-testid="place-order" disabled={submitting || !totals}>
          {submitting ? 'Enviando…' : 'Confirmar pedido'}
        </button>
      </aside>
    </form>
  );
}
