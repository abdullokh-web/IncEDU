import React from 'react';
import { motion } from 'motion/react';

interface PronunciationGuideProps {
  sound: 's' | 'r' | 'l' | string;
  isAnimating?: boolean;
  feedback?: 'correct' | 'incorrect' | null;
}

const PronunciationGuide: React.FC<PronunciationGuideProps> = ({ 
  sound, 
  isAnimating = false,
  feedback = null
}) => {
  const soundKey = sound.toLowerCase();

  // Mouth/Tongue positions
  const getTonguePath = () => {
    switch (soundKey) {
      case 's':
        // Tongue tip near upper teeth
        return "M 40 80 Q 60 80 75 45 Q 80 40 85 42";
      case 'r':
        // Tongue tip curled up
        return "M 40 80 Q 60 80 70 60 Q 75 30 65 35";
      case 'l':
        // Tongue tip touching upper ridge
        return "M 40 80 Q 60 80 75 50 Q 80 30 82 32";
      default:
        return "M 40 80 Q 60 80 80 70";
    }
  };

  return (
    <div className={`relative w-32 h-32 md:w-48 md:h-48 bg-white rounded-2xl border-2 overflow-hidden flex items-center justify-center shadow-inner transition-colors duration-300 ${
      feedback === 'correct' ? 'border-green-400 bg-green-50' : 
      feedback === 'incorrect' ? 'border-red-400 bg-red-50' : 
      'border-[#cad5c5]'
    }`}>
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {/* Upper Jaw/Teeth */}
        <path 
          d="M 20 20 Q 50 10 90 20 L 90 35 Q 85 35 80 30 Q 50 25 20 35 Z" 
          fill="#f3f4f6" 
          stroke={feedback === 'incorrect' ? "#ef4444" : "#d1d5db"} 
          strokeWidth={feedback === 'incorrect' ? "1.5" : "1"}
        />
        <rect x="78" y="28" width="8" height="10" rx="2" fill="white" stroke="#d1d5db" strokeWidth="0.5" />
        
        {/* Lower Jaw */}
        <path 
          d="M 20 85 Q 50 95 90 85 L 90 70 Q 85 70 80 75 Q 50 80 20 70 Z" 
          fill="#f3f4f6" 
          stroke="#d1d5db" 
          strokeWidth="1"
        />
        <rect x="78" y="68" width="8" height="10" rx="2" fill="white" stroke="#d1d5db" strokeWidth="0.5" />

        {/* Tongue */}
        <motion.path
          d={getTonguePath()}
          fill="none"
          stroke={feedback === 'incorrect' ? "#ef4444" : "#ff4b4b"}
          strokeWidth={feedback === 'incorrect' ? "10" : "8"}
          strokeLinecap="round"
          animate={feedback === 'incorrect' ? {
            strokeWidth: [10, 14, 10],
            opacity: [1, 0.6, 1],
            x: [0, 2, -2, 0]
          } : isAnimating ? {
            strokeWidth: [8, 10, 8],
            opacity: [1, 0.8, 1],
          } : {}}
          transition={feedback === 'incorrect' ? {
            duration: 0.3,
            repeat: 3
          } : { duration: 0.5, repeat: Infinity }}
        />

        {/* Correct Feedback Glow */}
        {feedback === 'correct' && (
          <motion.circle
            cx="80"
            cy="40"
            r="15"
            fill="rgba(34, 197, 94, 0.2)"
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.5, 0] }}
            transition={{ duration: 0.8 }}
          />
        )}

        {/* Airflow (for S) */}
        {soundKey === 's' && (isAnimating || feedback === 'incorrect') && (
          <motion.path
            d="M 85 45 L 95 45 M 85 48 L 95 48"
            stroke={feedback === 'incorrect' ? "#ef4444" : "#3b82f6"}
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        )}

        {/* Vibration (for R) */}
        {soundKey === 'r' && (isAnimating || feedback === 'incorrect') && (
          <motion.g
            animate={{ x: [0, 2, -2, 0] }}
            transition={{ duration: 0.1, repeat: Infinity }}
          >
            <path d="M 60 30 Q 65 25 70 30" fill="none" stroke={feedback === 'incorrect' ? "#ef4444" : "#ff4b4b"} strokeWidth="1" opacity="0.5" />
            <path d="M 58 35 Q 63 30 68 35" fill="none" stroke={feedback === 'incorrect' ? "#ef4444" : "#ff4b4b"} strokeWidth="1" opacity="0.5" />
          </motion.g>
        )}
      </svg>
      
      <div className={`absolute bottom-2 right-2 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest transition-colors ${
        feedback === 'correct' ? 'bg-green-500' : 
        feedback === 'incorrect' ? 'bg-red-500' : 
        'bg-[#22493a]'
      }`}>
        {soundKey}
      </div>
    </div>
  );
};

export default PronunciationGuide;
