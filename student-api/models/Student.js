const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const markSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [1, 'Subject name cannot be empty'],
      maxlength: [80, 'Subject name cannot exceed 80 characters']
    },
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: [0, 'Score cannot be less than 0'],
      max: [100, 'Score cannot exceed 100']
    }
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Student name must be at least 2 characters long'],
      maxlength: [100, 'Student name cannot exceed 100 characters']
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [2, 'Roll number must be at least 2 characters long'],
      maxlength: [32, 'Roll number cannot exceed 32 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email cannot exceed 120 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address']
    },
    marks: {
      type: [markSchema],
      default: [],
      validate: {
        validator: (value) => Array.isArray(value) && value.length <= 50,
        message: 'Marks cannot contain more than 50 subjects'
      }
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters'],
      default: ''
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
      default: ''
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.id;
        return ret;
      }
    },
    toObject: { virtuals: true }
  }
);

studentSchema.virtual('averageMarks').get(function getAverageMarks() {
  if (!Array.isArray(this.marks) || this.marks.length === 0) {
    return 0;
  }
  const total = this.marks.reduce((sum, entry) => sum + Number(entry.score || 0), 0);
  return Math.round((total / this.marks.length) * 100) / 100;
});

studentSchema.index({ name: 1 });
studentSchema.index({ isActive: 1, enrolledAt: -1 });

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
