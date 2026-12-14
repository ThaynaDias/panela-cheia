import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { categories, products, users, rules } from './data.js';
import { calculateTotals, findCoupon } from './pricing.js';

const app = express();
app.use(cors());
app.use(express.json());

// Pedidos e sessões ficam em memória: reiniciar a API (ou chamar /test/reset) limpa tudo.
let orders = [];
let nextOrderId = 1001;
const sessions = new Map(); // token -> userId

const error = (res, status, message, details) =>
  res.status(status).json(details ? { message, details } : { message });

function auth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = token ? sessions.get(token) : null;
  if (!userId) return error(res, 401, 'Faça login para continuar.');
  req.user = users.find((u) => u.id === userId);
  next();
}

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/rules', (_req, res) => res.json(rules));

app.get('/categories', (_req, res) => res.json(categories));

app.get('/products', (req, res) => {
  const { category, q } = req.query;
  let result = products;
  if (category) result = result.filter((p) => p.category === category);
  if (q) {
    const term = String(q).trim().toLowerCase();
    result = result.filter(
      (p) => p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term),
    );
  }
  res.json(result);
});

app.get('/products/:id', (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) return error(res, 404, 'Prato não encontrado.');
  res.json(product);
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) return error(res, 400, 'Informe e-mail e senha.');
  const user = users.find((u) => u.email === String(email).trim().toLowerCase());
  if (!user || user.password !== password) return error(res, 401, 'E-mail ou senha inválidos.');
  if (user.blocked) return error(res, 403, 'Usuário bloqueado. Fale com o suporte.');
  const token = crypto.randomUUID();
  sessions.set(token, user.id);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/coupons/validate', (req, res) => {
  const coupon = findCoupon(req.body?.code);
  if (!coupon) return error(res, 404, 'Cupom inválido.');
  res.json(coupon);
});

app.post('/cart/quote', (req, res) => {
  const { items = [], coupon } = req.body ?? {};
  const subtotal = items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return product ? sum + product.price * item.quantity : sum;
  }, 0);
  res.json(calculateTotals(subtotal, coupon));
});

function validateOrder(body) {
  const problems = [];
  const { items, address, payment, changeFor, coupon } = body ?? {};

  if (!Array.isArray(items) || items.length === 0) problems.push('O carrinho está vazio.');
  const lines = [];
  for (const item of items ?? []) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) { problems.push(`Prato ${item.productId} não existe.`); continue; }
    if (!product.available) problems.push(`${product.name} está indisponível.`);
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > rules.maxQuantityPerItem)
      problems.push(`Quantidade de ${product.name} deve ser entre 1 e ${rules.maxQuantityPerItem}.`);
    lines.push({ productId: product.id, name: product.name, price: product.price, quantity: qty });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * (l.quantity || 0), 0);
  if (lines.length && subtotal < rules.minOrder) problems.push('O pedido mínimo é de R$ 20,00.');

  const required = {
    cep: 'Informe o CEP.', street: 'Informe a rua.', number: 'Informe o número.',
    neighborhood: 'Informe o bairro.', city: 'Informe a cidade.',
  };
  for (const [field, message] of Object.entries(required)) {
    if (!address?.[field] || !String(address[field]).trim()) problems.push(message);
  }
  if (address?.cep && !/^\d{5}-?\d{3}$/.test(String(address.cep).trim())) problems.push('CEP inválido.');

  if (!rules.paymentMethods.includes(payment)) problems.push('Forma de pagamento inválida.');
  if (coupon && !findCoupon(coupon)) problems.push('Cupom inválido.');

  const totals = calculateTotals(subtotal, coupon);
  if (payment === 'dinheiro' && changeFor !== undefined && changeFor !== null && changeFor !== '') {
    if (Number(changeFor) < totals.total) problems.push('O valor do troco deve ser maior que o total.');
  }

  return { problems, lines, totals };
}

app.post('/orders', auth, (req, res) => {
  const { problems, lines, totals } = validateOrder(req.body);
  if (problems.length) return error(res, 422, 'Não foi possível criar o pedido.', problems);

  const order = {
    id: nextOrderId++,
    userId: req.user.id,
    status: 'confirmado',
    items: lines,
    address: req.body.address,
    payment: req.body.payment,
    changeFor: req.body.changeFor ?? null,
    ...totals,
    estimatedMinutes: rules.estimatedMinutes,
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  res.status(201).json(order);
});

app.get('/orders', auth, (req, res) => {
  res.json(orders.filter((o) => o.userId === req.user.id));
});

app.get('/orders/:id', auth, (req, res) => {
  const order = orders.find((o) => o.id === Number(req.params.id) && o.userId === req.user.id);
  if (!order) return error(res, 404, 'Pedido não encontrado.');
  res.json(order);
});

// Apenas para testes: volta a API ao estado inicial.
app.post('/test/reset', (_req, res) => {
  orders = [];
  nextOrderId = 1001;
  sessions.clear();
  res.json({ status: 'reset' });
});

const port = Number(process.env.PORT ?? 3333);
app.listen(port, '0.0.0.0', () => {
  console.log(`API Panela Cheia rodando em http://localhost:${port}`);
});
