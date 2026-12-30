import { INITIAL_STUDENTS } from '../data/demoData.js';
import {
  STORAGE_KEYS,
  generateLocalId,
  readJson,
  readRaw,
  writeJson
} from '../services/storageService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ValidationError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export const computeAverageMarks = (marks) => {
  if (!Array.isArray(marks) || marks.length === 0) {
    return 0;
  }
  const total = marks.reduce((sum, item) => sum + Number(item.score || 0), 0);
  return Math.round((total / marks.length) * 100) / 100;
};

const hydrateStudent = (student) => ({
  ...student,
  marks: Array.isArray(student.marks) ? student.marks : [],
  averageMarks: computeAverageMarks(student.marks)
});

const cloneInitialStudents = () =>
  INITIAL_STUDENTS.map((student) =>
    hydrateStudent({
      ...student,
      marks: student.marks.map((mark) => ({ ...mark }))
    })
  );

const loadStudents = () => {
  const raw = readRaw(STORAGE_KEYS.students);
  if (raw === null) {
    const seeded = cloneInitialStudents();
    writeJson(STORAGE_KEYS.students, seeded);
    return seeded;
  }
  const parsed = readJson(STORAGE_KEYS.students, []);
  return Array.isArray(parsed) ? parsed.map(hydrateStudent) : [];
};

const persistStudents = (students) => {
  writeJson(STORAGE_KEYS.students, students.map(hydrateStudent));
};

const validateStudentFields = (payload, { partial = false } = {}) => {
  const errors = [];

  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'name')) {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (name.length < 2 || name.length > 100) {
      errors.push({ field: 'name', message: 'Student name must be between 2 and 100 characters.' });
    }
  }

  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'rollNumber')) {
    const roll = typeof payload.rollNumber === 'string' ? payload.rollNumber.trim() : '';
    if (roll.length < 2 || roll.length > 32) {
      errors.push({
        field: 'rollNumber',
        message: 'Roll number must be between 2 and 32 characters.'
      });
    }
  }

  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'email')) {
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(email)) {
      errors.push({ field: 'email', message: 'Please provide a valid email address.' });
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'marks')) {
    if (!Array.isArray(payload.marks)) {
      errors.push({ field: 'marks', message: 'Marks must be an array.' });
    } else {
      payload.marks.forEach((mark, idx) => {
        const subject = typeof mark?.subject === 'string' ? mark.subject.trim() : '';
        const score = Number(mark?.score);
        if (!subject) {
          errors.push({ field: `marks.${idx}.subject`, message: 'Subject name is required.' });
        }
        if (Number.isNaN(score) || score < 0 || score > 100) {
          errors.push({
            field: `marks.${idx}.score`,
            message: 'Score must be a number between 0 and 100.'
          });
        }
      });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors[0].message, errors);
  }
};

const ensureUnique = (students, rollNumber, email, excludeId = null) => {
  if (rollNumber) {
    const normalizedRoll = rollNumber.trim().toUpperCase();
    const dupRoll = students.find(
      (s) => s._id !== excludeId && s.rollNumber.toUpperCase() === normalizedRoll
    );
    if (dupRoll) {
      throw new ValidationError(`A student with roll number "${normalizedRoll}" already exists.`, [
        { field: 'rollNumber', message: 'Roll number must be unique.' }
      ]);
    }
  }

  if (email) {
    const normalizedEmail = email.trim().toLowerCase();
    const dupEmail = students.find(
      (s) => s._id !== excludeId && s.email.toLowerCase() === normalizedEmail
    );
    if (dupEmail) {
      throw new ValidationError(`A student with email "${normalizedEmail}" already exists.`, [
        { field: 'email', message: 'Email address must be unique.' }
      ]);
    }
  }
};

const sortStudents = (students, sortKey) => {
  const list = [...students];
  switch (sortKey) {
    case 'marks_asc':
      return list.sort((a, b) => a.averageMarks - b.averageMarks || a.name.localeCompare(b.name));
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case '-name':
      return list.sort((a, b) => b.name.localeCompare(a.name));
    case 'rollNumber':
      return list.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
    case '-enrolledAt':
      return list.sort((a, b) => new Date(b.enrolledAt) - new Date(a.enrolledAt));
    case 'marks':
    default:
      return list.sort((a, b) => b.averageMarks - a.averageMarks || a.name.localeCompare(b.name));
  }
};

const computeOverallStats = (students) => {
  const totalAll = students.length;
  const activeAll = students.filter((s) => s.isActive).length;
  const withMarks = students.filter((s) => Array.isArray(s.marks) && s.marks.length > 0);
  const averageAll =
    withMarks.length > 0
      ? Math.round(
          (withMarks.reduce((sum, s) => sum + s.averageMarks, 0) / withMarks.length) * 10
        ) / 10
      : null;

  return { totalAll, activeAll, averageAll };
};

export const getAllStudents = async (params = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const search = typeof params.search === 'string' ? params.search.trim().toLowerCase() : '';
  const status = params.status || 'all';
  const sort = params.sort || 'marks';

  const allStudents = loadStudents();
  const overallStats = computeOverallStats(allStudents);

  let filtered = allStudents;
  if (search) {
    filtered = filtered.filter((s) => s.name.toLowerCase().includes(search));
  }
  if (status === 'active') {
    filtered = filtered.filter((s) => Boolean(s.isActive));
  } else if (status === 'inactive') {
    filtered = filtered.filter((s) => !s.isActive);
  }

  const sorted = sortStudents(filtered, sort);
  const total = sorted.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const data = sorted.slice(start, start + limit);

  return {
    success: true,
    data,
    total,
    page: safePage,
    limit,
    totalPages,
    stats: overallStats
  };
};

export const getStudentById = async (id) => {
  const students = loadStudents();
  const found = students.find((s) => s._id === id);
  if (!found) {
    throw new Error('Student record not found in local browser storage.');
  }
  return { success: true, data: found };
};

export const createStudent = async (data) => {
  validateStudentFields(data, { partial: false });
  const students = loadStudents();
  ensureUnique(students, data.rollNumber, data.email);

  const now = new Date().toISOString();
  const marks = Array.isArray(data.marks)
    ? data.marks.map((m) => ({ subject: m.subject.trim(), score: Number(m.score) }))
    : [];

  const created = hydrateStudent({
    _id: generateLocalId('stu'),
    name: data.name.trim(),
    rollNumber: data.rollNumber.trim().toUpperCase(),
    email: data.email.trim().toLowerCase(),
    department: (data.department || '').trim(),
    enrolledAt: data.enrolledAt || now,
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    message: (data.message || '').trim(),
    marks,
    createdAt: now,
    updatedAt: now
  });

  persistStudents([created, ...students]);
  return { success: true, data: created };
};

export const updateStudent = async (id, data) => {
  validateStudentFields(data, { partial: false });
  const students = loadStudents();
  const idx = students.findIndex((s) => s._id === id);
  if (idx === -1) {
    throw new Error('Student record not found.');
  }

  ensureUnique(students, data.rollNumber, data.email, id);

  const now = new Date().toISOString();
  const marks = Array.isArray(data.marks)
    ? data.marks.map((m) => ({ subject: m.subject.trim(), score: Number(m.score) }))
    : [];

  const replaced = hydrateStudent({
    _id: students[idx]._id,
    name: data.name.trim(),
    rollNumber: data.rollNumber.trim().toUpperCase(),
    email: data.email.trim().toLowerCase(),
    department: (data.department || '').trim(),
    enrolledAt: data.enrolledAt || now,
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    message: (data.message || '').trim(),
    marks,
    createdAt: students[idx].createdAt || now,
    updatedAt: now
  });

  const next = [...students];
  next[idx] = replaced;
  persistStudents(next);
  return { success: true, data: replaced };
};

export const patchStudent = async (id, updates) => {
  if (!updates || typeof updates !== 'object' || Object.keys(updates).length === 0) {
    throw new ValidationError('Provide at least one field to update.');
  }

  validateStudentFields(updates, { partial: true });
  const students = loadStudents();
  const idx = students.findIndex((s) => s._id === id);
  if (idx === -1) {
    throw new Error('Student record not found.');
  }

  ensureUnique(students, updates.rollNumber, updates.email, id);

  const current = students[idx];
  const patched = hydrateStudent({
    ...current,
    ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
    ...(updates.rollNumber !== undefined
      ? { rollNumber: updates.rollNumber.trim().toUpperCase() }
      : {}),
    ...(updates.email !== undefined ? { email: updates.email.trim().toLowerCase() } : {}),
    ...(updates.department !== undefined ? { department: updates.department.trim() } : {}),
    ...(updates.enrolledAt !== undefined ? { enrolledAt: updates.enrolledAt } : {}),
    ...(updates.isActive !== undefined ? { isActive: Boolean(updates.isActive) } : {}),
    ...(updates.message !== undefined ? { message: updates.message.trim() } : {}),
    ...(updates.marks !== undefined
      ? { marks: updates.marks.map((m) => ({ subject: m.subject.trim(), score: Number(m.score) })) }
      : {}),
    updatedAt: new Date().toISOString()
  });

  const next = [...students];
  next[idx] = patched;
  persistStudents(next);
  return { success: true, data: patched };
};

export const deleteStudent = async (id) => {
  const students = loadStudents();
  const exists = students.some((s) => s._id === id);
  if (!exists) {
    throw new Error('Student record not found.');
  }
  const next = students.filter((s) => s._id !== id);
  persistStudents(next);
  return { success: true, data: null };
};

export const resetDemoData = async () => {
  const seeded = cloneInitialStudents();
  persistStudents(seeded);
  return { success: true, data: seeded };
};
