const express = require('express');
const {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  patchStudent,
  deleteStudent
} = require('../controllers/studentController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');
const {
  studentIdValidator,
  listStudentsValidator,
  createStudentValidator,
  putStudentValidator,
  patchStudentValidator
} = require('../validators/studentValidators');

const router = express.Router();

// Protect all student routes with JWT authentication.
router.use(protect);

router
  .route('/')
  .get(listStudentsValidator, validateRequest, getAllStudents)
  .post(createStudentValidator, validateRequest, createStudent);

router
  .route('/:id')
  .get(studentIdValidator, validateRequest, getStudentById)
  .put(putStudentValidator, validateRequest, updateStudent)
  .patch(patchStudentValidator, validateRequest, patchStudent)
  .delete(studentIdValidator, validateRequest, deleteStudent);

module.exports = router;
