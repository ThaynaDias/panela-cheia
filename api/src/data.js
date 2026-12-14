// Dados fixos do cardápio. Preços em centavos para evitar erros de arredondamento.

export const categories = [
  { id: 'pratos-feitos', name: 'Pratos feitos' },
  { id: 'lanches', name: 'Lanches' },
  { id: 'massas', name: 'Massas' },
  { id: 'saladas', name: 'Saladas' },
  { id: 'bebidas', name: 'Bebidas' },
  { id: 'sobremesas', name: 'Sobremesas' },
];

export const products = [
  { id: 1, name: 'Baião de dois', category: 'pratos-feitos', price: 3290, emoji: '🍛', available: true,
    description: 'Arroz, feijão verde, queijo coalho, nata e carne de sol desfiada.' },
  { id: 2, name: 'Frango grelhado', category: 'pratos-feitos', price: 2790, emoji: '🍗', available: true,
    description: 'Filé de frango grelhado com arroz, feijão, farofa e salada.' },
  { id: 3, name: 'Peixe ao molho de coco', category: 'pratos-feitos', price: 3890, emoji: '🐟', available: true,
    description: 'Filé de peixe ao molho de coco com arroz branco e pirão.' },
  { id: 4, name: 'Escondidinho de charque', category: 'pratos-feitos', price: 3490, emoji: '🥘', available: false,
    description: 'Purê de macaxeira gratinado com charque acebolada.' },
  { id: 5, name: 'X-tudo', category: 'lanches', price: 2490, emoji: '🍔', available: true,
    description: 'Hambúrguer, ovo, bacon, presunto, queijo, alface e tomate.' },
  { id: 6, name: 'Tapioca de carne de sol', category: 'lanches', price: 1890, emoji: '🌮', available: true,
    description: 'Tapioca recheada com carne de sol e queijo coalho.' },
  { id: 7, name: 'Cuscuz recheado', category: 'lanches', price: 1690, emoji: '🌽', available: true,
    description: 'Cuscuz nordestino com ovo, queijo e calabresa.' },
  { id: 8, name: 'Lasanha à bolonhesa', category: 'massas', price: 3590, emoji: '🍝', available: true,
    description: 'Camadas de massa, molho bolonhesa, presunto e queijo gratinado.' },
  { id: 9, name: 'Espaguete ao alho e óleo', category: 'massas', price: 2390, emoji: '🍜', available: true,
    description: 'Espaguete com alho dourado, azeite e salsinha.' },
  { id: 10, name: 'Salada Caesar', category: 'saladas', price: 2590, emoji: '🥗', available: true,
    description: 'Alface americana, frango grelhado, croutons e molho caesar.' },
  { id: 11, name: 'Salada tropical', category: 'saladas', price: 2190, emoji: '🥭', available: true,
    description: 'Folhas verdes, manga, abacaxi, castanha e molho de maracujá.' },
  { id: 12, name: 'Suco de cajá', category: 'bebidas', price: 890, emoji: '🧃', available: true,
    description: 'Suco natural de cajá, 500 ml.' },
  { id: 13, name: 'Refrigerante lata', category: 'bebidas', price: 650, emoji: '🥤', available: true,
    description: 'Lata de 350 ml.' },
  { id: 14, name: 'Água mineral', category: 'bebidas', price: 400, emoji: '💧', available: true,
    description: 'Garrafa de 500 ml, sem gás.' },
  { id: 15, name: 'Cartola', category: 'sobremesas', price: 1490, emoji: '🍌', available: true,
    description: 'Banana frita, queijo manteiga, açúcar e canela.' },
  { id: 16, name: 'Pudim de leite', category: 'sobremesas', price: 1190, emoji: '🍮', available: true,
    description: 'Fatia de pudim de leite condensado.' },
];

// Usuários de teste. A senha é a mesma para todos.
export const users = [
  { id: 1, name: 'Cliente Teste', email: 'cliente@panelacheia.com', password: 'Senha@123', blocked: false },
  { id: 2, name: 'Cliente Bloqueado', email: 'bloqueado@panelacheia.com', password: 'Senha@123', blocked: true },
];

export const coupons = {
  PANELA10: { code: 'PANELA10', type: 'percent', value: 10, description: '10% de desconto nos itens' },
  FRETEGRATIS: { code: 'FRETEGRATIS', type: 'delivery', value: 0, description: 'Entrega grátis' },
};

// Regras de negócio
export const rules = {
  minOrder: 2000,            // pedido mínimo: R$ 20,00 (soma dos itens)
  deliveryFee: 790,          // taxa de entrega: R$ 7,90
  freeDeliveryFrom: 8000,    // entrega grátis a partir de R$ 80,00 (soma dos itens)
  maxQuantityPerItem: 10,    // no máximo 10 unidades do mesmo prato
  paymentMethods: ['pix', 'cartao', 'dinheiro'],
  estimatedMinutes: 40,
};
