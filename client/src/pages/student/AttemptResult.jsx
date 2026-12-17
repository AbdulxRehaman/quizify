import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Trophy,
  Clock,
  Target,
  ArrowLeft,
  Info
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import LeaderboardTable from '../../components/LeaderboardTable';

const AttemptResult = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [attempt, setAttempt] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await api.get(`/attempts/${id}`);
        const data = res.data.data;
        setAttempt(data);

        if (data?.quiz?._id) {
          const lbRes = await api.get(`/attempts/quiz/${data.quiz._id}/leaderboard`);
          setLeaderboard(lbRes.data.data || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load result.');
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !attempt) {
    return (
      <DashboardLayout>
        <Card className="max-w-xl mx-auto text-center space-y-4">
          <p className="text-red-400 text-sm">{error || 'Result not found'}</p>
          <Link to="/dashboard">
            <Button>Return to Dashboard</Button>
          </Link>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              to="/student/quizzes"
              className="inline-flex items-center space-x-1 text-xs text-indigo-400 hover:underline mb-2"
            >
              <ArrowLeft size={14} />
              <span>Back to Quizzes</span>
            </Link>
            <h1 className="text-3xl font-extrabold text-slate-100">
              {attempt.quiz?.title || 'Quiz Results'}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Submitted on {new Date(attempt.submittedAt).toLocaleString()}
            </p>
          </div>
          <Badge
            variant={
              attempt.accuracy >= 70
                ? 'success'
                : attempt.accuracy >= 40
                ? 'warning'
                : 'danger'
            }
            className="text-sm px-4 py-1.5 self-start"
          >
            {attempt.accuracy >= 70
              ? 'Passed / Strong Performance'
              : attempt.accuracy >= 40
              ? 'Fair Attempt'
              : 'Needs Practice'}
          </Badge>
        </div>

        {/* Scorecard */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <div className="flex items-center space-x-3">
              <div className="h-11 w-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                <Trophy size={22} />
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-400">Score</p>
                <p className="text-2xl font-extrabold text-slate-100">
                  {attempt.score}{' '}
                  <span className="text-sm text-slate-400 font-normal">
                    / {attempt.totalPoints}
                  </span>
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center space-x-3">
              <div className="h-11 w-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Target size={22} />
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-400">Accuracy</p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {attempt.accuracy}%{' '}
                  <span className="text-sm text-slate-400 font-normal">
                    ({attempt.correctCount}/{attempt.totalQuestions})
                  </span>
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center space-x-3">
              <div className="h-11 w-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Clock size={22} />
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-400">Time Taken</p>
                <p className="text-2xl font-extrabold text-slate-100">
                  {attempt.timeTaken}s
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Answer Review */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-100">Detailed Answer Review</h2>
          {attempt.answers.map((ans, index) => (
            <Card key={index}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Question {index + 1}
                  </span>
                  <h3 className="text-base font-bold text-slate-100 mt-1">
                    {ans.questionText}
                  </h3>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  {ans.isCorrect ? (
                    <Badge variant="success" className="flex items-center space-x-1">
                      <CheckCircle2 size={13} />
                      <span>+{ans.pointsEarned} pts</span>
                    </Badge>
                  ) : (
                    <Badge variant="danger" className="flex items-center space-x-1">
                      <XCircle size={13} />
                      <span>0 / {ans.maxPoints} pts</span>
                    </Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {ans.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === ans.correctAnswer;
                  const isChosen = optIdx === ans.selectedOption;

                  let style = 'bg-slate-800/40 border-slate-800 text-slate-400';
                  if (isCorrectOpt) {
                    style = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
                  } else if (isChosen && !isCorrectOpt) {
                    style = 'bg-red-500/15 border-red-500/40 text-red-300';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`px-4 py-2.5 rounded-lg border text-sm flex items-center justify-between ${style}`}
                    >
                      <span>
                        <strong className="mr-2">{String.fromCharCode(65 + optIdx)}.</strong>
                        {opt}
                      </span>
                      <span className="text-xs font-semibold">
                        {isCorrectOpt
                          ? 'Correct Answer'
                          : isChosen
                          ? 'Your Choice'
                          : ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              {ans.explanation && (
                <div className="mt-4 bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-3 text-xs text-indigo-300 flex items-start space-x-2">
                  <Info size={15} className="shrink-0 mt-0.5" />
                  <span>{ans.explanation}</span>
                </div>
              )}
            </Card>
          ))}
        </div>

        {/* Quiz Leaderboard */}
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-slate-100">Quiz Leaderboard</h2>
          <LeaderboardTable
            entries={leaderboard}
            currentUserId={user?._id}
            mode="standard"
          />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AttemptResult;
