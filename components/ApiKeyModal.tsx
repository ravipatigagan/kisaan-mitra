import React, { useState, useEffect } from 'react';
import { API_KEY_STORAGE_KEY } from '../constants';

const ApiKeyModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [key, setKey] = useState('');

  useEffect(() => {
    if (!process.env.API_KEY && !localStorage.getItem(API_KEY_STORAGE_KEY)) {
      setIsOpen(true);
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem(API_KEY_STORAGE_KEY, key);
    setIsOpen(false);
    window.location.reload();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
        <h2 className="text-xl font-bold mb-4 text-green-800">Setup Gemini API</h2>
        <p className="mb-4 text-gray-600 text-sm">
          To run Kisaan Mitra, please enter your Google Gemini API Key.
          This is stored locally in your browser.
        </p>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Enter API Key"
          className="w-full border p-3 rounded-lg mb-4 focus:ring-2 focus:ring-green-500 outline-none"
        />
        <button
          onClick={handleSave}
          disabled={!key}
          className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
        >
          Start Application
        </button>
      </div>
    </div>
  );
};

export default ApiKeyModal;