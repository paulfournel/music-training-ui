import React, { useState } from 'react';
import { User } from '../types/auth';
import IntervalRecognition from './IntervalRecognition';
import ChordRecognition from './ChordRecognition';
import UserHistory from './UserHistory';
import './Dashboard.css';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [currentExercise, setCurrentExercise] = useState<string | null>(null);

  const handleStartExercise = (exerciseType: string) => {
    setCurrentExercise(exerciseType);
  };

  const handleBackToDashboard = () => {
    setCurrentExercise(null);
  };

  if (currentExercise === 'interval-recognition') {
    return (
      <IntervalRecognition
        user={user}
        onBack={handleBackToDashboard}
        onLogout={onLogout}
      />
    );
  }

  if (currentExercise === 'chord-recognition') {
    return (
      <ChordRecognition
        user={user}
        onBack={handleBackToDashboard}
        onLogout={onLogout}
      />
    );
  }

  if (currentExercise === 'user-history') {
    return (
      <UserHistory
        user={user}
        onBack={handleBackToDashboard}
        onLogout={onLogout}
      />
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Music Learning Platform</h1>
        <div className="user-info">
          <span>Welcome, {user.username}!</span>
          <button
            onClick={() => handleStartExercise('user-history')}
            className="history-btn"
          >
            📊 History
          </button>
          <button onClick={onLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="welcome-section">
          <h2>Welcome to Your Music Learning Journey!</h2>
          <p>Get ready to train your musical ear with our comprehensive exercises.</p>
        </div>

        <div className="exercises-grid">
          <div className="exercise-card">
            <h3>🎵 Interval Recognition</h3>
            <p>Learn to identify musical intervals by ear</p>
            <button
              className="exercise-btn"
              onClick={() => handleStartExercise('interval-recognition')}
            >
              Start Training
            </button>
          </div>

          <div className="exercise-card">
            <h3>🎼 Melody Transcription</h3>
            <p>Practice transcribing melodies you hear</p>
            <button className="exercise-btn" disabled>
              Coming Soon
            </button>
          </div>

          <div className="exercise-card">
            <h3>🎹 Chord Recognition</h3>
            <p>Identify different types of chords</p>
            <button
              className="exercise-btn"
              onClick={() => handleStartExercise('chord-recognition')}
            >
              Start Training
            </button>
          </div>

          <div className="exercise-card">
            <h3>🎯 Pitch Perfect</h3>
            <p>Develop perfect pitch with targeted exercises</p>
            <button className="exercise-btn" disabled>
              Coming Soon
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;