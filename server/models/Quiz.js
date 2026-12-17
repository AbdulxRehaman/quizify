import mongoose from 'mongoose';

const QuestionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  options: {
    type: [String],
    required: [true, 'Options are required'],
    validate: {
      validator: (arr) =>
        Array.isArray(arr) &&
        arr.length >= 2 &&
        arr.length <= 6 &&
        arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0),
      message: 'Each question must have between 2 and 6 non-empty options'
    }
  },
  correctAnswer: {
    type: Number,
    required: [true, 'Correct answer index is required'],
    min: [0, 'Correct answer index cannot be negative'],
    validate: {
      validator: function (val) {
        return Array.isArray(this.options) && val < this.options.length;
      },
      message: 'Correct answer index must correspond to a valid option'
    }
  },
  points: {
    type: Number,
    default: 100,
    min: [1, 'Points must be at least 1']
  },
  timeLimit: {
    type: Number,
    default: 20,
    min: [5, 'Time limit must be at least 5 seconds'],
    max: [300, 'Time limit cannot exceed 300 seconds']
  },
  explanation: {
    type: String,
    trim: true,
    default: ''
  }
});

const QuizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    category: {
      type: String,
      required: [true, 'Category/Subject is required'],
      trim: true,
      default: 'General'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    questions: {
      type: [QuestionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'A quiz must contain at least 1 question'
      }
    },
    mode: {
      type: String,
      enum: ['standard', 'live'],
      default: 'standard'
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published'
    },
    randomizeQuestions: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Quiz', QuizSchema);
