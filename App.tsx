import React, { useState, useEffect } from 'react';
import { UserRole } from './types';
import { ChatInterface } from './components/farmer/ChatInterface';
import { Dashboard } from './components/officer/Dashboard';
import { Smartphone, LayoutDashboard, WifiOff } from 'lucide-react';
import ApiKeyModal from './components/ApiKeyModal';

const App: React.FC = () => {
  const [role, setRole] = useState<UserRole>(UserRole.FARMER);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="h-full flex flex-col">
      <ApiKeyModal />
      
      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-red-500 text-white text-center py-1 text-xs font-bold flex items-center justify-center gap-2 z-[60]">
            <WifiOff size={12} />
            Offline Mode: Some features may be unavailable.
        </div>
      )}

      {/* Role Switcher (For Demo purposes) */}
      <div className="bg-gray-900 text-white p-2 flex justify-between items-center z-50 shadow-md">
        <div className="text-sm font-semibold opacity-80 pl-2">Kisaan Mitra Demo</div>
        <div className="flex gap-2">
            <button 
                onClick={() => setRole(UserRole.FARMER)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    role === UserRole.FARMER ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
            >
                <Smartphone size={14} />
                Farmer App
            </button>
            <button 
                onClick={() => setRole(UserRole.OFFICER)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    role === UserRole.OFFICER ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
            >
                <LayoutDashboard size={14} />
                Officer Dashboard
            </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden bg-gray-200">
        {role === UserRole.FARMER ? (
            // Centered Mobile View Container
            <div className="h-full w-full flex items-center justify-center">
                <div className="h-full w-full md:max-w-md md:h-[95%] md:rounded-3xl md:border-8 md:border-gray-800 md:shadow-2xl overflow-hidden bg-white">
                    <ChatInterface />
                </div>
            </div>
        ) : (
            <Dashboard />
        )}
      </div>
    </div>
  );
};

export default App;