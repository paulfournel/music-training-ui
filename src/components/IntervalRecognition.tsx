import React, { useState, useEffect } from 'react';
import { User } from '../types/auth';
import { Exercise, ExerciseData, ExerciseType, ExerciseAnswerResponse, UserStats } from '../types/exercise';
import { exerciseService } from '../services/exerciseService';
import { PianoSynthesizer } from '../utils/pianoSynthesizer';
import MusicNotationVex from './MusicNotationVex';
import './IntervalRecognition.css';

interface IntervalRecognitionProps {
  user: User;
  onBack: () => void;
  onLogout: () => void;
}

const IntervalRecognition: React.FC<IntervalRecognitionProps> = ({ user, onBack, onLogout }) => {
  const [currentExercise, setCurrentExercise] = useState<Exercise | null>(null);
  const [exerciseData, setExerciseData] = useState<ExerciseData | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [showResult, setShowResult] = useState<boolean>(false);
  const [answerResult, setAnswerResult] = useState<ExerciseAnswerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [startTime, setStartTime] = useState<number>(0);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [difficulty, setDifficulty] = useState<number>(1);
  const [pianoSynth] = useState(() => new PianoSynthesizer());
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [audioReady, setAudioReady] = useState<boolean>(false);

  useEffect(() => {
    loadUserStats();
    generateNewExercise();
  }, []);

  const loadUserStats = async () => {
    try {
      const userStats = await exerciseService.getUserStats(user.id, ExerciseType.INTERVAL_RECOGNITION);
      setStats(userStats);
    } catch (err) {
      console.error('Failed to load user stats:', err);
    }
  };

  const generateNewExercise = async () => {
    setLoading(true);
    setError('');
    setAudioReady(false);
    try {
      const exercise = await exerciseService.generateExercise(ExerciseType.INTERVAL_RECOGNITION, difficulty);
      setCurrentExercise(exercise);
      setExerciseData(JSON.parse(exercise.exerciseData));
      setSelectedAnswer('');
      setShowResult(false);
      setAnswerResult(null);
      setStartTime(Date.now());

      // Preload audio instrument
      setAudioLoading(true);
      const audioPreloaded = await pianoSynth.preloadInstrument();
      setAudioReady(audioPreloaded);
    } catch (err) {
      setError('Failed to generate exercise. Please try again.');
    } finally {
      setLoading(false);
      setAudioLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!currentExercise || !selectedAnswer) return;

    setLoading(true);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);

    try {
      const result = await exerciseService.submitAnswer(user.id, {
        exerciseId: currentExercise.id,
        userAnswer: selectedAnswer,
        timeTakenSeconds: timeTaken
      });

      setAnswerResult(result);
      setShowResult(true);
      await loadUserStats(); // Refresh stats
    } catch (err) {
      setError('Failed to submit answer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const playInterval = async () => {
    if (!exerciseData || !audioReady) return;

    // Play interval using realistic piano sound (already preloaded)
    pianoSynth.playInterval(exerciseData.rootNote, exerciseData.targetNote);
  };

  if (loading && !currentExercise) {
    return (
      <div className="interval-recognition">
        <div className="loading">Loading exercise...</div>
      </div>
    );
  }

  return (
    <div className="interval-recognition">
      <header className="exercise-header">
        <div className="header-left">
          <button onClick={onBack} className="back-btn">← Back to Dashboard</button>
          <h1>🎵 Interval Recognition</h1>
        </div>
        <div className="header-right">
          <span>Welcome, {user.username}!</span>
          <button onClick={onLogout} className="logout-btn">Logout</button>
        </div>
      </header>

      <main className="exercise-content">
        {stats && (
          <div className="stats-panel">
            <div className="stat">
              <span className="stat-label">Accuracy</span>
              <span className="stat-value">{Math.round(stats.accuracy * 100)}%</span>
            </div>
            <div className="stat">
              <span className="stat-label">Correct</span>
              <span className="stat-value">{stats.correctAnswers}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Total</span>
              <span className="stat-value">{stats.totalAttempts}</span>
            </div>
            {stats.averageTime && (
              <div className="stat">
                <span className="stat-label">Avg Time</span>
                <span className="stat-value">{Math.round(stats.averageTime)}s</span>
              </div>
            )}
          </div>
        )}

        <div className="difficulty-selector">
          <label>Difficulty: </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(parseInt(e.target.value))}
            disabled={showResult}
          >
            <option value={1}>Beginner</option>
            <option value={2}>Elementary</option>
            <option value={3}>Intermediate</option>
            <option value={4}>Advanced</option>
            <option value={5}>Expert</option>
          </select>
        </div>

        {error && <div className="error-message">{error}</div>}

        {currentExercise && (
          <div className="exercise-panel">
            <div className="exercise-question">
              <h2>Listen to the interval and identify it:</h2>

              {audioLoading && (
                <div className="audio-loading">
                  <span>🎼 Preparing piano sound...</span>
                </div>
              )}

              <button
                onClick={playInterval}
                className="play-button"
                disabled={loading || audioLoading || !audioReady}
              >
                🔊 Play Interval {!audioReady && !audioLoading ? '(Loading...)' : ''}
              </button>
            </div>

            {!showResult ? (
              <div className="answer-options">
                {currentExercise.answerOptions.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedAnswer(option)}
                    className={`option-btn ${selectedAnswer === option ? 'selected' : ''}`}
                    disabled={loading}
                  >
                    <div className="option-content">
                      <MusicNotationVex type="interval" name={option} size="small" />
                      <span className="option-text">{option}</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="result-panel">
                <div className={`result ${answerResult?.isCorrect ? 'correct' : 'incorrect'}`}>
                  <h3>{answerResult?.isCorrect ? '✅ Correct!' : '❌ Incorrect'}</h3>
                  <p>The correct answer is: <strong>{answerResult?.correctAnswer}</strong></p>
                  {answerResult?.explanation && <p className="explanation">{answerResult.explanation}</p>}
                </div>
              </div>
            )}

            <div className="exercise-actions">
              {!showResult ? (
                <button
                  onClick={submitAnswer}
                  disabled={!selectedAnswer || loading}
                  className="submit-btn"
                >
                  {loading ? 'Submitting...' : 'Submit Answer'}
                </button>
              ) : (
                <button
                  onClick={generateNewExercise}
                  className="next-btn"
                  disabled={loading}
                >
                  Next Exercise
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default IntervalRecognition;