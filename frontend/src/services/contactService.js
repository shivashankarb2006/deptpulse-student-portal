import {
  STORAGE_KEYS,
  generateLocalId,
  readJson,
  writeJson
} from './storageService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getContactMessages = () => {
  const messages = readJson(STORAGE_KEYS.contacts, []);
  return Array.isArray(messages) ? messages : [];
};

export const saveContactMessage = ({ name, email, subject, message }) => {
  const trimmedName = (name || '').trim();
  const normalizedEmail = (email || '').trim().toLowerCase();
  const trimmedSubject = (subject || '').trim();
  const trimmedMessage = (message || '').trim();

  if (trimmedName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (trimmedSubject.length < 2) {
    throw new Error('Please enter a subject (at least 2 characters).');
  }
  if (trimmedMessage.length < 5) {
    throw new Error('Please enter a message (at least 5 characters).');
  }

  const record = {
    id: generateLocalId('msg'),
    name: trimmedName,
    email: normalizedEmail,
    subject: trimmedSubject,
    message: trimmedMessage,
    submittedAt: new Date().toISOString()
  };

  const existing = getContactMessages();
  writeJson(STORAGE_KEYS.contacts, [record, ...existing]);
  return record;
};

export const deleteContactMessage = (id) => {
  const existing = getContactMessages();
  const next = existing.filter((entry) => entry.id !== id);
  writeJson(STORAGE_KEYS.contacts, next);
  return next;
};
