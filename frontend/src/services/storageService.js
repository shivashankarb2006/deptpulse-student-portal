export const STORAGE_KEYS = {
  students: 'deptpulse_demo_students_v1',
  users: 'deptpulse_demo_users_v1',
  session: 'deptpulse_demo_session_v1',
  contacts: 'deptpulse_demo_contacts_v1'
};

export const readRaw = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const readJson = (key, fallback) => {
  const raw = readRaw(key);
  if (raw === null) {
    return fallback;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const writeJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    throw new Error('Could not save data in browser storage. Please check storage permissions or free space.');
  }
};

export const removeKey = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted environments.
  }
};

export const generateLocalId = (prefix = 'id') => {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
};
