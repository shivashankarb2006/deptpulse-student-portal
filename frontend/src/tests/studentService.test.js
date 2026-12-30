import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeAverageMarks,
  createStudent,
  deleteStudent,
  getAllStudents,
  getStudentById,
  patchStudent,
  resetDemoData,
  updateStudent
} from '../api/studentService.js';
import {
  getDemoSession,
  loginDemoUser,
  loginWithDemoAccount,
  logoutDemoUser,
  registerDemoUser
} from '../services/authService.js';
import {
  deleteContactMessage,
  getContactMessages,
  saveContactMessage
} from '../services/contactService.js';
import { STORAGE_KEYS } from '../services/storageService.js';
import { DEMO_ACCOUNT, INITIAL_STUDENTS } from '../data/demoData.js';

describe('DeptPulse Demo Mode services (localStorage)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('computes average marks accurately including empty array', () => {
    expect(computeAverageMarks([])).toBe(0);
    expect(computeAverageMarks([{ subject: 'Math', score: 80 }, { subject: 'CS', score: 90 }])).toBe(85);
    expect(
      computeAverageMarks([
        { subject: 'Math', score: 70 },
        { subject: 'CS', score: 71 },
        { subject: 'AI', score: 72 }
      ])
    ).toBe(71);
  });

  it('seeds initial sample students, filters by status/search, sorts by marks, and paginates', async () => {
    const p1 = await getAllStudents({ page: 1, limit: 5, sort: 'marks' });
    expect(p1.total).toBe(INITIAL_STUDENTS.length);
    expect(p1.totalPages).toBe(Math.ceil(INITIAL_STUDENTS.length / 5));
    expect(p1.data).toHaveLength(5);
    expect(p1.data[0].averageMarks).toBeGreaterThanOrEqual(p1.data[1].averageMarks);

    const inactive = await getAllStudents({ status: 'inactive' });
    expect(inactive.total).toBe(2);
    expect(inactive.data.every((s) => !s.isActive)).toBe(true);

    const search = await getAllStudents({ search: 'rao' });
    expect(search.total).toBe(1);
    expect(search.data[0].name).toBe('Siddharth Rao');
  });

  it('supports create, read, full update, quick patch, delete, duplicate checks, and reset', async () => {
    const created = await createStudent({
      name: '  Divya Menon ',
      rollNumber: 'cs2026099',
      email: 'DIVYA@COLLEGE.EDU',
      department: 'Computer Science',
      marks: [{ subject: 'Web Tech', score: 91 }],
      isActive: true
    });
    expect(created.data.rollNumber).toBe('CS2026099');
    expect(created.data.email).toBe('divya@college.edu');
    expect(created.data.averageMarks).toBe(91);

    await expect(
      createStudent({ name: 'Dup Roll', rollNumber: 'CS2026099', email: 'other@college.edu' })
    ).rejects.toThrow(/roll number/i);

    await expect(
      createStudent({ name: 'Dup Email', rollNumber: 'CS2026100', email: 'divya@college.edu' })
    ).rejects.toThrow(/email/i);

    const fetched = await getStudentById(created.data._id);
    expect(fetched.data.name).toBe('Divya Menon');

    const patched = await patchStudent(created.data._id, { isActive: false });
    expect(patched.data.isActive).toBe(false);
    expect(patched.data.marks).toHaveLength(1);

    const replaced = await updateStudent(created.data._id, {
      name: 'Divya M.',
      rollNumber: 'CS2026099',
      email: 'divya.new@college.edu',
      marks: [{ subject: 'Web Tech', score: 95 }]
    });
    expect(replaced.data.name).toBe('Divya M.');
    expect(replaced.data.averageMarks).toBe(95);

    await deleteStudent(created.data._id);
    await expect(getStudentById(created.data._id)).rejects.toThrow(/not found/i);

    await resetDemoData();
    const afterReset = await getAllStudents({ limit: 50 });
    expect(afterReset.total).toBe(INITIAL_STUDENTS.length);
  });

  it('rejects invalid marks out of 0–100 range', async () => {
    await expect(
      createStudent({
        name: 'Invalid Marks',
        rollNumber: 'CS2026199',
        email: 'invalid@college.edu',
        marks: [{ subject: 'Math', score: 120 }]
      })
    ).rejects.toThrow(/0 and 100/i);
  });

  it('handles demo registration/login without storing plaintext passwords', async () => {
    const reg = await registerDemoUser({
      name: 'Alice Student',
      email: 'alice@college.edu',
      password: 'Password123'
    });
    expect(reg.isDemo).toBe(true);
    expect(getDemoSession()?.user.email).toBe('alice@college.edu');

    // Ensure plaintext password is never persisted anywhere in localStorage.
    const rawUsers = window.localStorage.getItem(STORAGE_KEYS.users);
    const rawSession = window.localStorage.getItem(STORAGE_KEYS.session);
    expect(rawUsers).not.toContain('Password123');
    expect(rawSession).not.toContain('Password123');

    await expect(
      registerDemoUser({ name: 'Dup', email: 'alice@college.edu', password: 'Password123' })
    ).rejects.toThrow(/already exists/i);

    logoutDemoUser();
    expect(getDemoSession()).toBeNull();

    await expect(
      loginDemoUser({ email: 'alice@college.edu', password: 'WrongPassword1' })
    ).rejects.toThrow(/incorrect password/i);

    const loggedIn = await loginDemoUser({ email: 'alice@college.edu', password: 'Password123' });
    expect(loggedIn.user.name).toBe('Alice Student');

    logoutDemoUser();
    const demoSession = loginWithDemoAccount();
    expect(demoSession.user.email).toBe(DEMO_ACCOUNT.email);
  });

  it('saves, reads, and deletes demo contact messages locally', () => {
    expect(getContactMessages()).toHaveLength(0);

    expect(() =>
      saveContactMessage({ name: 'A', email: 'bad', subject: 'Hi', message: 'Hello world' })
    ).toThrow();

    const saved = saveContactMessage({
      name: 'Rahul Nair',
      email: 'rahul@college.edu',
      subject: 'Marks update request',
      message: 'Please review my Database Systems internal score.'
    });
    expect(getContactMessages()).toHaveLength(1);
    expect(getContactMessages()[0].id).toBe(saved.id);

    deleteContactMessage(saved.id);
    expect(getContactMessages()).toHaveLength(0);
  });
});
