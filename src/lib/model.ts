import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { CONFIG } from './config';

/**
 * Single shared Gemini model instance used by every agent in the pipeline.
 * Auth is a Google AI Studio API key (free tier) — set GEMINI_API_KEY.
 */
const google = createGoogleGenerativeAI({ apiKey: CONFIG.geminiApiKey });

export const gemini = google(CONFIG.geminiModel);
