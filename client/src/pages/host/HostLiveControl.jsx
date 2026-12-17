import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Copy,
  Check,
  Users,
  Play,
  SkipForward,
  Square,
  Clock,
  CheckCircle2,
  ArrowLeft
} from 'lucide-react';
import { createQuizSocket } from '../../services/socket';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';
import LeaderboardTable from '../../components/LeaderboardTable';

const HostLiveControl = () => {
  const { pin } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [status, setStatus] = useState('lobby'); // lobby | in_progress | question_results | completed
  const [quiz, setQuiz] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [answerStats, setAnswerStats] = useState({
    answeredCount: 0,
    totalActiveParticipants: 0
  });
  const [distribution, setDistribution] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  const socketRef = useRef(null);

  useEffect(() => {
    const socket = createQuizSocket();
    socketRef.current = socket;

    socket.on('connect_error', (err) => {
      setError(err.message || 'Unable to connect to live engine.');
      setLoading(false);
    });

    socket.on('connect', () => {
      socket.emit('host:join_room', { gamePin: pin }, (res) => {
        setLoading(false);
        if (!res?.success) {
          setError(res?.message || 'Unable to open live control room.');
          return;
        }
        const d = res.data;
        setStatus(d.status);
        setQuiz(d.quiz);
        setParticipants(d.participants || []);
        setCurrentQuestionIndex(d.currentQuestionIndex ?? -1);
        setRemainingSeconds(d.remainingSeconds ?? 0);
        setAutoAdvance(d.autoAdvance ?? true);
        setLeaderboard(d.leaderboard || []);
      });
    });

    socket.on('lobby:updated', (payload) => {
      setParticipants(payload.participants || []);
    });

    socket.on('question:started', (payload) => {
      setStatus('in_progress');
      setCurrentQuestionIndex(payload.questionIndex);
      setRemainingSeconds(payload.timeLimit || 20);
      setDistribution([]);
      setAnswerStats({
        answeredCount: 0,
        totalActiveParticipants: 0
      });
    });

    socket.on('timer:tick', (payload) => {
      setRemainingSeconds(payload.remainingSeconds ?? 0);
    });

    socket.on('host:answer_stats', (payload) => {
      setAnswerStats(payload);
    });

    socket.on('question:ended', (payload) => {
      setStatus('question_results');
      setDistribution(payload.distribution || []);
      setLeaderboard(payload.leaderboard || []);
    });

    socket.on('game:ended', (payload) => {
      setStatus('completed');
      setLeaderboard(payload.leaderboard || []);
    });

    return () => {
      socket.disconnect();
    };
  }, [pin]);

  const copyPin = () => {
    navigator.clipboard.writeText(pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleStartGame = () => {
    setError('');
    socketRef.current?.emit(
      'host:start_game',
      { gamePin: pin, autoAdvance },
      (res) => {
        if (!res?.success) setError(res?.message || 'Could not start game.');
      }
    );
  };

  const handleNext = () => {
    setError('');
    socketRef.current?.emit('host:next_question', { gamePin: pin }, (res) => {
      if (!res?.success) setError(res?.message || 'Could not advance question.');
    });
  };

  const handleEndGame = () => {
    setError('');
    socketRef.current?.emit('host:end_game', { gamePin: pin }, (res) => {
      if (!res?.success) setError(res?.message || 'Could not end game.');
    });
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

  const currentQuestion =
    currentQuestionIndex >= 0 && quiz?.questions
      ? quiz.questions[currentQuestionIndex]
      : null;

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              to="/host/live"
              className="inline-flex items-center space-x-1 text-xs text-indigo-400 hover:underline mb-1"
            >
              <ArrowLeft size={14} />
              <span>All Live Sessions</span>
            </Link>
            <h1 className="text-2xl font-extrabold text-slate-100">
              {quiz?.title || 'Live Host Control'}
            </h1>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-indigo-600/15 border border-indigo-500/30 px-4 py-2 rounded-xl">
              <span className="text-xs uppercase font-bold text-indigo-300">
                Game PIN
              </span>
              <span className="font-mono text-2xl font-extrabold text-white tracking-widest">
                {pin}
              </span>
              <button
                onClick={copyPin}
                className="p-1.5 rounded-lg hover:bg-indigo-500/20 text-indigo-300"
                title="Copy Game PIN"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <Badge
              variant={
                status === 'completed'
                  ? 'secondary'
                  : status === 'lobby'
                  ? 'warning'
                  : 'success'
              }
              className="capitalize px-3 py-1"
            >
              {status.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Lobby State */}
        {status === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2" title={`Connected Players (${participants.length})`}>
              {participants.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  Share Game PIN <strong className="text-indigo-400 font-mono">{pin}</strong> with students.
                  Players will appear here in real time as they join.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {participants.map((p) => (
                    <span
                      key={p.user}
                      className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                        p.isConnected
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-500'
                      }`}
                    >
                      {p.nickname}
                    </span>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Game Controls">
              <div className="space-y-4">
                <p className="text-xs text-slate-400">
                  {quiz?.questions?.length || 0} questions • Category: {quiz?.category}
                </p>

                <label className="flex items-center space-x-2.5 bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                  />
                  <span className="text-xs font-semibold text-slate-200">
                    Auto-advance after each timer
                  </span>
                </label>

                <Button
                  onClick={handleStartGame}
                  disabled={participants.length === 0}
                  className="w-full py-3 flex items-center justify-center space-x-2"
                >
                  <Play size={16} />
                  <span>Start Live Quiz</span>
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Active Question or Results State */}
        {(status === 'in_progress' || status === 'question_results') &&
          currentQuestion && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-5">
                <Card>
                  <div className="flex items-center justify-between mb-4">
                    <Badge variant="primary">
                      Question {currentQuestionIndex + 1} of {quiz.questions.length}
                    </Badge>
                    <div className="flex items-center space-x-3">
                      <span className="text-xs text-slate-400 flex items-center space-x-1">
                        <Users size={14} />
                        <span>
                          {answerStats.answeredCount} /{' '}
                          {answerStats.totalActiveParticipants || participants.length}{' '}
                          answered
                        </span>
                      </span>
                      {status === 'in_progress' && (
                        <div className="flex items-center space-x-1.5 bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg font-mono font-bold text-sm text-indigo-400">
                          <Clock size={14} />
                          <span>{remainingSeconds}s</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <h2 className="text-xl font-bold text-slate-100 mb-5">
                    {currentQuestion.questionText}
                  </h2>

                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const isCorrect = idx === currentQuestion.correctAnswer;
                      const picks = distribution[idx] ?? 0;
                      return (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border flex items-center justify-between ${
                            isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-slate-800/50 border-slate-700 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center space-x-2 text-sm">
                            <span className="font-bold">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span>{opt}</span>
                            {isCorrect && <CheckCircle2 size={15} />}
                          </div>
                          {status === 'question_results' && (
                            <Badge variant={isCorrect ? 'success' : 'secondary'}>
                              {picks} responses
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={handleEndGame}
                      className="flex items-center space-x-1.5"
                    >
                      <Square size={14} />
                      <span>End Game</span>
                    </Button>

                    <Button
                      onClick={handleNext}
                      className="flex items-center space-x-1.5"
                    >
                      <SkipForward size={15} />
                      <span>
                        {status === 'in_progress'
                          ? 'Reveal Results Now'
                          : currentQuestionIndex >= quiz.questions.length - 1
                          ? 'Finish & Show Final Podium'
                          : 'Next Question'}
                      </span>
                    </Button>
                  </div>
                </Card>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-100">Live Leaderboard</h3>
                <LeaderboardTable
                  entries={leaderboard}
                  mode="live"
                  emptyText="Leaderboard updates after Question 1."
                />
              </div>
            </div>
          )}

        {/* Completed State */}
        {status === 'completed' && (
          <div className="space-y-5">
            <Card className="text-center">
              <h2 className="text-2xl font-extrabold text-slate-100">
                Session Completed
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Final standings for Game PIN <span className="font-mono">{pin}</span>
              </p>
            </Card>
            <LeaderboardTable entries={leaderboard} mode="live" />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HostLiveControl;
