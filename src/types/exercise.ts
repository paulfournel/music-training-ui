export interface Exercise {
  id: number;
  type: ExerciseType;
  difficulty: number;
  exerciseData: string; // JSON string
  answerOptions: string[];
  correctAnswer?: string; // Only included after answering
}

export interface ExerciseData {
  rootNote: number; // MIDI note number
  targetNote: number; // MIDI note number
  interval: string;
  semitones: number;
}

export interface ChordData {
  rootNote: number; // MIDI note number
  chordNotes: number[]; // All MIDI notes in the chord
  chordType: string;
  chordSymbol: string;
  inversion?: string;
}

export interface ExerciseAnswerRequest {
  exerciseId: number;
  userAnswer: string;
  timeTakenSeconds?: number;
}

export interface ExerciseAnswerResponse {
  isCorrect: boolean;
  correctAnswer: string;
  explanation?: string;
}

export interface UserStats {
  exerciseType: ExerciseType;
  totalAttempts: number;
  correctAnswers: number;
  accuracy: number;
  averageTime?: number;
}

export interface ExerciseHistory {
  id: number;
  exerciseType: ExerciseType;
  difficulty: number;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeTakenSeconds?: number;
  completedAt: string; // ISO string
  exerciseData: string; // JSON string
}

export enum ExerciseType {
  INTERVAL_RECOGNITION = 'INTERVAL_RECOGNITION',
  MELODY_TRANSCRIPTION = 'MELODY_TRANSCRIPTION',
  CHORD_RECOGNITION = 'CHORD_RECOGNITION',
  PITCH_PERFECT = 'PITCH_PERFECT'
}