const Student = require('../models/Student');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regexUtils');
const { PATCHABLE_FIELDS } = require('../validators/studentValidators');

const SORT_MAP = {
  marks: { averageMarks: -1, _id: 1 },
  '-marks': { averageMarks: -1, _id: 1 },
  marks_desc: { averageMarks: -1, _id: 1 },
  marks_asc: { averageMarks: 1, _id: 1 },
  name: { name: 1, _id: 1 },
  '-name': { name: -1, _id: 1 },
  rollNumber: { rollNumber: 1, _id: 1 },
  '-rollNumber': { rollNumber: -1, _id: 1 },
  enrolledAt: { enrolledAt: 1, _id: 1 },
  '-enrolledAt': { enrolledAt: -1, _id: 1 },
  createdAt: { createdAt: 1, _id: 1 },
  '-createdAt': { createdAt: -1, _id: 1 }
};

const pickAllowedFields = (body) => {
  const payload = {};
  for (const field of PATCHABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      payload[field] = body[field];
    }
  }
  return payload;
};

// GET /api/students?page=1&limit=10&search=ra&sort=marks
const getAllStudents = asyncHandler(async (req, res) => {
  const page = req.query.page ? Number(req.query.page) : 1;
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const sortKey = req.query.sort || '-createdAt';
  const sortStage = SORT_MAP[sortKey] || SORT_MAP['-createdAt'];

  const matchStage = {};
  if (search) {
    matchStage.name = { $regex: escapeRegex(search), $options: 'i' };
  }

  const skip = (page - 1) * limit;

  const [result] = await Student.aggregate([
    { $match: matchStage },
    {
      $addFields: {
        averageMarks: {
          $round: [
            {
              $cond: [
                { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
                { $avg: '$marks.score' },
                0
              ]
            },
            2
          ]
        }
      }
    },
    {
      $facet: {
        data: [
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limit },
          { $project: { __v: 0 } }
        ],
        totalCount: [{ $count: 'count' }]
      }
    }
  ]);

  const students = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return res.status(200).json({
    success: true,
    data: students,
    total,
    page,
    limit,
    totalPages
  });
});

// GET /api/students/:id
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new AppError('Student not found', 404);
  }

  return res.status(200).json({
    success: true,
    data: student
  });
});

// POST /api/students
const createStudent = asyncHandler(async (req, res) => {
  const payload = pickAllowedFields(req.body);
  const student = await Student.create(payload);

  return res.status(201).json({
    success: true,
    data: student
  });
});

// PUT /api/students/:id (full replacement according to schema)
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new AppError('Student not found', 404);
  }

  student.name = req.body.name;
  student.rollNumber = req.body.rollNumber;
  student.email = req.body.email;
  student.marks = Object.prototype.hasOwnProperty.call(req.body, 'marks') ? req.body.marks : [];
  student.enrolledAt = Object.prototype.hasOwnProperty.call(req.body, 'enrolledAt')
    ? req.body.enrolledAt
    : new Date();
  student.isActive = Object.prototype.hasOwnProperty.call(req.body, 'isActive')
    ? req.body.isActive
    : true;
  student.department = Object.prototype.hasOwnProperty.call(req.body, 'department')
    ? req.body.department
    : '';
  student.message = Object.prototype.hasOwnProperty.call(req.body, 'message')
    ? req.body.message
    : '';

  await student.save();

  return res.status(200).json({
    success: true,
    data: student
  });
});

// PATCH /api/students/:id (partial update of supplied fields only)
const patchStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new AppError('Student not found', 404);
  }

  const updates = pickAllowedFields(req.body);
  for (const [key, value] of Object.entries(updates)) {
    student[key] = value;
  }

  await student.save();

  return res.status(200).json({
    success: true,
    data: student
  });
});

// DELETE /api/students/:id
const deleteStudent = asyncHandler(async (req, res) => {
  const deleted = await Student.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Student not found', 404);
  }

  return res.status(204).send();
});

module.exports = {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  patchStudent,
  deleteStudent
};
