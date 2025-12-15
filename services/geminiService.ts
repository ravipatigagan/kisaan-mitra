import { GoogleGenAI, Modality, Type } from "@google/genai";
import { AdvisoryResponse, WeatherData } from "../types";
import { API_KEY_STORAGE_KEY } from "../constants";
import { getAgronomyContext } from "./agronomyRules";

const getApiKey = () => {
  const stored = localStorage.getItem(API_KEY_STORAGE_KEY);
  return process.env.API_KEY || stored || '';
};

/**
 * 1. Vision Pipeline (Simulating YOLOv8)
 * Identifies Crop, Stage, and visual Stress.
 */
async function analyzeImage(ai: GoogleGenAI, imageBase64: string): Promise<{ crop: string, stage: string, issues: string }> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
        { text: "Analyze this agricultural image. Identify the Crop, Growth Stage, and any visual Issues (pests/disease/water stress). Return strictly JSON: { \"crop\": \"...\", \"stage\": \"...\", \"issues\": \"...\" }" }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
         type: Type.OBJECT,
         properties: {
            crop: { type: Type.STRING },
            stage: { type: Type.STRING },
            issues: { type: Type.STRING }
         }
      }
    }
  });
  
  return JSON.parse(response.text || '{"crop": "Unknown", "stage": "Unknown", "issues": "None"}');
}

/**
 * Main Advisory Pipeline
 */
export async function generateAdvisory(
  imageBase64: string | null,
  audioBase64: string | null,
  userQuery: string,
  weather: WeatherData,
  audioMimeType: string = 'audio/wav'
): Promise<AdvisoryResponse> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });
  
  let detectedContext = "";
  let crop = "Paddy"; // default
  let stage = "Vegetative";

  // Step 1: Run Vision Pipeline if image exists
  if (imageBase64) {
    try {
      const visionResult = await analyzeImage(ai, imageBase64);
      crop = visionResult.crop;
      stage = visionResult.stage;
      detectedContext = `VISUAL FINDINGS (YOLO-simulated): Crop: ${crop}, Stage: ${stage}, Issues: ${visionResult.issues}.`;
    } catch (e) {
      console.error("Vision pipeline failed", e);
    }
  }

  // Step 2: Retrieve Agronomy Rules
  const agronomyContext = getAgronomyContext(crop, stage);

  // Step 3: Construct System Prompt
  const weatherContext = `
    Current Weather: ${weather.condition}, Temp: ${weather.temp}C, 
    Rain Probability: ${weather.rainProb}%, Humidity: ${weather.humidity}%.
  `;

  const systemInstruction = `
    You are Kisaan Mitra, an AI expert for farmers.
    
    INPUT CONTEXT:
    1. Weather: ${weatherContext}
    2. Visual Analysis: ${detectedContext}
    3. User Query/Audio: ${audioBase64 ? '(Audio Provided)' : userQuery}
    
    ${agronomyContext}
    
    TASK:
    Provide a specific, actionable advisory in Telugu (with English translation).
    - If visual issues are found (e.g., pests), prioritize that solution.
    - If rain is high (>50%), warn against irrigation/spraying.
    - Follow the Agronomy Rules for fertilizer/chemicals.
    - Be precise and accurate.
    
    OUTPUT FORMAT (JSON):
    {
      "teluguText": "Short conversational advice in Telugu.",
      "englishText": "English translation.",
      "riskLevel": "Low" | "Medium" | "High",
      "actions": ["Action 1", "Action 2"]
    }
  `;

  const parts: any[] = [];
  if (imageBase64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: imageBase64 } });
  if (audioBase64) parts.push({ inlineData: { mimeType: audioMimeType, data: audioBase64 } });
  parts.push({ text: `User Query: "${userQuery}". Generate advisory.` });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            teluguText: { type: Type.STRING },
            englishText: { type: Type.STRING },
            riskLevel: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
            actions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["teluguText", "englishText", "riskLevel", "actions"]
        }
      }
    });

    const text = response.text || "{}";
    return JSON.parse(text) as AdvisoryResponse;
  } catch (error) {
    console.error("Advisory Generation Error:", error);
    throw error;
  }
}

/**
 * Generates Telugu speech from text using Gemini TTS.
 */
export async function generateSpeech(text: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) return "";

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || "";
  } catch (error) {
    console.error("TTS Error:", error);
    return "";
  }
}

/**
 * Helper for FPO Dashboard to draft bulk messages
 */
export async function draftBulkAdvisory(riskType: string, village: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) return "API Key missing";
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Draft a short, urgent WhatsApp message in Telugu for farmers in ${village} regarding ${riskType}. Keep it under 40 words.`,
  });
  return response.text || "";
}