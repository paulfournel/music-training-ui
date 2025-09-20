import React, { useState, useEffect } from 'react';
import { User } from '../types/auth';
import { Exercise, ChordData, ExerciseType, ExerciseAnswerResponse, UserStats } from '../types/exercise';
import { exerciseService } from '../services/exerciseService';
import { PianoSynthesizer } from '../utils/pianoSynthesizer';
import MusicNotationVex from './MusicNotationVex';
import './ChordRecognition.css';

interface ChordRecognitionProps {
  user: User;
  onBack: () => void;
  onLogout: () => void;
}

const ChordRecognition: React.FC<ChordRecognitionProps> = ({ user, onBack, onLogout }) => {
  const [currentExercise, setCurrentExercise] = useState<Exercise | null>(null);
  const [exerciseData, setExerciseData] = useState<ChordData | null>(null);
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
      const userStats = await exerciseService.getUserStats(user.id, ExerciseType.CHORD_RECOGNITION);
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
      const exercise = await exerciseService.generateExercise(ExerciseType.CHORD_RECOGNITION, difficulty);
      setCurrentExercise(exercise);
      const parsedExerciseData = JSON.parse(exercise.exerciseData);
      setExerciseData(parsedExerciseData);

      // Debug: Log backend chord data
      console.log('🎼 BACKEND CHORD:', {
        chordType: parsedExerciseData.chordType,
        rootNote: parsedExerciseData.rootNote,
        chordNotes: parsedExerciseData.chordNotes,
        noteNames: parsedExerciseData.chordNotes.map((note: number) => {
          const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
          return noteNames[note % 12] + Math.floor(note / 12 - 1);
        })
      });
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

  const playChord = async () => {
    if (!exerciseData || !audioReady) return;

    // Debug: Log notes being played
    console.log('🔊 PLAYING CHORD:', {
      notes: exerciseData.chordNotes,
      noteNames: exerciseData.chordNotes.map((note: number) => {
        const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        return noteNames[note % 12] + Math.floor(note / 12 - 1);
      })
    });

    // Play chord using realistic piano sound (already preloaded)
    pianoSynth.playChord(exerciseData.chordNotes);
  };

  const playArpeggio = async () => {
    if (!exerciseData || !audioReady) return;

    // Play arpeggio using realistic piano sound (already preloaded)
    pianoSynth.playArpeggio(exerciseData.chordNotes);
  };

  if (loading && !currentExercise) {
    return (
      <div className="chord-recognition">
        <div className="loading">Loading exercise...</div>
      </div>
    );
  }

  return (
    <div className="chord-recognition">
      <header className="exercise-header">
        <div className="header-left">
          <button onClick={onBack} className="back-btn">← Back to Dashboard</button>
          <h1>🎹 Chord Recognition</h1>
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
            <option value={1}>Beginner (Major/Minor)</option>
            <option value={2}>Elementary (+Dim/Aug)</option>
            <option value={3}>Intermediate (+7th chords)</option>
            <option value={4}>Advanced (+Extensions)</option>
            <option value={5}>Expert (All chords)</option>
          </select>
        </div>

        {error && <div className="error-message">{error}</div>}

        {currentExercise && (
          <div className="exercise-panel">
            <div className="exercise-question">
              <h2>Listen to the chord and identify it:</h2>

              {audioLoading && (
                <div className="audio-loading">
                  <span>🎼 Preparing piano sound...</span>
                </div>
              )}

              <div className="play-buttons">
                <button
                  onClick={playChord}
                  className="play-button chord-btn"
                  disabled={loading || audioLoading || !audioReady}
                >
                  🎹 Play Chord {!audioReady && !audioLoading ? '(Loading...)' : ''}
                </button>
                <button
                  onClick={playArpeggio}
                  className="play-button arpeggio-btn"
                  disabled={loading || audioLoading || !audioReady}
                >
                  🎵 Play Arpeggio {!audioReady && !audioLoading ? '(Loading...)' : ''}
                </button>
              </div>
            </div>

            {!showResult ? (
              <div className="answer-options">
                {currentExercise.answerOptions.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      console.log('👆 USER SELECTED:', option);
                      setSelectedAnswer(option);
                    }}
                    className={`option-btn ${selectedAnswer === option ? 'selected' : ''}`}
                    disabled={loading}
                  >
                    <div className="option-content">
                      <MusicNotationVex type="chord" name={option} size="small" />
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

export default ChordRecognition;