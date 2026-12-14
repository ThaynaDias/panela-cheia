# Panela Cheia 🍲

Delivery de comida fictício, criado para estudar e demonstrar **testes automatizados**:
Web com **Playwright** e Mobile com **Robot Framework + Appium**.

O projeto tem três partes, que usam a mesma API:

```
panela-cheia/
├── api/      API REST em Node.js + Express (dados em memória)
├── web/      Site em React (Vite)
└── mobile/   App em React Native (Expo)
```

Os testes ficam em repositórios separados:

| Repositório | Testes |
|---|---|
| [panela-cheia-e2e-web](https://github.com/ThaynaDias/panela-cheia-e2e-web) | Web com Playwright |
| [panela-cheia-e2e-mobile](https://github.com/ThaynaDias/panela-cheia-e2e-mobile) | Mobile com Robot Framework + Appium |
| [panela-cheia-performance](https://github.com/ThaynaDias/panela-cheia-performance) | Performance da API com K6 |

---

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) 20 ou mais recente.

### 1. API (porta 3333)

```bash
cd api
npm install
npm start
```

Teste no navegador: http://localhost:3333/products

### 2. Site (porta 5173)

Com a API rodando, em outro terminal:

```bash
cd web
npm install
npm run dev
```

Abra http://localhost:5173

### 3. App mobile (Android)

Pré-requisitos: Android Studio com um emulador criado e o JDK 17.
Com a API rodando, em outro terminal:

```bash
cd mobile
npm install
npx expo run:android --variant release
```

O comando gera o app, instala no emulador e abre. O APK fica em
`mobile/android/app/build/outputs/apk/release/app-release.apk`, e é esse arquivo que o Appium vai usar.

- No emulador, o app acessa a API em `http://10.0.2.2:3333` (é o "localhost" do computador visto de dentro do emulador).
- Em um celular físico, use o IP do computador na rede antes de gerar o app:
  `EXPO_PUBLIC_API_URL=http://192.168.0.10:3333 npx expo run:android --variant release`

Pacote Android (para o Appium): `com.panelacheia.app`

---

## Dados de teste

| Usuário | Senha | Resultado esperado |
|---|---|---|
| cliente@panelacheia.com | Senha@123 | Login com sucesso |
| bloqueado@panelacheia.com | Senha@123 | "Usuário bloqueado. Fale com o suporte." |
| qualquer outro | qualquer | "E-mail ou senha inválidos." |

| Cupom | Efeito |
|---|---|
| PANELA10 | 10% de desconto nos itens |
| FRETEGRATIS | Entrega grátis |
| qualquer outro | "Cupom inválido." |

## Regras de negócio

- Pedido mínimo: **R$ 20,00** (soma dos itens). Abaixo disso, o botão "Finalizar pedido" fica desabilitado.
- Taxa de entrega: **R$ 7,90**. Grátis a partir de **R$ 80,00** em itens ou com o cupom FRETEGRATIS.
- O desconto de 10% vale só para os itens, não para a entrega.
- Máximo de **10 unidades** do mesmo prato.
- O prato **Escondidinho de charque** está sempre indisponível (não pode ser adicionado).
- O checkout exige login. Sem login, o usuário vai para a tela de login e volta ao checkout depois de entrar.
- Endereço: CEP (formato 00000-000), rua, número, bairro e cidade são obrigatórios. Complemento é opcional.
- Pagamento: Pix, Cartão ou Dinheiro. Em dinheiro (só no site), o troco precisa ser maior que o total.

## Para os testes

- **Site:** todos os elementos importantes têm `data-testid` (ex.: `add-to-cart-1`, `cart-count`, `summary-total`).
  No Playwright: `page.getByTestId('cart-count')`.
- **App:** os elementos têm `testID` e `accessibilityLabel` iguais (ex.: `login-email`, `prato-1-adicionar`, `resumo-total`).
  No Robot + Appium: `accessibility_id=login-email`.
- **Resetar a API:** `POST http://localhost:3333/test/reset` apaga pedidos e sessões. Útil antes de cada execução.

### Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | /health | Status da API |
| GET | /categories | Categorias |
| GET | /products?category=&q= | Pratos, com filtro e busca |
| GET | /products/:id | Detalhe do prato |
| POST | /auth/login | Login (`email`, `password`) |
| POST | /coupons/validate | Valida cupom (`code`) |
| POST | /cart/quote | Calcula subtotal, desconto, entrega e total |
| POST | /orders | Cria pedido (exige `Authorization: Bearer <token>`) |
| GET | /orders/:id | Consulta pedido (exige token) |
| POST | /test/reset | Volta a API ao estado inicial |
