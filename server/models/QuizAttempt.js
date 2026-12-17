import mongoose from 'mongoose';

const AnswerRecordSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    questionText: {
      type: String,
      required: true
    },
    options: {
      type: [String],
      required: true
    },
    selectedOption: {
      type: Number,
      default: null
    },
    correctAnswer: {
      type: Number,
      required: true
    },
    isCorrect: {
      type: Boolean,
      required: true
    },
    pointsEarned: {
      type: Number,
      default: 0
    },
    maxPoints: {
      type: Number,
      default: 0
    },
    explanation: {
      type: String,
      default: ''
    }
  },
  { _id: false }
);

const QuizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    answers: {
      type: [AnswerRecordSchema],
      default: []
    },
    score: {
      type: Number,
      required: true,
      default: 0
    },
    totalPoints: {
      type: Number,
      required: true,
      default: 0
    },
    correctCount: {
      type: Number,
      required: true,
      default: 0
    },
    totalQuestions: {
      type: Number,
      required: true,
      default: 0
    },
    accuracy: {
      type: Number,
      required: true,
      default: 0
    },
    timeTaken: {
      type: Number,
      default: 0
    },
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('QuizAttempt', QuizAttemptSchema);
