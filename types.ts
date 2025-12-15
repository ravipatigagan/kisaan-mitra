export enum UserRole {
  FARMER = 'FARMER',
  OFFICER = 'OFFICER'
}

export enum MessageSender {
  USER = 'USER',
  BOT = 'BOT'
}

export interface ChatMessage {
  id: string;
  sender: MessageSender;
  text: string;
  image?: string; // base64
  audioUrl?: string; // blob url (runtime only, not stored permanently)
  audioBase64?: string; // base64 data for persistence
  audioMimeType?: string; // mime type for audio reconstruction
  timestamp: Date;
  isAdvisory?: boolean;
}

export interface FarmerProfile {
  id: string;
  name: string;
  village: string;
  crop: string;
  phone: string;
  status: 'Healthy' | 'At Risk' | 'Critical';
  lastAdvisoryDate: string;
  soilMoisture: 'Low' | 'Medium' | 'High';
}

export interface WeatherData {
  temp: number;
  condition: string;
  rainProb: number;
  humidity: number;
}

export interface AdvisoryResponse {
  teluguText: string;
  englishText: string;
  audioBase64?: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  actions: string[];
}