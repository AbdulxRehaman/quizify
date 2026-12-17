import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, CheckCircle2, Save, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Textarea from '../../components/Textarea';
import Select from '../../components/Select';
import Button from '../../components/Button';
import Loader from '../../components/Loader';

const createEmptyQuestion = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  points: 100,
  timeLimit: 20,
  explanation: ''
});

const QuizBuilder = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [mode, setMode] = useState('standard');
  const [status, setStatus] = useState('published');
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [questions, setQuestions] = useState([createEmptyQuestion()]);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    const loadQuiz = async () => {
      try {
        const res = await api.get(`/quizzes/${id}`);
        const q = res.data.data;
        setTitle(q.title || '');
        setDescription(q.description || '');
        setCategory(q.category || 'General');
        setMode(q.mode || 'standard');
        setStatus(q.status || 'published');
        setRandomizeQuestions(q.randomizeQuestions !== false);
        setQuestions(
          q.questions?.length
            ? q.questions.map((item) => ({
                questionText: item.questionText,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points || 100,
                timeLimit: item.timeLimit || 20,
                explanation: item.explanation || ''
              }))
            : [createEmptyQuestion()]
        );
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load quiz.');
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [id, isEditing]);

  const updateQuestion = (qIdx, field, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIdx ? { ...q, [field]: value } : q))
    );
  };

  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const addOption = (qIdx) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx && q.options.length < 6
          ? { ...q, options: [...q.options, ''] }
          : q
      )
    );
  };

  const removeOption = (qIdx, optIdx) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx || q.options.length <= 2) return q;
        const nextOpts = q.options.filter((_, i) => i !== optIdx);
        const nextCorrect =
          q.correctAnswer >= nextOpts.length ? 0 : q.correctAnswer;
        return { ...q, options: nextOpts, correctAnswer: nextCorrect };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Quiz title is required.');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setError(`Question ${i + 1} text is required.`);
        return;
      }
      if (q.options.some((opt) => !opt.trim())) {
        setError(`All options in Question ${i + 1} must be filled in.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category: category.trim() || 'General',
        mode,
        status,
        randomizeQuestions,
        questions: questions.map((q) => ({
          ...q,
          points: Number(q.points) || 100,
          timeLimit: Math.max(5, Number(q.timeLimit) || 20)
        }))
      };

      if (isEditing) {
        await api.put(`/quizzes/${id}`, payload);
      } else {
        await api.post('/quizzes', payload);
      }
      navigate('/host/quizzes');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save quiz.');
    } finally {
      setSaving(false);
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

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/host/quizzes')}
              className="inline-flex items-center space-x-1 text-xs text-indigo-400 hover:underline mb-2"
            >
              <ArrowLeft size={14} />
              <span>Back to My Quizzes</span>
            </button>
            <h1 className="text-3xl font-extrabold text-slate-100">
              {isEditing ? 'Edit Quiz' : 'Create New Quiz'}
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <Card title="Quiz Details">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Quiz Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Data Structures & Algorithms"
                  required
                />
                <Input
                  label="Category / Subject"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Computer Science"
                  required
                />
              </div>

              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Brief overview for students..."
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <Select
                  label="Quiz Mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  options={[
                    { value: 'standard', label: 'Standard (Self-Paced)' },
                    { value: 'live', label: 'Live Hosted Session' }
                  ]}
                />

                <Select
                  label="Publish Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  options={[
                    { value: 'published', label: 'Published' },
                    { value: 'draft', label: 'Draft' }
                  ]}
                />

                <label className="flex items-center space-x-2.5 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={randomizeQuestions}
                    onChange={(e) => setRandomizeQuestions(e.target.checked)}
                    className="rounded text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-semibold text-slate-200">
                    Randomize question order
                  </span>
                </label>
              </div>
            </div>
          </Card>

          {/* Questions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-100">
                Questions ({questions.length})
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((p) => [...p, createEmptyQuestion()])}
                className="flex items-center space-x-1.5"
              >
                <Plus size={15} />
                <span>Add Question</span>
              </Button>
            </div>

            {questions.map((q, qIdx) => (
              <Card key={qIdx}>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Question #{qIdx + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((p) => p.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-red-400 hover:text-red-300 flex items-center space-x-1"
                    >
                      <Trash2 size={14} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  <Input
                    label="Question Prompt"
                    value={q.questionText}
                    onChange={(e) =>
                      updateQuestion(qIdx, 'questionText', e.target.value)
                    }
                    placeholder="Enter the question..."
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Points"
                      type="number"
                      min={1}
                      value={q.points}
                      onChange={(e) =>
                        updateQuestion(qIdx, 'points', e.target.value)
                      }
                    />
                    <Input
                      label="Time Limit (seconds)"
                      type="number"
                      min={5}
                      max={300}
                      value={q.timeLimit}
                      onChange={(e) =>
                        updateQuestion(qIdx, 'timeLimit', e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Answer Options (click check to mark correct)
                      </label>
                      {q.options.length < 6 && (
                        <button
                          type="button"
                          onClick={() => addOption(qIdx)}
                          className="text-xs text-indigo-400 hover:underline"
                        >
                          + Add Option
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = q.correctAnswer === optIdx;
                        return (
                          <div key={optIdx} className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuestion(qIdx, 'correctAnswer', optIdx)
                              }
                              title="Mark as correct answer"
                              className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                                isCorrect
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                                  : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              <CheckCircle2 size={16} />
                            </button>

                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                updateOption(qIdx, optIdx, e.target.value)
                              }
                              placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                              required
                              className={`flex-1 bg-slate-800 border rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 ${
                                isCorrect
                                  ? 'border-emerald-500/40 focus:ring-emerald-500'
                                  : 'border-slate-700 focus:ring-indigo-500'
                              }`}
                            />

                            {q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeOption(qIdx, optIdx)}
                                className="p-2 text-slate-500 hover:text-red-400"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <Input
                    label="Explanation (shown after grading, optional)"
                    value={q.explanation}
                    onChange={(e) =>
                      updateQuestion(qIdx, 'explanation', e.target.value)
                    }
                    placeholder="Why is this option correct?"
                  />
                </div>
              </Card>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/host/quizzes')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="flex items-center space-x-1.5"
            >
              <Save size={16} />
              <span>
                {saving
                  ? 'Saving...'
                  : isEditing
                  ? 'Update Quiz'
                  : 'Create Quiz'}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default QuizBuilder;
