const ACCOUNTS_KEY = 'contax_accounts_v1';
const SESSION_KEY = 'contax_session_v1';

const readAccounts = () => {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]'); }
  catch { return []; }
};

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

async function hashPassword(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Este navegador no permite proteger la contraseña. Usá una conexión segura (HTTPS).');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 210000, hash: 'SHA-256' }, key, 256);
  return toBase64(bits);
}

export function hasLocalAccount() {
  return readAccounts().length > 0;
}

export function getLocalSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    const account = readAccounts().find(item => item.id === session?.accountId);
    return account ? { id: account.id, email: account.email, name: account.name } : null;
  } catch { return null; }
}

export async function registerLocalAccount({ name, email, password, businessName, businessType, logo }) {
  if (hasLocalAccount()) throw new Error('Ya existe una cuenta local en este navegador. Iniciá sesión.');
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
  const account = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString()
  };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([account]));
  localStorage.setItem(SESSION_KEY, JSON.stringify({ accountId: account.id }));
  return { id: account.id, email: account.email, name: account.name, businessName: businessName.trim(), businessType, logo };
}

export async function loginLocalAccount(email, password) {
  const account = readAccounts().find(item => item.email === email.trim().toLowerCase());
  if (!account) throw new Error('No encontramos una cuenta con ese correo.');
  const candidate = await hashPassword(password, account.salt);
  if (candidate !== account.passwordHash) throw new Error('La contraseña es incorrecta.');
  localStorage.setItem(SESSION_KEY, JSON.stringify({ accountId: account.id }));
  return { id: account.id, email: account.email, name: account.name };
}

export function logoutLocalSession() {
  localStorage.removeItem(SESSION_KEY);
}
