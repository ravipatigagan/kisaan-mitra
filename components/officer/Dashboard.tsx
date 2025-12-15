import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { CloudRain, AlertTriangle, Users, Send, MessageSquare } from 'lucide-react';
import { MOCK_WEATHER } from '../../constants';
import { draftBulkAdvisory } from '../../services/geminiService';
import { StorageService } from '../../services/storage';
import { FarmerProfile, WeatherData } from '../../types';
import { getCurrentWeather } from '../../services/weatherService';

const STATUS_COLORS = {
  Healthy: '#10B981', // green-500
  'At Risk': '#F59E0B', // amber-500
  Critical: '#EF4444'  // red-500
};

export const Dashboard: React.FC = () => {
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [selectedVillage, setSelectedVillage] = useState('All');
  const [draftMessage, setDraftMessage] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [weather, setWeather] = useState<WeatherData>(MOCK_WEATHER);

  useEffect(() => {
    setFarmers(StorageService.getFarmers());

    // Function to fetch real-time weather
    const fetchWeather = async () => {
        try {
            // Guntur Coordinates as a central point for the zone
            const lat = 16.3067;
            const lon = 80.4365;
            const data = await getCurrentWeather(lat, lon);
            setWeather(data);
            console.log("Weather updated at", new Date().toLocaleTimeString());
        } catch (error) {
            console.error("Failed to fetch weather update", error);
        }
    };

    // Initial fetch
    fetchWeather();

    // Poll every 30 minutes (30 * 60 * 1000 milliseconds)
    const intervalId = setInterval(fetchWeather, 30 * 60 * 1000);

    // Cleanup interval on unmount
    return () => clearInterval(intervalId);
  }, []);

  // Aggregated Data
  const filteredFarmers = selectedVillage === 'All' 
    ? farmers 
    : farmers.filter(f => f.village === selectedVillage);

  const statusCounts = [
    { name: 'Healthy', value: filteredFarmers.filter(f => f.status === 'Healthy').length },
    { name: 'At Risk', value: filteredFarmers.filter(f => f.status === 'At Risk').length },
    { name: 'Critical', value: filteredFarmers.filter(f => f.status === 'Critical').length },
  ];

  // Determine Weather Risk Level dynamically
  let weatherRisk = "Low";
  let weatherRiskColor = "text-green-600";
  let weatherRiskBg = "bg-green-100";

  if (weather.rainProb > 60 || weather.temp > 40) {
      weatherRisk = "High";
      weatherRiskColor = "text-red-600";
      weatherRiskBg = "bg-red-100";
  } else if (weather.rainProb > 30 || weather.temp > 35) {
      weatherRisk = "Moderate";
      weatherRiskColor = "text-amber-600";
      weatherRiskBg = "bg-amber-100";
  }

  const handleGenerateBulk = async () => {
    setIsDrafting(true);
    try {
        const promptText = `High risk alert: ${weatherRisk} risk due to ${weather.rainProb}% rain chance and ${weather.temp}°C temp.`;
        const msg = await draftBulkAdvisory(promptText, selectedVillage);
        setDraftMessage(msg);
    } catch (e) {
        setDraftMessage("Error generating draft.");
    } finally {
        setIsDrafting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 overflow-y-auto">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-bold text-gray-900">FPO Command Center</h1>
          <p className="text-sm text-gray-600">Guntur District Zone 4</p>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-800 rounded-full border border-blue-200">
                <CloudRain size={16} />
                <span className="text-sm font-medium">{weather.temp}°C, {weather.condition}</span>
            </div>
            <select 
                className="bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-green-500 outline-none"
                value={selectedVillage}
                onChange={(e) => setSelectedVillage(e.target.value)}
            >
                <option value="All">All Villages</option>
                <option value="Ramapuram">Ramapuram</option>
                <option value="Guntur Rural">Guntur Rural</option>
                <option value="Tenali">Tenali</option>
            </select>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* KPI Cards */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
             <div className="bg-white p-5 rounded-xl shadow-md border border-gray-200">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-gray-600 text-sm font-medium">Total Farmers</p>
                        <h3 className="text-2xl font-bold text-gray-900 mt-1">{filteredFarmers.length}</h3>
                    </div>
                    <div className="p-2 bg-green-100 text-green-700 rounded-lg">
                        <Users size={20} />
                    </div>
                </div>
             </div>
             <div className="bg-white p-5 rounded-xl shadow-md border border-gray-200">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-gray-600 text-sm font-medium">Critical Alerts</p>
                        <h3 className="text-2xl font-bold text-red-600 mt-1">
                            {filteredFarmers.filter(f => f.status === 'Critical').length}
                        </h3>
                    </div>
                    <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                        <AlertTriangle size={20} />
                    </div>
                </div>
             </div>
             <div className="bg-white p-5 rounded-xl shadow-md border border-gray-200">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-gray-600 text-sm font-medium">Weather Risk</p>
                        <h3 className={`text-2xl font-bold mt-1 ${weatherRiskColor}`}>{weatherRisk}</h3>
                    </div>
                    <div className={`p-2 rounded-lg ${weatherRiskBg} ${weatherRiskColor}`}>
                        <CloudRain size={20} />
                    </div>
                </div>
                <div className="mt-2 text-xs text-gray-500">
                    Rain Prob: {weather.rainProb}% | Humidity: {weather.humidity}%
                </div>
             </div>
        </div>

        {/* Charts */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md border border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Crop Health Overview</h2>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusCounts} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" stroke="#374151" />
                        <YAxis dataKey="name" type="category" width={100} stroke="#374151" />
                        <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                        <Bar dataKey="value" fill="#8884d8" radius={[0, 4, 4, 0]}>
                            {statusCounts.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name as keyof typeof STATUS_COLORS]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Bulk Action */}
        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 flex flex-col">
             <h2 className="text-lg font-bold text-gray-900 mb-4">Bulk Advisory</h2>
             <div className="flex-1 flex flex-col gap-3">
                <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-900 border border-blue-200">
                    Suggestion: {weather.rainProb}% chance of rain. 
                    {weather.rainProb > 50 ? " Advise pausing irrigation." : " Ensure adequate irrigation."}
                </div>
                <button 
                    onClick={handleGenerateBulk}
                    className="flex items-center justify-center gap-2 w-full py-2 bg-indigo-50 text-indigo-700 font-medium rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100"
                >
                    <MessageSquare size={16} />
                    {isDrafting ? "Generating AI Draft..." : "Generate AI Draft"}
                </button>
                <textarea 
                    className="w-full flex-1 border border-gray-300 rounded-lg p-3 text-sm text-gray-900 focus:ring-2 focus:ring-green-500 outline-none resize-none bg-white placeholder-gray-500"
                    placeholder="Enter message here..."
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                />
                <button className="w-full py-2.5 bg-green-700 text-white font-bold rounded-lg hover:bg-green-800 transition-colors flex items-center justify-center gap-2 shadow-sm">
                    <Send size={18} />
                    Broadcast to {filteredFarmers.length} Farmers
                </button>
             </div>
        </div>

        {/* Farmer Table */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Member Status</h2>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-700 uppercase font-semibold">
                        <tr>
                            <th className="px-6 py-3">Farmer</th>
                            <th className="px-6 py-3">Village</th>
                            <th className="px-6 py-3">Crop</th>
                            <th className="px-6 py-3">Soil Moisture</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredFarmers.map((farmer) => (
                            <tr key={farmer.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-3 font-medium text-gray-900">{farmer.name}</td>
                                <td className="px-6 py-3 text-gray-600">{farmer.village}</td>
                                <td className="px-6 py-3 text-gray-600">{farmer.crop}</td>
                                <td className="px-6 py-3">
                                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${
                                        farmer.soilMoisture === 'Low' ? 'bg-red-50 text-red-800 border-red-200' : 
                                        farmer.soilMoisture === 'High' ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-green-50 text-green-800 border-green-200'
                                    }`}>
                                        {farmer.soilMoisture}
                                    </span>
                                </td>
                                <td className="px-6 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2.5 h-2.5 rounded-full`} style={{ backgroundColor: STATUS_COLORS[farmer.status] }}></div>
                                        <span className="text-gray-900 font-medium">{farmer.status}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-3">
                                    <button className="text-indigo-600 hover:text-indigo-800 font-semibold text-xs uppercase tracking-wide">View History</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>

      </main>
    </div>
  );
};