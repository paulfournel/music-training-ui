import React, { useState, useEffect } from 'react';
import { User } from '../types/auth';
import { ExerciseHistory, ExerciseType } from '../types/exercise';
import { exerciseService } from '../services/exerciseService';
import './UserHistory.css';

interface UserHistoryProps {
  user: User;
  onBack: () => void;
  onLogout: () => void;
}

const UserHistory: React.FC<UserHistoryProps> = ({ user, onBack, onLogout }) => {
  const [history, setHistory] = useState<ExerciseHistory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async (pageNum: number = 0) => {
    setLoading(true);
    setError('');
    try {
      const historyData = await exerciseService.getUserHistory(user.id, pageNum, 20);
      if (pageNum === 0) {
        setHistory(historyData);
      } else {
        setHistory(prev => [...prev, ...historyData]);
      }
      setHasMore(historyData.length === 20);
      setPage(pageNum);
    } catch (err) {
      setError('Failed to load exercise history');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      loadHistory(page + 1);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const formatExerciseType = (type: ExerciseType) => {
    switch (type) {
      case ExerciseType.INTERVAL_RECOGNITION:
        return 'Interval Recognition';
      case ExerciseType.MELODY_TRANSCRIPTION:
        return 'Melody Transcription';
      case ExerciseType.CHORD_RECOGNITION:
        return 'Chord Recognition';
      case ExerciseType.PITCH_PERFECT:
        return 'Pitch Perfect';
      default:
        return type;
    }
  };

  const getDifficultyLabel = (difficulty: number) => {
    const labels = ['', 'Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Expert'];
    return labels[difficulty] || `Level ${difficulty}`;
  };

  const parseExerciseDetails = (exerciseData: string, type: ExerciseType) => {
    try {
      const data = JSON.parse(exerciseData);
      if (type === ExerciseType.INTERVAL_RECOGNITION) {
        return `${data.interval} (${data.semitones} semitones)`;
      } else if (type === ExerciseType.CHORD_RECOGNITION) {
        return `${data.chordSymbol} (${data.chordType})`;
      }
      return '';
    } catch {
      return '';
    }
  };

  return (
    <div className="user-history">
      <header className="history-header">
        <div className="header-left">
          <button onClick={onBack} className="back-btn">← Back to Dashboard</button>
          <h1>📊 Exercise History</h1>
        </div>
        <div className="header-right">
          <span>Welcome, {user.username}!</span>
          <button onClick={onLogout} className="logout-btn">Logout</button>
        </div>
      </header>

      <main className="history-content">
        <div className="history-summary">
          <h2>Your Exercise Log</h2>
          <p>Here's a complete record of all your completed exercises.</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        {history.length === 0 && !loading ? (
          <div className="no-history">
            <p>No exercises completed yet. Start practicing to see your history here!</p>
          </div>
        ) : (
          <div className="history-list">
            {history.map((exercise) => (
              <div key={exercise.id} className={`exercise-item ${exercise.isCorrect ? 'correct' : 'incorrect'}`}>
                <div className="exercise-main">
                  <div className="exercise-type">
                    <span className="type-label">{formatExerciseType(exercise.exerciseType)}</span>
                    <span className="difficulty-badge">{getDifficultyLabel(exercise.difficulty)}</span>
                  </div>
                  <div className="exercise-details">
                    {parseExerciseDetails(exercise.exerciseData, exercise.exerciseType) && (
                      <div className="exercise-info">
                        <strong>Exercise:</strong> {parseExerciseDetails(exercise.exerciseData, exercise.exerciseType)}
                      </div>
                    )}
                    <div className="answers">
                      <span className="user-answer">
                        <strong>Your answer:</strong> {exercise.userAnswer}
                      </span>
                      {!exercise.isCorrect && (
                        <span className="correct-answer">
                          <strong>Correct answer:</strong> {exercise.correctAnswer}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="exercise-meta">
                  <div className="result-indicator">
                    {exercise.isCorrect ? (
                      <span className="correct-badge">✅ Correct</span>
                    ) : (
                      <span className="incorrect-badge">❌ Incorrect</span>
                    )}
                  </div>
                  <div className="time-info">
                    {exercise.timeTakenSeconds && (
                      <span className="time-taken">{exercise.timeTakenSeconds}s</span>
                    )}
                    <span className="completed-date">{formatDate(exercise.completedAt)}</span>
                  </div>
                </div>
              </div>
            ))}

            {hasMore && (
              <div className="load-more-section">
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className="load-more-btn"
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </div>
        )}

        {loading && history.length === 0 && (
          <div className="loading">Loading exercise history...</div>
        )}
      </main>
    </div>
  );
};

export default UserHistory;