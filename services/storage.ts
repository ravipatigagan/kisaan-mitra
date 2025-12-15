import { ChatMessage, FarmerProfile } from "../types";
import { MOCK_FARMERS } from "../constants";

const CHAT_KEY = 'kisaan_mitra_chats';
const FARMERS_KEY = 'kisaan_mitra_farmers';

export const StorageService = {
  getChats: (): ChatMessage[] => {
    try {
      const stored = localStorage.getItem(CHAT_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Failed to load chats", e);
      return [];
    }
  },

  saveChat: (messages: ChatMessage[]) => {
    try {
      // Strip audioUrl (Blob URL) before saving as it is not persistent
      const toSave = messages.map(msg => {
        const { audioUrl, ...rest } = msg; 
        return rest;
      });
      localStorage.setItem(CHAT_KEY, JSON.stringify(toSave));
    } catch (e) {
      console.error("Storage Quota Exceeded or Error", e);
      // Optional: Implement eviction strategy here if needed
      // For now, we just don't save the latest update if full
    }
  },

  getFarmers: (): FarmerProfile[] => {
    const stored = localStorage.getItem(FARMERS_KEY);
    if (stored) return JSON.parse(stored);
    
    // Initialize with mock data if empty
    localStorage.setItem(FARMERS_KEY, JSON.stringify(MOCK_FARMERS));
    return MOCK_FARMERS;
  },

  updateFarmerStatus: (id: string, status: FarmerProfile['status']) => {
    const farmers = StorageService.getFarmers();
    const updated = farmers.map(f => f.id === id ? { ...f, status } : f);
    localStorage.setItem(FARMERS_KEY, JSON.stringify(updated));
    return updated;
  },

  clear: () => {
    localStorage.removeItem(CHAT_KEY);
    localStorage.removeItem(FARMERS_KEY);
  }
};