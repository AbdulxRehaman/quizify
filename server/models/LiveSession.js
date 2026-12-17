import mongoose from 'mongoose';

const ParticipantAnswerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    questionIndex: {
      type: Number,
      required: true
    },
    selectedOption: {
      type: Number,
      default: null
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    pointsEarned: {
      type: Number,
      default: 0
    },
    responseTimeMs: {
      type: Number,
      default: 0
    }
  },
  { _id: false }
);

const ParticipantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    nickname: {
      type: String,
      required: true,
      trim: true
    },
    socketId: {
      type: String,
      default: null
    },
    score: {
      type: Number,
      default: 0
    },
    correctCount: {
      type: Number,
      default: 0
    },
    totalResponseTimeMs: {
      type: Number,
      default: 0
    },
    answeredQuestionIndices: {
      type: [Number],
      default: []
    },
    isLocked: {
      type: Boolean,
      default: false
    },
    isConnected: {
      type: Boolean,
      default: true
    },
    answers: {
      type: [ParticipantAnswerSchema],
      default: []
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const LeaderboardEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    nickname: String,
    score: Number,
    correctCount: Number,
    avgResponseTimeMs: Number,
    rank: Number
  },
  { _id: false }
);

const LiveSessionSchema = new mongoose.Schema(
  {
    gamePin: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['lobby', 'in_progress', 'question_results', 'completed'],
      default: 'lobby'
    },
    currentQuestionIndex: {
      type: Number,
      default: -1
    },
    questionStartedAt: {
      type: Date,
      default: null
    },
    autoAdvance: {
      type: Boolean,
      default: true
    },
    participants: {
      type: [ParticipantSchema],
      default: []
    },
    leaderboard: {
      type: [LeaderboardEntrySchema],
      default: []
    },
    startedAt: {
      type: Date,
      default: null
    },
    endedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('LiveSession', LiveSessionSchema);
