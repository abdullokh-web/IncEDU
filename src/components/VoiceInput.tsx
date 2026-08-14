import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Mic, MicOff, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceInputProps {
  onResult: (text: string) => void;
  onPartialResult?: (text: string) => void;
  onStateChange?: (isListening: boolean) => void;
  language?: string;
  className?: string;
  disabled?: boolean;
  size?: 'md' | 'lg';
}

/**
 * VoiceInput Component
 * 
 * Provides a robust speech-to-text interface with automatic language fallback,
 * microphone detection, and comprehensive error handling.
 */
const VoiceInput: React.FC<VoiceInputProps> = ({ 
  onResult, 
  onPartialResult,
  onStateChange,
  language = 'uz-UZ', 
  className = '',
  disabled = false,
  size = 'md'
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [hasMicrophone, setHasMicrophone] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fallbackLevel, setFallbackLevel] = useState(0);
  
  const recognitionRef = useRef<any>(null);
  const isStoppingRef = useRef(false);

  // Notify parent of state changes
  useEffect(() => {
    onStateChange?.(isListening);
  }, [isListening, onStateChange]);

  /**
   * Checks for microphone availability and permissions
   */
  const checkMicrophone = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        setHasMicrophone(false);
        return false;
      }

      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(device => device.kind === 'audioinput');
      
      if (audioInputs.length === 0) {
        setHasMicrophone(false);
        setError('Mikrofon topilmadi. Iltimos, qurilmangizni tekshiring.');
        return false;
      }

      setHasMicrophone(true);
      
      // Request permission to ensure it's granted
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch (permErr: any) {
        if (permErr.name === 'NotAllowedError' || permErr.name === 'PermissionDeniedError') {
          setError('Mikrofon ruxsati berilmagan. Brauzer sozlamalaridan ruxsat bering.');
          return false;
        }
        throw permErr;
      }
    } catch (err: any) {
      console.error('Microphone check error:', err);
      setError('Mikrofonni aniqlashda xatolik yuz berdi.');
      return false;
    }
  }, []);

  // Initial setup and cleanup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
    } else {
      checkMicrophone();
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      }
    };
  }, [checkMicrophone]);

  /**
   * Stops the current speech recognition session
   */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      isStoppingRef.current = true;
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  /**
   * Starts or stops speech recognition with fallback logic
   */
  const toggleListening = useCallback(async (isManualStart = false) => {
    if (isListening) {
      stopListening();
      return;
    }

    // Reset fallback on manual start
    if (isManualStart) {
      setFallbackLevel(0);
      setError(null);
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    // Ensure microphone is available
    const isMicOk = await checkMicrophone();
    if (!isMicOk) return;

    try {
      const recognition = new SpeechRecognition();
      
      // Language fallback chain
      const langs = [language, 'uz', 'ru-RU', 'ru', 'en-US', 'en'];
      const currentLevel = isManualStart ? 0 : fallbackLevel;
      const targetLang = langs[currentLevel] || 'en-US';
      
      recognition.lang = targetLang;
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setIsListening(true);
        isStoppingRef.current = false;
        console.log(`Speech recognition started: ${targetLang}`);
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const result = event.results[i];
          if (result && result[0]) {
            if (result.isFinal) {
              finalTranscript += result[0].transcript;
            } else {
              interimTranscript += result[0].transcript;
            }
          }
        }

        if (finalTranscript) {
          onResult(finalTranscript);
          onPartialResult?.('');
        } else if (interimTranscript) {
          onPartialResult?.(interimTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        const err = event.error;
        const isLanguageNotSupported = err === 'language-not-supported';
        const canFallback = isLanguageNotSupported && currentLevel < langs.length - 1;

        // Don't log expected errors during fallback
        if (err !== 'aborted' && err !== 'no-speech' && !canFallback) {
          console.error(`Speech recognition error (${targetLang}):`, err);
        }

        if (err === 'not-allowed') {
          setError('Mikrofon ruxsati berilmagan. Iltimos, ruxsat bering.');
        } else if (isLanguageNotSupported) {
          if (canFallback) {
            setFallbackLevel(currentLevel + 1);
          } else {
            setError('Sizning brauzeringizda ushbu tillar qo\'llab-quvvatlanmaydi.');
          }
        } else if (err === 'network') {
          setError('Internet ulanishida xatolik. Iltimos, aloqani tekshiring.');
        } else if (err === 'audio-capture') {
          setError('Ovozni yozib olishda xatolik. Mikrofonni tekshiring.');
          setHasMicrophone(false);
        } else if (err === 'service-not-allowed') {
          setError('Ovozli xizmatdan foydalanishga ruxsat yo\'q.');
        } else if (err !== 'aborted' && err !== 'no-speech') {
          setError('Ovozli kiritishda kutilmagan xatolik yuz berdi.');
        }

        // Only stop if we are not falling back
        if (!canFallback) {
          stopListening();
        }
      };

      recognition.onend = () => {
        if (!isStoppingRef.current && !error && fallbackLevel === currentLevel) {
          // If it ended unexpectedly without error, we might want to restart
          // but for now just set state to false
          setIsListening(false);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();

    } catch (err) {
      console.error('Failed to start Speech Recognition:', err);
      setError('Ovozli kiritish xizmatini ishga tushirib bo\'lmadi.');
      setIsListening(false);
    }
  }, [isListening, language, onResult, onPartialResult, fallbackLevel, checkMicrophone, stopListening, error]);

  // Handle automatic fallback trigger
  useEffect(() => {
    if (fallbackLevel > 0 && !isListening && !error) {
      const timer = setTimeout(() => {
        toggleListening(false);
      }, 100); // Small delay to prevent rapid cycles
      return () => clearTimeout(timer);
    }
  }, [fallbackLevel, isListening, error, toggleListening]);

  if (!isSupported) return null;

  return (
    <div className={`relative flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => toggleListening(true)}
        disabled={disabled}
        className={`relative rounded-full transition-all flex items-center justify-center ${
          size === 'lg' ? 'p-6 md:p-8' : 'p-3'
        } ${
          isListening 
            ? 'bg-[#ff4b4b] text-white shadow-[0_0_25px_rgba(255,75,75,0.6)]' 
            : 'bg-[#e0eddb] text-[#22493a] hover:bg-[#cad5c5] hover:scale-105'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}
        title={isListening ? "To'xtatish" : "Ovozli kiritishni boshlash"}
      >
        <AnimatePresence mode="wait">
          {hasMicrophone === false ? (
            <motion.div
              key="mic-none"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              className="text-red-500"
            >
              <MicOff className={size === 'lg' ? "w-10 h-10 md:w-14 md:h-14" : "w-6 h-6"} />
            </motion.div>
          ) : isListening ? (
            <motion.div
              key="mic-on"
              initial={{ scale: 0, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0 }}
            >
              <Mic className={size === 'lg' ? "w-10 h-10 md:w-14 md:h-14" : "w-6 h-6"} />
            </motion.div>
          ) : (
            <motion.div
              key="mic-off"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            >
              <Mic className={size === 'lg' ? "w-10 h-10 md:w-14 md:h-14" : "w-6 h-6"} />
            </motion.div>
          )}
        </AnimatePresence>

        {isListening && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full bg-[#ff4b4b] -z-10"
              animate={{
                scale: [1, 1.8, 1],
                opacity: [0.6, 0, 0.6],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "linear",
              }}
            />
            <motion.div
              className="absolute inset-0 rounded-full bg-[#ff4b4b] -z-10"
              animate={{
                scale: [1, 2.2, 1],
                opacity: [0.4, 0, 0.4],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "linear",
                delay: 0.5
              }}
            />
          </>
        )}
      </button>
      
      <AnimatePresence>
        {error && error !== 'no-speech' && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 bg-white text-red-600 text-[11px] font-bold px-4 py-2 rounded-2xl whitespace-nowrap border-2 border-red-200 shadow-xl flex items-center gap-2 z-50"
          >
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoiceInput;
