import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Shuffle, Trophy, Clock, Play } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import SearchBar from '../../components/SearchBar';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import LeaderboardTable from '../../components/LeaderboardTable';
import { useAuth } from '../../context/AuthContext';

const StandardQuizzes = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  const [leaderboardModal, setLeaderboardModal] = useState({
    open: false,
    title: '',
    entries: [],
    loading: false
  });

  useEffect(() => {
    const fetchQuizzes = async () => {
      setLoading(true);
      try {
        const res = await api.get('/quizzes', {
          params: { search, category }
        });
        setQuizzes(res.data.data || []);
      } catch (err) {
        console.error('Error fetching quizzes:', err);
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchQuizzes, 200);
    return () => clearTimeout(timer);
  }, [search, category]);

  const categories = ['all', ...new Set(quizzes.map((q) => q.category).filter(Boolean))];

  const openLeaderboard = async (quiz) => {
    setLeaderboardModal({
      open: true,
      title: quiz.title,
      entries: [],
      loading: true
    });
    try {
      const res = await api.get(`/attempts/quiz/${quiz._id}/leaderboard`);
      setLeaderboardModal((prev) => ({
        ...prev,
        entries: res.data.data || [],
        loading: false
      }));
    } catch {
      setLeaderboardModal((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Browse Standard Quizzes
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Randomized questions with instant automated grading and explanations.
            </p>
          </div>
          <div className="w-full md:w-72">
            <SearchBar
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quizzes or subjects..."
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                category === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader />
          </div>
        ) : quizzes.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No quizzes found"
            description="Try adjusting your search or category filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <Card key={quiz._id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="primary">{quiz.category}</Badge>
                    {quiz.randomizeQuestions !== false && (
                      <span className="inline-flex items-center space-x-1 text-[11px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        <Shuffle size={11} />
                        <span>Randomized</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 mb-2">
                    {quiz.title}
                  </h3>
                  <p className="text-xs text-slate-400 mb-4 line-clamp-3">
                    {quiz.description || 'No description provided.'}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800">
                    <span>{quiz.questionCount} questions</span>
                    <span className="flex items-center space-x-1">
                      <Clock size={12} />
                      <span>{quiz.totalTime}s total</span>
                    </span>
                    <span className="font-semibold text-indigo-400">
                      {quiz.totalPoints} pts
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Link to={`/student/quiz/${quiz._id}`} className="flex-1">
                      <Button className="w-full flex items-center justify-center space-x-1.5">
                        <Play size={14} />
                        <span>Attempt Quiz</span>
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      onClick={() => openLeaderboard(quiz)}
                      title="Quiz Leaderboard"
                    >
                      <Trophy size={15} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={leaderboardModal.open}
        onClose={() => setLeaderboardModal((p) => ({ ...p, open: false }))}
        title={`Leaderboard — ${leaderboardModal.title}`}
        size="lg"
      >
        {leaderboardModal.loading ? (
          <div className="flex justify-center py-8">
            <Loader />
          </div>
        ) : (
          <LeaderboardTable
            entries={leaderboardModal.entries}
            currentUserId={user?._id}
            mode="standard"
            emptyText="No attempts recorded for this quiz yet. Be the first!"
          />
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default StandardQuizzes;
