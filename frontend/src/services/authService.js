import { DEMO_ACCOUNT } from '../data/demoData.js';
import {
  STORAGE_KEYS,
  generateLocalId,
  readJson,
  removeKey,
  writeJson
} from './storageService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bufferToHex = (buffer) =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

const generateSalt = () => {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return bufferToHex(bytes);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
};

// One-way digest so plaintext passwords are never stored in localStorage.
// Note: This is a frontend-only demo check and NOT secure server authentication.
const deriveDemoVerifier = async (password, salt) => {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle && typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return bufferToHex(digest);
  }
  // Fallback non-reversible hash when Web Crypto subtle is unavailable.
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
};

const getStoredUsers = () => {
  const users = readJson(STORAGE_KEYS.users, []);
  return Array.isArray(users) ? users : [];
};

const startSession = (user) => {
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'Demo User'
  };
  const session = {
    user: safeUser,
    isDemo: true,
    startedAt: new Date().toISOString()
  };
  writeJson(STORAGE_KEYS.session, session);
  return session;
};

export const getDemoSession = () => {
  const session = readJson(STORAGE_KEYS.session, null);
  if (!session || !session.user || !session.user.email) {
    return null;
  }
  return session;
};

export const registerDemoUser = async ({ name, email, password }) => {
  const trimmedName = (name || '').trim();
  const normalizedEmail = (email || '').trim().toLowerCase();

  if (trimmedName.length < 2) {
    throw new Error('Name must be at least 2 characters long.');
  }
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    throw new Error('Password must be 8+ characters and include uppercase, lowercase, and a number.');
  }

  const users = getStoredUsers();
  if (
    normalizedEmail === DEMO_ACCOUNT.email ||
    users.some((u) => u.email === normalizedEmail)
  ) {
    throw new Error('An account with this email already exists in this browser.');
  }

  const salt = generateSalt();
  const verifier = await deriveDemoVerifier(password, salt);

  const newUser = {
    id: generateLocalId('usr'),
    name: trimmedName,
    email: normalizedEmail,
    role: 'Demo User',
    createdAt: new Date().toISOString(),
    salt,
    verifier
  };

  writeJson(STORAGE_KEYS.users, [...users, newUser]);
  return startSession(newUser);
};

export const loginDemoUser = async ({ email, password }) => {
  const normalizedEmail = (email || '').trim().toLowerCase();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password || typeof password !== 'string') {
    throw new Error('Please enter your password.');
  }

  // Built-in documented demo account accepts any non-empty password in Demo Mode.
  if (normalizedEmail === DEMO_ACCOUNT.email) {
    return startSession(DEMO_ACCOUNT);
  }

  const users = getStoredUsers();
  const existing = users.find((u) => u.email === normalizedEmail);
  if (!existing) {
    throw new Error(
      `No demo account found for "${normalizedEmail}" in this browser. Register first or use ${DEMO_ACCOUNT.email}.`
    );
  }

  const candidateVerifier = await deriveDemoVerifier(password, existing.salt);
  if (candidateVerifier !== existing.verifier) {
    throw new Error('Incorrect password for this browser demo account.');
  }

  return startSession(existing);
};

export const loginWithDemoAccount = () => startSession(DEMO_ACCOUNT);

export const logoutDemoUser = () => {
  removeKey(STORAGE_KEYS.session);
};
