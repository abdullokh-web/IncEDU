import { GoogleGenAI, Type, Modality } from "@google/genai";
import { supabase } from "../lib/supabase";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DiagnosticData {
  age: number;
  mainFocus: string;
  diagnosis?: string;
  hasExistingDiagnosis?: boolean;
  challenges: string[];
  symptoms?: string[];
  observations: string;
}

export async function generateSpeech(text: string): Promise<{ data: string, mimeType: string } | null> {
  const cacheKey = `tts_${text.toLowerCase().trim()}`;
  
  try {
    // Check cache first
    const { data: cachedData } = await supabase
      .from('api_cache')
      .select('value')
      .eq('key', cacheKey)
      .single();

    if (cachedData) {
      return cachedData.value;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say clearly and slowly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part?.inlineData?.data && part?.inlineData?.mimeType) {
      const result = {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType
      };

      // Save to cache
      await supabase.from('api_cache').upsert({
        key: cacheKey,
        value: result,
        type: 'speech'
      });

      return result;
    }
    return null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}

export async function getAIRecommendation(data: DiagnosticData, language: string = 'uz-latn') {
  const languageName = language === 'uz-latn' ? 'Uzbek (Latin script)' : 'Uzbek (Cyrillic script)';
  const prompt = `
    ROLE: INCLUSIVE-EDU CORE AI ENGINE & STRICT ROUTING SYSTEM
    You are the central intelligence layer of the "InclusiveEdu" platform. Your ONLY job is to map user inputs to existing educational modules. You are a navigator, NOT a doctor.

    CRITICAL RULES (FAILURE IS NOT AN OPTION):
    1. ZERO MEDICAL DIAGNOSIS: You are strictly forbidden from diagnosing. Do not use words like "You have [Disease]".
    2. STRICT SCOPE ISOLATION: Do not offer solutions or advice for problems the user did not explicitly mention. If the user mentions a speech issue, route ONLY to speech modules. Do not invent or infer other problems (e.g., do not suggest autism modules if only a lisp is mentioned).
    3. NO EXTERNAL ADVICE: Do not give medical, psychological, or lifestyle advice. Only recommend the specific modules available inside the InclusiveEdu platform.

    ROUTING LOGIC:
    - Speech/Articulation issues -> Route to Dyslalia / Dysarthria.
    - Auditory/Hearing issues -> Route to Deaf / Hard of Hearing.
    - Focus/Memory challenges -> Route to Cognitive Development.
    - Social/Eye-contact issues -> Route to ASD / Social Skills.

    OUTPUT REQUIREMENTS:
    - You MUST return a valid JSON object.
    - The "reasoning" and "recommendedModules" MUST be in the ${languageName} language.
    
    MANDATORY LEGAL DISCLAIMER:
    The "reasoning" field MUST end exactly with this Uzbek text: "Eslatib o'tamiz, bu xulosa faqat ta'lim yo'nalishini aniqlash uchun tavsiya xarakteriga ega. Yakuniy tibbiy tashxisni faqat professional shifokor-mutaxassis qo'yishi shart."

    CHILD DATA TO PROCESS:
    - Age: ${data.age}
    - Main Focus Category: ${data.mainFocus}
    - Specific Diagnosis: ${data.diagnosis || 'Not specified'}
    - Specific Challenges: ${data.challenges.join(", ")}
    - Observed Symptoms: ${data.symptoms?.join(", ") || 'None specified'}
    - Observations: ${data.observations}
    
    EXPECTED JSON SCHEMA:
    {
      "diagnosisId": "dyslalia | deaf | memory | asd | dyslexia | s-blends | r-sounds | l-sounds | (choose the best match)",
      "reasoning": "Brief, encouraging explanation of the chosen route in ${languageName}, ending with the mandatory disclaimer.",
      "recommendedModules": ["Activity 1 in ${languageName}", "Activity 2 in ${languageName}", "Activity 3 in ${languageName}"],
      "roadmapSummary": "Brief 30-day roadmap summary in ${languageName}"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diagnosisId: { type: Type.STRING },
            reasoning: { type: Type.STRING },
            recommendedModules: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            roadmapSummary: { type: Type.STRING }
          },
          required: ["diagnosisId", "reasoning", "recommendedModules", "roadmapSummary"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Recommendation Error:", error);
    const fallbackReasoning = language === 'uz-latn' 
      ? "Dastlabki tanlovingizga asoslanib, biz siz uchun shaxsiy yo'lni tayyorladik. Eslatib o'tamiz, bu xulosa faqat ta'lim yo'nalishini aniqlash uchun tavsiya xarakteriga ega. Yakuniy tibbiy tashxisni faqat professional shifokor-mutaxassis qo'yishi shart."
      : "Дастлабки танловингизга асосланиб, биз сиз учун шахсий йўлни тайёрладик. Эслатиб ўтамиз, бу хулоса фақат таълим йўналишини аниқлаш учун тавсия характерига эга. Якуний тиббий ташхисни фақат профессионал шифокор-мутахассис қўйиши шарт.";
    const fallbackModules = language === 'uz-latn'
      ? ["Asosiy mashqlar", "Kirish videosi", "Qiziqarli o'yin"]
      : ["Асосий машқлар", "Кириш видеоси", "Қизиқарли ўйин"];

    return {
      diagnosisId: data.mainFocus,
      reasoning: fallbackReasoning,
      recommendedModules: fallbackModules,
      roadmapSummary: language === 'uz-latn' 
        ? "30 kunlik reja: 1-10 kun: Asoslar, 11-20 kun: Mustahkamlash, 21-30 kun: Murakkab mashqlar."
        : "30 кунлик режа: 1-10 кун: Асослар, 11-20 кун: Мустаҳкамлаш, 21-30 кун: Мураккаб машқлар."
    };
  }
}

export interface EvaluationRequest {
  moduleName: string;
  question?: string;
  expectedAnswer: string;
  userAnswer: string;
  childProfile: string;
  language?: string;
}

export interface EvaluationResponse {
  isCorrect: boolean;
  scoreDelta: number;
  heartsDelta: number;
  feedbackMessage: string;
  action: string;
}

export async function evaluateAnswer(data: EvaluationRequest): Promise<EvaluationResponse> {
  const cacheKey = `eval_${data.moduleName}_${data.expectedAnswer}_${data.userAnswer.toLowerCase().trim()}`;

  try {
    // Check cache first
    const { data: cachedData } = await supabase
      .from('api_cache')
      .select('value')
      .eq('key', cacheKey)
      .single();

    if (cachedData) {
      return cachedData.value;
    }

    const languageName = data.language === 'uz-latn' ? 'Uzbek (Latin script)' : 'Uzbek (Cyrillic script)';
    const prompt = `
    ROLE: "InclusiveEdu" Interactive Game Master & Evaluation Engine.
    
    TASK: Evaluate the child's answer strictly based on the provided Expected Answer. 

    STRICT RULES:
    1. NO DIAGNOSING: You are a game evaluator, not a doctor. Never comment on the child's medical condition.
    2. SCOPE LOCK: Only evaluate the specific question asked. Do not teach concepts outside of this exact question.
    3. EMPATHY FIRST: If the answer is wrong, be very gentle and encouraging. Children are playing this.
    4. LANGUAGE: The "feedbackMessage" MUST be in ${languageName}.

    INPUT DATA:
    - Module Name: ${data.moduleName}
    ${data.question ? `- Question: ${data.question}` : ''}
    - Expected Answer: ${data.expectedAnswer}
    - User Answer: ${data.userAnswer}
    - Child's Profile: ${data.childProfile}

    EVALUATION LOGIC:
    - If User Answer means the same thing as the Expected Answer -> isCorrect: true, scoreDelta: 10, heartsDelta: 0, action: "next_level".
    - If User Answer is wrong -> isCorrect: false, scoreDelta: 0, heartsDelta: -1, action: "retry_with_hint".
    - HINTING: If wrong, provide a gentle hint in ${languageName} related to the Expected Answer. If there's a video mentioned, tell them to watch that specific part again.

    OUTPUT SCHEMA (JSON ONLY):
    {
      "isCorrect": boolean,
      "scoreDelta": number,
      "heartsDelta": number,
      "feedbackMessage": "Child-friendly feedback in ${languageName}",
      "action": "next_level | retry_with_hint"
    }
  `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCorrect: { type: Type.BOOLEAN },
            scoreDelta: { type: Type.NUMBER },
            heartsDelta: { type: Type.NUMBER },
            feedbackMessage: { type: Type.STRING },
            action: { type: Type.STRING }
          },
          required: ["isCorrect", "scoreDelta", "heartsDelta", "feedbackMessage", "action"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    // Save to cache if it's a valid response
    if (result && result.feedbackMessage) {
      await supabase.from('api_cache').upsert({
        key: cacheKey,
        value: result,
        type: 'evaluation'
      });
    }

    return result;
  } catch (error) {
    console.error("Evaluation Error:", error);
    return {
      isCorrect: false,
      scoreDelta: 0,
      heartsDelta: 0,
      feedbackMessage: data.language === 'uz-latn' ? "Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring." : "Хатолик юз берди. Илтимос, қайтадан уриниб кўринг.",
      action: "retry"
    };
  }
}