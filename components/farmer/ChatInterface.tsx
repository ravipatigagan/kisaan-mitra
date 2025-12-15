import React, { useState, useRef, useEffect } from 'react';
import { Camera, Mic, Send, Loader2, QrCode, StopCircle, MoreVertical, Phone, Video, X, Zap } from 'lucide-react';
import { ChatMessage, MessageSender, WeatherData } from '../../types';
import { generateAdvisory, generateSpeech } from '../../services/geminiService';
import { getCurrentWeather } from '../../services/weatherService';
import { processGeminiAudio, base64ToBlobUrl } from '../../utils/audio';
import { INITIAL_CHAT_GREETING_TELUGU, MOCK_WEATHER } from '../../constants';
import { AudioPlayer } from './AudioPlayer';
import { StorageService } from '../../services/storage';

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [weather, setWeather] = useState<WeatherData>(MOCK_WEATHER);
  const [locationName, setLocationName] = useState('Locating...');
  const [showQrScanner, setShowQrScanner] = useState(false);
  
  // Camera State
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Initialize from Storage with Audio Rehydration
  useEffect(() => {
    const initializeChat = async () => {
      const stored = StorageService.getChats();
      
      if (stored.length > 0) {
        // Rehydrate audio URLs from base64 data
        const hydratedMessages = await Promise.all(stored.map(async (msg) => {
          if (msg.audioBase64 && !msg.audioUrl) {
            // Need to reconstruct the blob URL
            let url = '';
            // Detect if it is Gemini TTS (likely PCM/WAV logic needed) or User Audio
            if (msg.sender === MessageSender.BOT || msg.audioMimeType === 'audio/pcm') {
               url = await processGeminiAudio(msg.audioBase64);
            } else if (msg.audioMimeType) {
               url = base64ToBlobUrl(msg.audioBase64, msg.audioMimeType);
            }
            return { ...msg, audioUrl: url };
          }
          return msg;
        }));
        setMessages(hydratedMessages);
      } else {
        const initial: ChatMessage = {
          id: '1',
          sender: MessageSender.BOT,
          text: INITIAL_CHAT_GREETING_TELUGU,
          timestamp: new Date()
        };
        setMessages([initial]);
        StorageService.saveChat([initial]);
      }
    };

    initializeChat();
  }, []);

  // Save on update
  useEffect(() => {
    if (messages.length > 0) {
        StorageService.saveChat(messages);
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initial Weather & Location Fetch
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const weatherData = await getCurrentWeather(latitude, longitude);
        setWeather(weatherData);
        setLocationName(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
      }, (err) => {
        console.warn("Location access denied", err);
        setLocationName("Ramapuram (Default)");
      });
    }
  }, []);

  // Effect to attach camera stream to video element
  useEffect(() => {
    if (showCamera && videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [showCamera, cameraStream]);

  const handleSend = async (text: string, imageBase64: string | null = null, audioBase64: string | null = null, audioMimeType: string = 'audio/wav') => {
    if ((!text.trim() && !imageBase64 && !audioBase64)) return;

    if (!navigator.onLine) {
        const offlineMsg: ChatMessage = {
            id: Date.now().toString(),
            sender: MessageSender.BOT,
            text: "⚠️ You are offline. Please connect to the internet to get advice.",
            timestamp: new Date()
        };
        setMessages(prev => [...prev, offlineMsg]);
        return;
    }

    // Generate User Message
    let userAudioUrl = undefined;
    if (audioBase64 && audioMimeType) {
        userAudioUrl = base64ToBlobUrl(audioBase64, audioMimeType);
    }

    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: MessageSender.USER,
      text: text || (audioBase64 ? "🎤 Voice Note" : ""),
      image: imageBase64 || undefined,
      audioBase64: audioBase64 || undefined,
      audioMimeType: audioBase64 ? audioMimeType : undefined,
      audioUrl: userAudioUrl,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const advisory = await generateAdvisory(
        imageBase64, 
        audioBase64,
        text || "Analyze this input", 
        weather,
        audioMimeType
      );

      let botAudioUrl = undefined;
      let botAudioBase64 = undefined;
      
      const ttsAudioBase64 = await generateSpeech(advisory.teluguText);
      if (ttsAudioBase64) {
        botAudioBase64 = ttsAudioBase64;
        botAudioUrl = await processGeminiAudio(ttsAudioBase64);
      }

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: MessageSender.BOT,
        text: `${advisory.teluguText}\n\n🇬🇧: ${advisory.englishText}`,
        timestamp: new Date(),
        isAdvisory: true,
        audioUrl: botAudioUrl,
        audioBase64: botAudioBase64,
        audioMimeType: botAudioBase64 ? 'audio/pcm' : undefined
      };

      setMessages(prev => [...prev, botMsg]);

    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
        id: Date.now().toString(),
        sender: MessageSender.BOT,
        text: "Sorry, I couldn't process that. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Real-time Camera Logic ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setCameraStream(stream);
      setShowCamera(true);
    } catch (err) {
      console.error("Camera access denied or unavailable", err);
      // Fallback to file picker if camera fails (e.g. permission denied)
      fileInputRef.current?.click();
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        // Get Base64
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1];
        
        stopCamera();
        handleSend("Please analyze this crop photo.", base64);
      }
    }
  };

  // --- File Upload Fallback ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const cleanBase64 = base64String.split(',')[1];
        handleSend("Please analyze this photo.", cleanBase64);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Audio Recording Logic ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Determine supported mime type
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        // Create blob with correct mime type
        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            // Send audio with correct mime type logic
            // Gemini handles audio/webm, audio/mp3, audio/wav, audio/mp4 (AAC)
            // Strip codecs parameter for cleaner API usage if needed, but Gemini usually handles it.
            // We pass the base MIME type to our service.
            const apiMimeType = audioBlob.type.split(';')[0]; // e.g. "audio/webm"
            handleSend("", null, base64, apiMimeType);
            stream.getTracks().forEach(track => track.stop());
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleQrScan = () => {
    setShowQrScanner(true);
    setTimeout(() => {
        setShowQrScanner(false);
        const scanMsg: ChatMessage = {
            id: Date.now().toString(),
            sender: MessageSender.BOT,
            text: "✅ QR Code Scanned! You are now connected to 'Ramapuram Farmers Group'.",
            timestamp: new Date()
        };
        setMessages(prev => [...prev, scanMsg]);
        setLocationName("Ramapuram (Verified)");
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#E5DDD5] relative font-sans">
      
      {/* Camera Modal */}
      {showCamera && (
        <div className="absolute inset-0 z-50 bg-black flex flex-col">
          <div className="flex justify-between items-center p-4">
             <span className="text-white font-medium">Capture Photo</span>
             <button onClick={stopCamera} className="p-2 bg-gray-800 rounded-full text-white">
               <X size={24} />
             </button>
          </div>
          <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden">
             <video 
               ref={videoRef} 
               autoPlay 
               playsInline 
               className="w-full h-full object-cover"
             />
          </div>
          <div className="p-6 bg-black flex justify-center pb-12">
             <button 
               onClick={capturePhoto} 
               className="w-20 h-20 bg-white rounded-full border-4 border-gray-300 shadow-lg active:scale-95 transition-transform"
             />
          </div>
        </div>
      )}

      {showQrScanner && (
          <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center text-white">
              <div className="w-64 h-64 border-4 border-green-500 rounded-lg relative flex items-center justify-center animate-pulse">
                  <div className="w-full h-1 bg-red-500 absolute top-1/2"></div>
              </div>
              <p className="mt-4 font-bold">Scanning RBK Code...</p>
          </div>
      )}

      {/* WhatsApp Header */}
      <div className="bg-[#008069] text-white px-4 py-2 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                 <img src="https://api.dicebear.com/9.x/bottts-neutral/svg?seed=kisaan" alt="bot" className="w-full h-full" />
            </div>
            <div>
                <h1 className="font-bold text-base leading-none">Kisaan Mitra AI</h1>
                <span className="text-[11px] opacity-90 truncate max-w-[150px] inline-block">
                    {weather.temp}°C {weather.condition} • {navigator.onLine ? 'Online' : 'Offline'}
                </span>
            </div>
        </div>
        <div className="flex gap-4">
            <button onClick={handleQrScan}><QrCode size={20} /></button>
            <Video size={20} />
            <Phone size={20} />
            <MoreVertical size={20} />
        </div>
      </div>

      {/* Chat Background Pattern Simulation */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 pb-20 scrollbar-hide bg-[#efeae2]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === MessageSender.USER ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] relative text-sm ${
                msg.sender === MessageSender.USER
                  ? 'bg-[#d9fdd3] text-gray-900 rounded-tr-none' 
                  : 'bg-white text-gray-900 rounded-tl-none' 
              }`}
            >
              {msg.image && (
                <div className="mb-2 rounded overflow-hidden">
                  <img 
                    src={`data:image/jpeg;base64,${msg.image}`} 
                    alt="Upload" 
                    className="w-full object-cover max-h-64" 
                  />
                </div>
              )}
              
              <div className="whitespace-pre-wrap leading-relaxed text-gray-800">
                {msg.text}
              </div>

              {msg.audioUrl && (
                <AudioPlayer src={msg.audioUrl} />
              )}
              
              <div className="text-[10px] text-gray-500 text-right mt-1 flex items-center justify-end gap-1">
                <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {msg.sender === MessageSender.USER && <span>✓✓</span>}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
               <div className="bg-white rounded-lg p-3 rounded-tl-none shadow-sm flex items-center gap-2">
                 <Loader2 className="animate-spin text-[#008069]" size={16} />
                 <span className="text-xs text-gray-500">Analyzing farm data...</span>
               </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - WhatsApp Style */}
      <div className="absolute bottom-0 w-full bg-[#f0f2f5] px-2 py-2 flex items-center gap-2 z-20">
        <input 
          type="file" 
          accept="image/*" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleImageUpload} 
        />
        
        <button 
          onClick={startCamera}
          className="p-2 text-gray-500 hover:bg-gray-200 rounded-full transition-colors"
        >
          <Camera size={24} />
        </button>

        <div className="flex-1 bg-white rounded-full px-4 py-2.5 flex items-center shadow-sm">
            <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Message"
                className="flex-1 outline-none text-base text-gray-800 placeholder-gray-500 bg-transparent"
                onKeyDown={(e) => e.key === 'Enter' && handleSend(inputText)}
            />
        </div>

        {inputText.length > 0 ? (
            <button 
                onClick={() => handleSend(inputText)}
                className="p-3 bg-[#008069] text-white rounded-full hover:bg-[#00a884] transition-all shadow-sm"
            >
                <Send size={20} />
            </button>
        ) : (
            <button 
                onClick={isRecording ? stopRecording : startRecording}
                className={`p-3 rounded-full transition-all shadow-sm ${
                    isRecording 
                    ? 'bg-red-500 text-white animate-pulse' 
                    : 'bg-[#008069] text-white'
                }`}
            >
                {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
            </button>
        )}
      </div>
    </div>
  );
};