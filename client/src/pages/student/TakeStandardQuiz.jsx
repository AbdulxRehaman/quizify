import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, ChevronLeft, ChevronRight, CheckCircle, Send } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';

const TakeStandardQuiz = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const timerRef = useRef(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const res = await api.get(`/quizzes/${id}`);
        setQuiz(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load quiz.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [id]);

  useEffect(() => {
    if (!quiz) return;
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [quiz]);

  const handleSelectOption = (questionId, optionIndex) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmit = async () => {
    if (!quiz || submitting) return;
    setSubmitting(true);
    clearInterval(timerRef.current);

    try {
      const answersPayload = quiz.questions.map((q) => ({
        questionId: q._id,
        selectedOption:
          selectedAnswers[q._id] !== undefined ? selectedAnswers[q._id] : null
      }));

      const res = await api.post('/attempts/submit', {
        quizId: quiz._id,
        answers: answersPayload,
        timeTaken: elapsedSeconds
      });

      navigate(`/student/results/${res.data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit quiz.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !quiz) {
    return (
      <DashboardLayout>
        <Card className="max-w-xl mx-auto text-center space-y-4">
          <p className="text-red-400 text-sm">{error || 'Quiz not found'}</p>
          <Button onClick={() => navigate('/student/quizzes')}>Back to Quizzes</Button>
        </Card>
      </DashboardLayout>
    );
  }

  const questions = quiz.questions || [];
  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <Badge variant="primary">{quiz.category}</Badge>
              <span className="text-xs text-slate-400">
                {answeredCount}/{questions.length} answered
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-100">{quiz.title}</h1>
          </div>

          <div className="flex items-center space-x-2 bg-slate-800/80 border border-slate-700 px-4 py-2 rounded-xl self-start">
            <Clock size={16} className="text-indigo-400" />
            <span className="font-mono font-bold text-slate-100">
              {formatTime(elapsedSeconds)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question Card */}
        {currentQ && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <Badge variant="info">{currentQ.points} pts</Badge>
            </div>

            <h2 className="text-xl font-bold text-slate-100 mb-6 leading-snug">
              {currentQ.questionText}
            </h2>

            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedAnswers[currentQ._id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(currentQ._id, idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-500/10'
                        : 'bg-slate-800/50 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <span
                        className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                          isSelected
                            ? 'bg-indigo-500 text-white'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm font-medium">{opt}</span>
                    </div>
                    {isSelected && <CheckCircle size={18} className="text-indigo-400" />}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* Question Dots Navigator */}
        <div className="flex flex-wrap gap-2 justify-center">
          {questions.map((q, idx) => {
            const isAnswered = selectedAnswers[q._id] !== undefined;
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q._id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-9 w-9 rounded-lg text-xs font-bold transition-all ${
                  isCurrent
                    ? 'bg-indigo-600 text-white ring-2 ring-indigo-400'
                    : isAnswered
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            className="flex items-center space-x-1.5"
          >
            <ChevronLeft size={16} />
            <span>Previous</span>
          </Button>

          {currentIndex < questions.length - 1 ? (
            <Button
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="flex items-center space-x-1.5"
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </Button>
          ) : (
            <Button
              variant="success"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center space-x-1.5"
            >
              <Send size={15} />
              <span>{submitting ? 'Grading...' : 'Submit Quiz'}</span>
            </Button>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TakeStandardQuiz;
