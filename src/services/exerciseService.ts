import axios from 'axios';
import { Exercise, ExerciseAnswerRequest, ExerciseAnswerResponse, UserStats, ExerciseType, ExerciseHistory } from '../types/exercise';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const exerciseService = {
  generateExercise: async (type: ExerciseType, difficulty: number = 1): Promise<Exercise> => {
    const response = await api.get<Exercise>(`/exercises/generate/${type}?difficulty=${difficulty}`);
    return response.data;
  },

  submitAnswer: async (userId: number, answerRequest: ExerciseAnswerRequest): Promise<ExerciseAnswerResponse> => {
    const response = await api.post<ExerciseAnswerResponse>(`/exercises/submit?userId=${userId}`, answerRequest);
    return response.data;
  },

  getUserStats: async (userId: number, type: ExerciseType): Promise<UserStats> => {
    const response = await api.get<UserStats>(`/exercises/stats/${userId}/${type}`);
    return response.data;
  },

  getUserHistory: async (userId: number, page: number = 0, size: number = 20): Promise<ExerciseHistory[]> => {
    const response = await api.get<ExerciseHistory[]>(`/exercises/history/${userId}?page=${page}&size=${size}`);
    return response.data;
  }
};

export default exerciseService;