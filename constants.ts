import { FarmerProfile, WeatherData } from './types';

export const MOCK_FARMERS: FarmerProfile[] = [
  { id: '1', name: 'Ramesh Goud', village: 'Ramapuram', crop: 'Paddy', phone: '9848012345', status: 'Healthy', lastAdvisoryDate: '2023-10-25', soilMoisture: 'High' },
  { id: '2', name: 'Lakshmi Devi', village: 'Guntur Rural', crop: 'Chilli', phone: '9988776655', status: 'At Risk', lastAdvisoryDate: '2023-10-24', soilMoisture: 'Low' },
  { id: '3', name: 'Srinivas Rao', village: 'Ramapuram', crop: 'Cotton', phone: '9123456789', status: 'Critical', lastAdvisoryDate: '2023-10-20', soilMoisture: 'Low' },
  { id: '4', name: 'Venkat Reddy', village: 'Tenali', crop: 'Paddy', phone: '9000011111', status: 'Healthy', lastAdvisoryDate: '2023-10-26', soilMoisture: 'Medium' },
  { id: '5', name: 'Krishna Kumar', village: 'Guntur Rural', crop: 'Turmeric', phone: '8888899999', status: 'At Risk', lastAdvisoryDate: '2023-10-22', soilMoisture: 'Medium' },
];

export const MOCK_WEATHER: WeatherData = {
  temp: 32,
  condition: 'Partly Cloudy',
  rainProb: 65,
  humidity: 78
};

export const INITIAL_CHAT_GREETING_TELUGU = "నమస్కారం! కిసాన్ మిత్రకు స్వాగతం. మీ పంట ఫోటోను పంపండి లేదా వాయిస్ మెసేజ్ పంపండి.";
export const INITIAL_CHAT_GREETING_ENGLISH = "Namaskaram! Welcome to Kisaan Mitra. Please send a photo of your crop or a voice note.";

// This is a placeholder for the user to enter their key if env is missing
export const API_KEY_STORAGE_KEY = 'gemini_api_key_custom';