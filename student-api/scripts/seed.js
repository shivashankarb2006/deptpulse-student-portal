const { env, validateEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const Student = require('../models/Student');

const SAMPLE_STUDENTS = [
  {
    name: 'Aarav Sharma',
    rollNumber: 'CS2026001',
    email: 'aarav.sharma@college.edu',
    department: 'Computer Science',
    enrolledAt: new Date('2026-01-12'),
    isActive: true,
    marks: [
      { subject: 'Data Structures', score: 92 },
      { subject: 'Database Systems', score: 88 },
      { subject: 'Web Technologies', score: 95 }
    ],
    message: 'Migrated from department semester spreadsheet.'
  },
  {
    name: 'Priya Nair',
    rollNumber: 'CS2026002',
    email: 'priya.nair@college.edu',
    department: 'Computer Science',
    enrolledAt: new Date('2026-01-14'),
    isActive: true,
    marks: [
      { subject: 'Data Structures', score: 96 },
      { subject: 'Database Systems', score: 94 },
      { subject: 'Web Technologies', score: 91 }
    ]
  },
  {
    name: 'Rohan Verma',
    rollNumber: 'CS2026003',
    email: 'rohan.verma@college.edu',
    department: 'Information Technology',
    enrolledAt: new Date('2026-01-16'),
    isActive: true,
    marks: [
      { subject: 'Data Structures', score: 74 },
      { subject: 'Database Systems', score: 79 },
      { subject: 'Web Technologies', score: 82 }
    ]
  },
  {
    name: 'Ananya Iyer',
    rollNumber: 'CS2026004',
    email: 'ananya.iyer@college.edu',
    department: 'Computer Science',
    enrolledAt: new Date('2026-01-19'),
    isActive: true,
    marks: [
      { subject: 'Data Structures', score: 85 },
      { subject: 'Database Systems', score: 89 },
      { subject: 'Web Technologies', score: 84 }
    ]
  },
  {
    name: 'Karan Patel',
    rollNumber: 'CS2026005',
    email: 'karan.patel@college.edu',
    department: 'Electronics',
    enrolledAt: new Date('2026-01-21'),
    isActive: false,
    marks: [
      { subject: 'Digital Logic', score: 68 },
      { subject: 'Database Systems', score: 72 },
      { subject: 'Signals', score: 65 }
    ]
  },
  {
    name: 'Meera Krishnan',
    rollNumber: 'CS2026006',
    email: 'meera.krishnan@college.edu',
    department: 'Information Technology',
    enrolledAt: new Date('2026-01-22'),
    isActive: true,
    marks: [
      { subject: 'Data Structures', score: 90 },
      { subject: 'Database Systems', score: 86 },
      { subject: 'Web Technologies', score: 93 }
    ]
  }
];

const runSeed = async () => {
  validateEnv({ requireMongo: true });
  await connectDB(env.mongodbUri);

  let inserted = 0;
  let skipped = 0;

  for (const record of SAMPLE_STUDENTS) {
    const existing = await Student.findOne({
      $or: [{ rollNumber: record.rollNumber }, { email: record.email }]
    });
    if (existing) {
      skipped += 1;
      continue;
    }
    await Student.create(record);
    inserted += 1;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} skipped.`);
  await disconnectDB();
};

runSeed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await disconnectDB();
  process.exit(1);
});
