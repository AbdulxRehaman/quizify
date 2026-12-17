import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Radio,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Trophy,
  Lock
} from 'lucide-react';
import api from '../../services/api';
import { createQuizSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import LeaderboardTable from '../../components/LeaderboardTable';

const JoinLiveQuiz = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [gamePin, setGamePin] = useState(searchParams.get('pin') || '');
  const [nickname, setNickname] = useState(user?.name || '');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  // Room state: 'join' | 'lobby' | 'question' | 'results' | 'completed'
  const [phase, setPhase] = useState('join');
  const [sessionMeta, setSessionMeta] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answerAck, setAnswerAck] = useState(null);
  const [questionResult, setQuestionResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myScore, setMyScore] = useState(0);

  const socketRef = useRef(null);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const cleanPin = gamePin.trim();
    if (!cleanPin) {
      setError('Please enter a 6-digit Game PIN.');
      return;
    }

    setError('');
    setJoining(true);

    try {
      // Pre-validate session via REST API
      const checkRes = await api.get(`/live/sessions/${cleanPin}`);
      const meta = checkRes.data.data;

      if (meta.isLocked) {
        setError('Your attempt for this session is locked. Duplicate re-entry is not allowed.');
        setJoining(false);
        return;
      }

      if (meta.status === 'completed') {
        setSessionMeta(meta);
        setLeaderboard(meta.leaderboard || []);
        setPhase('completed');
        setJoining(false);
        return;
      }

      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      const socket = createQuizSocket();
      socketRef.current = socket;

      socket.on('connect_error', (err) => {
        setError(err.message || 'Socket connection failed.');
        setJoining(false);
      });

      socket.on('lobby:updated', (payload) => {
        setParticipants(payload.participants || []);
      });

      socket.on('question:started', (payload) => {
        setCurrentQuestion(payload);
        setRemainingSeconds(payload.timeLimit || 20);
        setSelectedOption(null);
        setAnswerAck(null);
        setQuestionResult(null);
        setPhase('question');
      });

      socket.on('timer:tick', (payload) => {
        setRemainingSeconds(payload.remainingSeconds ?? 0);
      });

      socket.on('question:ended', (payload) => {
        setQuestionResult(payload);
        setLeaderboard(payload.leaderboard || []);
        setPhase('results');
      });

      socket.on('game:ended', (payload) => {
        setLeaderboard(payload.leaderboard || []);
        setPhase('completed');
      });

      socket.on('connect', () => {
        socket.emit(
          'student:join_room',
          { gamePin: cleanPin, nickname: nickname.trim() || user?.name },
          (response) => {
            setJoining(false);
            if (!response?.success) {
              setError(response?.message || 'Unable to join room.');
              socket.disconnect();
              return;
            }
            setSessionMeta(response.data);
            setParticipants(response.data.participants || []);
            setMyScore(response.data.score || 0);
            setPhase('lobby');
          }
        );
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Session not found.');
      setJoining(false);
    }
  };

  const handleSubmitAnswer = (optIdx) => {
    if (
      !socketRef.current ||
      !currentQuestion ||
      selectedOption !== null ||
      remainingSeconds <= 0
    ) {
      return;
    }

    setSelectedOption(optIdx);

    socketRef.current.emit(
      'student:submit_answer',
      {
        gamePin: gamePin.trim(),
        questionIndex: currentQuestion.questionIndex,
        selectedOption: optIdx
      },
      (response) => {
        if (response?.success) {
          setAnswerAck(response.data);
          setMyScore(response.data.totalScore);
        } else {
          setError(response?.message || 'Failed to submit answer');
        }
      }
    );
  };

  const myRankEntry = leaderboard.find(
    (entry) => String(entry.user) === String(user?._id)
  );

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {phase === 'join' && (
          <Card className="max-w-md mx-auto">
            <div className="text-center mb-6">
              <div className="inline-flex h-14 w-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 items-center justify-center text-indigo-400 mb-3">
                <Radio size={28} />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-100">
                Join Live Quiz
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Enter the 6-digit Game PIN displayed by your host.
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg flex items-start space-x-2">
                  <Lock size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Input
                label="Game PIN"
                value={gamePin}
                onChange={(e) => setGamePin(e.target.value)}
                placeholder="e.g. 482910"
                maxLength={6}
                className="font-mono"
                required
              />

              <Input
                label="Display Nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Your nickname in the leaderboard"
                maxLength={24}
                required
              />

              <Button type="submit" className="w-full py-2.5" disabled={joining}>
                {joining ? 'Connecting...' : 'Enter Game Lobby'}
              </Button>
            </form>
          </Card>
        )}

        {phase === 'lobby' && (
          <Card>
            <div className="text-center space-y-3 pb-6 border-b border-slate-800">
              <Badge variant="success" className="animate-pulse">
                Connected to Room #{sessionMeta?.gamePin}
              </Badge>
              <h1 className="text-2xl font-extrabold text-slate-100">
                {sessionMeta?.quizTitle}
              </h1>
              <p className="text-sm text-slate-400">
                Hosted by <strong className="text-slate-200">{sessionMeta?.hostName}</strong> •{' '}
                {sessionMeta?.totalQuestions} questions
              </p>
              <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 inline-block px-3 py-1.5 rounded-lg">
                Waiting for the host to start the game. Do not close or refresh once started!
              </p>
            </div>

            <div className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-300 flex items-center space-x-2">
                  <Users size={16} className="text-indigo-400" />
                  <span>Players in Lobby ({participants.length})</span>
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {participants.map((p) => (
                  <span
                    key={p.user}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      String(p.user) === String(user?._id)
                        ? 'bg-indigo-600/25 border-indigo-500 text-indigo-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {p.nickname}
                    {String(p.user) === String(user?._id) ? ' (You)' : ''}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        )}

        {phase === 'question' && currentQuestion && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Badge variant="primary">
                  Question {currentQuestion.questionIndex + 1} /{' '}
                  {currentQuestion.totalQuestions}
                </Badge>
                <Badge variant="info">{currentQuestion.points} pts (+speed bonus)</Badge>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm font-bold text-indigo-400">
                  Score: {myScore}
                </span>
                <div
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-mono font-bold text-sm border ${
                    remainingSeconds <= 5
                      ? 'bg-red-500/20 border-red-500/40 text-red-400 animate-pulse'
                      : 'bg-slate-800 border-slate-700 text-slate-100'
                  }`}
                >
                  <Clock size={15} />
                  <span>{remainingSeconds}s</span>
                </div>
              </div>
            </div>

            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  remainingSeconds <= 5 ? 'bg-red-500' : 'bg-indigo-500'
                }`}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (remainingSeconds / (currentQuestion.timeLimit || 20)) * 100)
                  )}%`
                }}
              />
            </div>

            <Card>
              <h2 className="text-xl font-bold text-slate-100 mb-6">
                {currentQuestion.questionText}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = selectedOption === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedOption !== null || remainingSeconds <= 0}
                      onClick={() => handleSubmitAnswer(idx)}
                      className={`p-4 rounded-xl border text-left transition-all flex items-center space-x-3 ${
                        isChosen
                          ? 'bg-indigo-600/25 border-indigo-400 text-white ring-2 ring-indigo-500/40'
                          : selectedOption !== null
                          ? 'bg-slate-800/30 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-indigo-500/50'
                      }`}
                    >
                      <span
                        className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isChosen
                            ? 'bg-indigo-500 text-white'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm font-medium">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-5 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-center text-xs text-indigo-300 font-medium">
                  Answer locked in! Waiting for timer or other participants...
                </div>
              )}
            </Card>
          </div>
        )}

        {phase === 'results' && questionResult && (
          <div className="space-y-5">
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h2 className="text-xl font-bold text-slate-100">
                  Question {questionResult.questionIndex + 1} Results
                </h2>
                {answerAck ? (
                  answerAck.isCorrect ? (
                    <Badge variant="success" className="text-sm px-3 py-1">
                      <CheckCircle2 size={14} className="mr-1" /> Correct! +{answerAck.pointsEarned} pts
                    </Badge>
                  ) : (
                    <Badge variant="danger" className="text-sm px-3 py-1">
                      <XCircle size={14} className="mr-1" /> Incorrect (+0 pts)
                    </Badge>
                  )
                ) : (
                  <Badge variant="warning">Time Expired — No Answer</Badge>
                )}
              </div>

              <div className="space-y-2 mb-4">
                {currentQuestion?.options.map((opt, idx) => {
                  const isCorrect = idx === questionResult.correctAnswer;
                  const count = questionResult.distribution?.[idx] || 0;
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border flex items-center justify-between text-sm ${
                        isCorrect
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span>
                        <strong className="mr-2">{String.fromCharCode(65 + idx)}.</strong>
                        {opt}
                      </span>
                      <span className="text-xs font-bold">{count} picks</span>
                    </div>
                  );
                })}
              </div>

              {questionResult.explanation && (
                <p className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-lg">
                  {questionResult.explanation}
                </p>
              )}

              {questionResult.autoAdvance && (
                <p className="text-xs text-slate-400 text-center mt-4">
                  {questionResult.isLastQuestion
                    ? 'Calculating final podium...'
                    : `Next question starting in ${questionResult.nextDelaySec}s...`}
                </p>
              )}
            </Card>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-100">Live Standings</h3>
              <LeaderboardTable
                entries={leaderboard}
                currentUserId={user?._id}
                mode="live"
              />
            </div>
          </div>
        )}

        {phase === 'completed' && (
          <div className="space-y-6">
            <Card className="text-center">
              <div className="inline-flex h-16 w-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 items-center justify-center text-amber-400 mb-3">
                <Trophy size={32} />
              </div>
              <h1 className="text-3xl font-extrabold text-slate-100">
                Game Complete!
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                {sessionMeta?.quizTitle || sessionMeta?.quiz?.title || 'Live Quiz Session'}
              </p>

              {myRankEntry && (
                <div className="mt-5 inline-flex items-center space-x-6 bg-slate-800/70 border border-slate-700 px-6 py-3 rounded-xl">
                  <div>
                    <p className="text-[11px] uppercase text-slate-400 font-bold">Your Rank</p>
                    <p className="text-2xl font-extrabold text-amber-400">
                      #{myRankEntry.rank}
                    </p>
                  </div>
                  <div className="h-8 w-px bg-slate-700" />
                  <div>
                    <p className="text-[11px] uppercase text-slate-400 font-bold">Final Score</p>
                    <p className="text-2xl font-extrabold text-indigo-400">
                      {myRankEntry.score} pts
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <Link to="/dashboard">
                  <Button>Back to Dashboard</Button>
                </Link>
              </div>
            </Card>

            <div className="space-y-3">
              <h2 className="text-xl font-bold text-slate-100">Final Leaderboard</h2>
              <LeaderboardTable
                entries={leaderboard}
                currentUserId={user?._id}
                mode="live"
              />
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default JoinLiveQuiz;
