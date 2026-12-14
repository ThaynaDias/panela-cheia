// No emulador Android, 10.0.2.2 aponta para o "localhost" do seu computador.
// Em um celular físico, use o IP do computador na rede, ex.: EXPO_PUBLIC_API_URL=http://192.168.0.10:3333
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3333';

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique se a API está rodando.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.message ?? 'Erro inesperado.', data.details);
  return data;
}

export const formatPrice = (cents) =>
  `R$ ${(cents / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

// Identificadores para o Appium: testID (resource-id) e accessibilityLabel (accessibility id).
export const tid = (id) => ({ testID: id, accessibilityLabel: id });
