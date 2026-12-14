import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, BackHandler, FlatList, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { api, formatPrice, tid } from './src/api';

const MAX_QUANTITY = 10;
const MIN_ORDER = 2000;
const COLORS = {
  red: '#D2381F', green: '#1F5A43', ink: '#1D2622', muted: '#66716C',
  line: '#E2E7E4', soft: '#F3F6F4', white: '#FFFFFF', ok: '#1E7A4C', warn: '#8A5A00',
};

/* ---------- componentes básicos ---------- */

function Button({ id, title, onPress, disabled, variant = 'primary', style }) {
  return (
    <Pressable
      {...tid(id)}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        disabled && styles.buttonDisabled,
        pressed && !disabled && { opacity: 0.85 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, variant === 'ghost' && { color: COLORS.green }]}>{title}</Text>
    </Pressable>
  );
}

function Field({ id, label, error, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...tid(id)}
        style={[styles.input, error && styles.inputError]}
        placeholderTextColor="#9AA3A0"
        {...props}
      />
      {error ? <Text {...tid(`${id}-erro`)} style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function Alert({ id, type = 'warn', children }) {
  return (
    <View {...tid(id)} style={[styles.alert, type === 'error' && styles.alertError, type === 'success' && styles.alertSuccess]}>
      <Text style={[styles.alertText, type === 'error' && { color: '#A92A15' }, type === 'success' && { color: COLORS.ok }]}>
        {children}
      </Text>
    </View>
  );
}

function Stepper({ idPrefix, value, onChange, min = 1 }) {
  return (
    <View style={styles.stepper}>
      <Pressable {...tid(`${idPrefix}-diminuir`)} disabled={value <= min} onPress={() => onChange(value - 1)} style={styles.stepperButton}>
        <Text style={[styles.stepperText, value <= min && { color: '#B9C0BC' }]}>−</Text>
      </Pressable>
      <Text {...tid(`${idPrefix}-quantidade`)} style={styles.stepperValue}>{value}</Text>
      <Pressable {...tid(`${idPrefix}-aumentar`)} disabled={value >= MAX_QUANTITY} onPress={() => onChange(value + 1)} style={styles.stepperButton}>
        <Text style={[styles.stepperText, value >= MAX_QUANTITY && { color: '#B9C0BC' }]}>+</Text>
      </Pressable>
    </View>
  );
}

function Summary({ totals }) {
  if (!totals) return null;
  return (
    <View style={styles.summary}>
      <Row label="Subtotal" id="resumo-subtotal" value={formatPrice(totals.subtotal)} />
      {totals.discount > 0 && (
        <Row label={`Desconto (${totals.coupon})`} id="resumo-desconto" value={`−${formatPrice(totals.discount)}`} color={COLORS.ok} />
      )}
      <Row label="Entrega" id="resumo-entrega" value={totals.deliveryFee === 0 ? 'Grátis' : formatPrice(totals.deliveryFee)} />
      <View style={styles.divider} />
      <Row label="Total" id="resumo-total" value={formatPrice(totals.total)} bold />
    </View>
  );
}

function Row({ label, value, id, bold, color }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold && styles.bold]}>{label}</Text>
      <Text {...tid(id)} style={[styles.rowValue, bold && styles.bold, color && { color }]}>{value}</Text>
    </View>
  );
}

/* ---------- telas ---------- */

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const next = {};
    if (!email.trim()) next.email = 'Informe o e-mail.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Informe um e-mail válido.';
    if (!password) next.password = 'Informe a senha.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const session = await api('/auth/login', { method: 'POST', body: { email, password } });
      onLogin(session);
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.loginContainer} keyboardShouldPersistTaps="handled">
      <Text style={styles.logoBig}>🍲</Text>
      <Text {...tid('login-titulo')} style={styles.title}>Panela Cheia</Text>
      <Text style={styles.muted}>Entre para fazer seu pedido.</Text>
      <Text style={[styles.muted, { marginBottom: 20 }]}>Conta de teste: cliente@panelacheia.com / Senha@123</Text>

      {errors.form ? <Alert id="login-erro" type="error">{errors.form}</Alert> : null}

      <Field
        id="login-email"
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        error={errors.email}
      />
      <Field
        id="login-senha"
        label="Senha"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        error={errors.password}
      />
      <Button id="login-botao-entrar" title={loading ? 'Entrando…' : 'Entrar'} disabled={loading} onPress={submit} />
    </ScrollView>
  );
}

function MenuScreen({ onOpenProduct, onAdd }) {
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setStatus('loading');
    const qs = [];
    if (category) qs.push(`category=${category}`);
    if (query) qs.push(`q=${encodeURIComponent(query)}`);
    api(`/products?${qs.join('&')}`)
      .then((data) => { setProducts(data); setStatus('ready'); })
      .catch((err) => { setError(err.message); setStatus('error'); });
  }, [category, query]);

  const header = (
    <View>
      <View style={styles.searchRow}>
        <TextInput
          {...tid('cardapio-busca')}
          style={[styles.input, { flex: 1 }]}
          placeholder="Buscar prato"
          placeholderTextColor="#9AA3A0"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          onSubmitEditing={() => setQuery(search.trim())}
        />
        <Button id="cardapio-botao-buscar" title="Buscar" onPress={() => setQuery(search.trim())} style={{ marginLeft: 8, paddingHorizontal: 14 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} {...tid('cardapio-categorias')}>
        {[{ id: '', name: 'Todos' }, ...categories].map((c) => (
          <Pressable
            key={c.id || 'todos'}
            {...tid(`categoria-${c.id || 'todos'}`)}
            accessibilityState={{ selected: category === c.id }}
            onPress={() => setCategory(c.id)}
            style={[styles.chip, category === c.id && styles.chipActive]}
          >
            <Text style={[styles.chipText, category === c.id && { color: COLORS.white }]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {query ? (
        <View style={styles.rowStart}>
          <Text {...tid('cardapio-resultado-busca')} style={styles.muted}>Resultados para “{query}” </Text>
          <Pressable {...tid('cardapio-limpar-busca')} onPress={() => { setSearch(''); setQuery(''); }}>
            <Text style={styles.link}>Limpar</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      {...tid('cardapio-lista')}
      data={status === 'ready' ? products : []}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={styles.screen}
      ListHeaderComponent={header}
      ListEmptyComponent={
        status === 'loading' ? <ActivityIndicator {...tid('carregando')} style={{ marginTop: 32 }} color={COLORS.green} />
          : status === 'error' ? <Alert id="cardapio-erro" type="error">{error}</Alert>
            : (
              <View {...tid('cardapio-vazio')} style={styles.empty}>
                <Text style={styles.emptyTitle}>Nenhum prato encontrado.</Text>
                <Text style={styles.muted}>Tente outro nome ou outra categoria.</Text>
              </View>
            )
      }
      renderItem={({ item: p }) => (
        <Pressable {...tid(`prato-${p.id}`)} onPress={() => onOpenProduct(p.id)} style={[styles.card, !p.available && { opacity: 0.55 }]}>
          <Text style={styles.cardEmoji}>{p.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text {...tid(`prato-${p.id}-nome`)} style={styles.cardTitle}>{p.name}</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>{p.description}</Text>
            <View style={styles.cardFooter}>
              <Text {...tid(`prato-${p.id}-preco`)} style={styles.bold}>{formatPrice(p.price)}</Text>
              {p.available ? (
                <Pressable {...tid(`prato-${p.id}-adicionar`)} onPress={() => onAdd(p, 1)} style={styles.smallButton}>
                  <Text style={styles.smallButtonText}>Adicionar</Text>
                </Pressable>
              ) : (
                <Text {...tid(`prato-${p.id}-indisponivel`)} style={styles.tag}>Indisponível</Text>
              )}
            </View>
          </View>
        </Pressable>
      )}
    />
  );
}

function ProductScreen({ productId, onAdd, onBack }) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    api(`/products/${productId}`).then(setProduct).catch((err) => setError(err.message));
  }, [productId]);

  if (error) return <View style={styles.screen}><Alert id="prato-erro" type="error">{error}</Alert></View>;
  if (!product) return <ActivityIndicator {...tid('carregando')} style={{ marginTop: 32 }} color={COLORS.green} />;

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.detailEmoji}>{product.emoji}</Text>
      <Text {...tid('detalhe-nome')} style={styles.title}>{product.name}</Text>
      <Text {...tid('detalhe-descricao')} style={[styles.muted, { marginBottom: 12 }]}>{product.description}</Text>
      <Text {...tid('detalhe-preco')} style={styles.price}>{formatPrice(product.price)}</Text>

      {product.available ? (
        <>
          <Stepper idPrefix="detalhe" value={quantity} onChange={setQuantity} />
          <Button
            id="detalhe-botao-adicionar"
            title={`Adicionar ${formatPrice(product.price * quantity)}`}
            onPress={() => { onAdd(product, quantity); onBack(); }}
            style={{ marginTop: 16 }}
          />
        </>
      ) : (
        <Alert id="detalhe-indisponivel">Este prato está indisponível no momento.</Alert>
      )}
    </ScrollView>
  );
}

function CartScreen({ cart, coupon, setCoupon, setQuantity, removeItem, totals, onCheckout, onBrowse }) {
  const [couponInput, setCouponInput] = useState('');
  const [message, setMessage] = useState(null);

  if (cart.length === 0) {
    return (
      <View {...tid('carrinho-vazio')} style={[styles.screen, styles.empty]}>
        <Text style={styles.emptyTitle}>Seu carrinho está vazio.</Text>
        <Button id="carrinho-ver-cardapio" title="Ver cardápio" onPress={onBrowse} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const applyCoupon = async () => {
    if (!couponInput.trim()) { setMessage({ type: 'error', text: 'Digite um cupom.' }); return; }
    try {
      const data = await api('/coupons/validate', { method: 'POST', body: { code: couponInput } });
      setCoupon(data.code);
      setCouponInput('');
      setMessage({ type: 'success', text: `Cupom ${data.code} aplicado: ${data.description}.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const belowMinimum = totals && totals.subtotal < MIN_ORDER;

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" {...tid('carrinho-tela')}>
      <Text style={styles.title}>Carrinho</Text>
      {cart.map((item) => (
        <View key={item.productId} {...tid(`carrinho-item-${item.productId}`)} style={styles.cartItem}>
          <Text style={styles.cardEmoji}>{item.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text {...tid(`carrinho-item-${item.productId}-nome`)} style={styles.bold}>{item.name}</Text>
            <Text {...tid(`carrinho-item-${item.productId}-total`)} style={styles.muted}>{formatPrice(item.price * item.quantity)}</Text>
            <Pressable {...tid(`carrinho-item-${item.productId}-remover`)} onPress={() => removeItem(item.productId)}>
              <Text style={[styles.link, { color: COLORS.red }]}>Remover</Text>
            </Pressable>
          </View>
          <Stepper
            idPrefix={`carrinho-item-${item.productId}`}
            value={item.quantity}
            min={0}
            onChange={(q) => setQuantity(item.productId, q)}
          />
        </View>
      ))}

      <View style={{ marginTop: 20 }}>
        {coupon ? (
          <View style={[styles.rowStart, styles.applied]}>
            <Text {...tid('carrinho-cupom-aplicado')}>Cupom {coupon} </Text>
            <Pressable {...tid('carrinho-remover-cupom')} onPress={() => { setCoupon(null); setMessage(null); }}>
              <Text style={styles.link}>Remover</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.searchRow}>
            <TextInput
              {...tid('carrinho-cupom')}
              style={[styles.input, { flex: 1 }]}
              placeholder="Cupom de desconto"
              placeholderTextColor="#9AA3A0"
              autoCapitalize="characters"
              value={couponInput}
              onChangeText={setCouponInput}
            />
            <Button id="carrinho-aplicar-cupom" title="Aplicar" variant="secondary" onPress={applyCoupon} style={{ marginLeft: 8, paddingHorizontal: 14 }} />
          </View>
        )}
        {message ? <Alert id="carrinho-mensagem-cupom" type={message.type}>{message.text}</Alert> : null}
      </View>

      <Summary totals={totals} />

      {belowMinimum ? (
        <Alert id="carrinho-pedido-minimo">
          Faltam {formatPrice(MIN_ORDER - totals.subtotal)} para o pedido mínimo de {formatPrice(MIN_ORDER)}.
        </Alert>
      ) : null}

      <Button id="carrinho-finalizar" title="Finalizar pedido" disabled={!totals || belowMinimum} onPress={onCheckout} style={{ marginTop: 16 }} />
    </ScrollView>
  );
}

const ADDRESS_FIELDS = [
  { name: 'cep', label: 'CEP', required: 'Informe o CEP.', keyboardType: 'number-pad', placeholder: '00000-000' },
  { name: 'street', label: 'Rua', required: 'Informe a rua.' },
  { name: 'number', label: 'Número', required: 'Informe o número.', keyboardType: 'number-pad' },
  { name: 'complement', label: 'Complemento (opcional)' },
  { name: 'neighborhood', label: 'Bairro', required: 'Informe o bairro.' },
  { name: 'city', label: 'Cidade', required: 'Informe a cidade.' },
];
const FIELD_IDS = { cep: 'cep', street: 'rua', number: 'numero', complement: 'complemento', neighborhood: 'bairro', city: 'cidade' };

function CheckoutScreen({ cart, coupon, totals, session, onDone, onSessionExpired }) {
  const [address, setAddress] = useState({ cep: '', street: '', number: '', complement: '', neighborhood: '', city: '' });
  const [payment, setPayment] = useState('pix');
  const [errors, setErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setServerErrors([]);
    const next = {};
    for (const f of ADDRESS_FIELDS) if (f.required && !address[f.name].trim()) next[f.name] = f.required;
    if (address.cep.trim() && !/^\d{5}-?\d{3}$/.test(address.cep.trim())) next.cep = 'CEP inválido.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const order = await api('/orders', {
        method: 'POST',
        token: session.token,
        body: { items: cart.map(({ productId, quantity }) => ({ productId, quantity })), address, payment, coupon },
      });
      onDone(order);
    } catch (err) {
      if (err.status === 401) { onSessionExpired(); return; }
      setServerErrors(err.details?.length ? err.details : [err.message]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" {...tid('checkout-tela')}>
        <Text style={styles.title}>Finalizar pedido</Text>
        {serverErrors.length ? <Alert id="checkout-erro" type="error">{serverErrors.join('\n')}</Alert> : null}

        <Text style={styles.sectionTitle}>Endereço de entrega</Text>
        {ADDRESS_FIELDS.map((f) => (
          <Field
            key={f.name}
            id={`checkout-${FIELD_IDS[f.name]}`}
            label={f.label}
            placeholder={f.placeholder}
            keyboardType={f.keyboardType}
            value={address[f.name]}
            onChangeText={(v) => setAddress((a) => ({ ...a, [f.name]: v }))}
            error={errors[f.name]}
          />
        ))}

        <Text style={styles.sectionTitle}>Pagamento na entrega</Text>
        <View style={styles.paymentRow} accessibilityRole="radiogroup">
          {[['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map(([value, label]) => (
            <Pressable
              key={value}
              {...tid(`checkout-pagamento-${value}`)}
              accessibilityRole="radio"
              accessibilityState={{ checked: payment === value }}
              onPress={() => setPayment(value)}
              style={[styles.chip, payment === value && styles.chipActive]}
            >
              <Text style={[styles.chipText, payment === value && { color: COLORS.white }]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <Summary totals={totals} />
        <Button id="checkout-confirmar" title={loading ? 'Enviando…' : 'Confirmar pedido'} disabled={loading || !totals} onPress={submit} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ConfirmedScreen({ order, onNewOrder }) {
  const labels = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro' };
  return (
    <ScrollView contentContainerStyle={[styles.screen, { alignItems: 'stretch' }]} {...tid('pedido-confirmado')}>
      <Text style={[styles.detailEmoji, { textAlign: 'center' }]}>🛵</Text>
      <Text style={[styles.title, { textAlign: 'center' }]}>Pedido confirmado!</Text>
      <Text {...tid('pedido-numero')} style={[styles.bold, { textAlign: 'center', fontSize: 18 }]}>#{order.id}</Text>
      <Text {...tid('pedido-previsao')} style={[styles.muted, { textAlign: 'center', marginBottom: 16 }]}>
        Previsão de entrega em {order.estimatedMinutes} minutos
      </Text>
      <View style={styles.summary}>
        <Row label="Pagamento" id="pedido-pagamento" value={labels[order.payment]} />
        <Row label="Entrega em" id="pedido-endereco" value={`${order.address.street}, ${order.address.number}`} />
        <View style={styles.divider} />
        <Row label="Total" id="pedido-total" value={formatPrice(order.total)} bold />
      </View>
      <Button id="pedido-novo" title="Fazer outro pedido" onPress={onNewOrder} style={{ marginTop: 20 }} />
    </ScrollView>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [session, setSession] = useState(null);
  const [stack, setStack] = useState([{ name: 'menu' }]);
  const [cart, setCart] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [totals, setTotals] = useState(null);
  const [toast, setToast] = useState(null);

  const screen = stack[stack.length - 1];
  const push = (s) => setStack((st) => [...st, s]);
  const back = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  const reset = (s) => setStack([s]);

  // Botão "voltar" do Android
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) { back(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    api('/cart/quote', { method: 'POST', body: { items: cart.map(({ productId, quantity }) => ({ productId, quantity })), coupon } })
      .then(setTotals)
      .catch(() => setTotals(null));
  }, [cart, coupon]);

  const itemCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const addItem = (product, quantity) => {
    setCart((current) => {
      const existing = current.find((i) => i.productId === product.id);
      if (existing) {
        return current.map((i) => (i.productId === product.id ? { ...i, quantity: Math.min(i.quantity + quantity, MAX_QUANTITY) } : i));
      }
      return [...current, { productId: product.id, name: product.name, price: product.price, emoji: product.emoji, quantity }];
    });
    setToast(`${product.name} adicionado ao carrinho`);
  };
  const setQuantity = (productId, quantity) =>
    setCart((current) => (quantity <= 0 ? current.filter((i) => i.productId !== productId) : current.map((i) => (i.productId === productId ? { ...i, quantity } : i))));
  const removeItem = (productId) => setCart((current) => current.filter((i) => i.productId !== productId));

  const logout = () => { setSession(null); setCart([]); setCoupon(null); reset({ name: 'menu' }); };

  if (!session) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.app}>
          <StatusBar style="dark" />
          <LoginScreen onLogin={setSession} />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const titles = { menu: 'Cardápio', product: 'Detalhes', cart: 'Carrinho', checkout: 'Checkout', confirmed: 'Pedido' };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        <View style={styles.topbar}>
          {stack.length > 1 && screen.name !== 'confirmed' ? (
            <Pressable {...tid('topo-voltar')} onPress={back} hitSlop={10}>
              <Text style={styles.topbarAction}>← Voltar</Text>
            </Pressable>
          ) : (
            <Pressable {...tid('topo-sair')} onPress={logout} hitSlop={10}>
              <Text style={styles.topbarAction}>Sair</Text>
            </Pressable>
          )}
          <Text {...tid('topo-titulo')} style={styles.topbarTitle}>{titles[screen.name]}</Text>
          <Pressable {...tid('topo-carrinho')} onPress={() => screen.name !== 'cart' && push({ name: 'cart' })} hitSlop={10} style={styles.rowStart}>
            <Text style={styles.topbarAction}>🛒 </Text>
            <Text {...tid('topo-carrinho-quantidade')} style={styles.badge}>{itemCount}</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          {screen.name === 'menu' && (
            <MenuScreen onOpenProduct={(id) => push({ name: 'product', id })} onAdd={addItem} />
          )}
          {screen.name === 'product' && <ProductScreen productId={screen.id} onAdd={addItem} onBack={back} />}
          {screen.name === 'cart' && (
            <CartScreen
              cart={cart}
              coupon={coupon}
              setCoupon={setCoupon}
              setQuantity={setQuantity}
              removeItem={removeItem}
              totals={totals}
              onCheckout={() => push({ name: 'checkout' })}
              onBrowse={() => reset({ name: 'menu' })}
            />
          )}
          {screen.name === 'checkout' && (
            <CheckoutScreen
              cart={cart}
              coupon={coupon}
              totals={totals}
              session={session}
              onSessionExpired={logout}
              onDone={(order) => { setCart([]); setCoupon(null); reset({ name: 'confirmed', order }); }}
            />
          )}
          {screen.name === 'confirmed' && <ConfirmedScreen order={screen.order} onNewOrder={() => reset({ name: 'menu' })} />}
        </View>

        {toast ? (
          <View {...tid('aviso')} style={styles.toast} pointerEvents="none">
            <Text style={{ color: COLORS.white }}>{toast}</Text>
          </View>
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: COLORS.white },
  screen: { padding: 20, paddingBottom: 48 },
  loginContainer: { padding: 24, paddingTop: 48 },
  logoBig: { fontSize: 56, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.ink, marginBottom: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.ink, marginTop: 12, marginBottom: 10 },
  muted: { color: COLORS.muted },
  bold: { fontWeight: '800', color: COLORS.ink },
  link: { color: COLORS.green, textDecorationLine: 'underline' },
  price: { fontSize: 24, fontWeight: '800', color: COLORS.ink, marginBottom: 16 },

  topbar: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  topbarTitle: { fontSize: 17, fontWeight: '800', color: COLORS.red },
  topbarAction: { color: COLORS.ink, fontSize: 15 },
  badge: { backgroundColor: COLORS.red, color: COLORS.white, borderRadius: 12, minWidth: 24, paddingHorizontal: 7, paddingVertical: 2, textAlign: 'center', fontWeight: '700', overflow: 'hidden' },

  button: { backgroundColor: COLORS.red, paddingVertical: 13, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center' },
  buttonSecondary: { backgroundColor: COLORS.green },
  buttonGhost: { backgroundColor: 'transparent' },
  buttonDisabled: { backgroundColor: '#C9CFCC' },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  smallButton: { backgroundColor: COLORS.red, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8 },
  smallButtonText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },

  field: { marginBottom: 14 },
  label: { fontWeight: '600', color: COLORS.ink, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#C9D1CD', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: COLORS.ink, backgroundColor: COLORS.white },
  inputError: { borderColor: COLORS.red },
  fieldError: { color: COLORS.red, fontSize: 13, marginTop: 4 },

  alert: { backgroundColor: '#FFF4DD', padding: 12, borderRadius: 10, marginVertical: 10 },
  alertError: { backgroundColor: '#FDEAE6' },
  alertSuccess: { backgroundColor: '#E5F4EC' },
  alertText: { color: COLORS.warn },

  searchRow: { flexDirection: 'row', alignItems: 'center' },
  chips: { marginVertical: 14 },
  chip: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14, marginRight: 8 },
  chipActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  chipText: { color: COLORS.ink },
  rowStart: { flexDirection: 'row', alignItems: 'center' },

  card: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, padding: 14, marginBottom: 12 },
  cardEmoji: { fontSize: 32, marginRight: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  cardDesc: { color: COLORS.muted, fontSize: 13, marginTop: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  tag: { color: COLORS.muted, fontSize: 12, borderWidth: 1, borderColor: COLORS.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },

  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontSize: 18, color: COLORS.ink, marginBottom: 6 },
  detailEmoji: { fontSize: 72, marginBottom: 8 },

  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.line, borderRadius: 10, alignSelf: 'flex-start' },
  stepperButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepperText: { fontSize: 20, color: COLORS.ink },
  stepperValue: { minWidth: 28, textAlign: 'center', fontWeight: '700', fontSize: 16, color: COLORS.ink },

  cartItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  applied: { backgroundColor: COLORS.soft, padding: 12, borderRadius: 10 },

  summary: { marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: COLORS.ink },
  rowValue: { color: COLORS.ink },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: 6 },

  paymentRow: { flexDirection: 'row', marginBottom: 8 },

  toast: { position: 'absolute', bottom: 32, alignSelf: 'center', backgroundColor: COLORS.ink, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10 },
});
