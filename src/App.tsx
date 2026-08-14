import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Gamepad2, 
  BarChart3, 
  Settings, 
  Home, 
  Trophy, 
  User, 
  MessageSquare,
  ChevronRight,
  Play,
  CheckCircle2,
  Brain,
  Ear,
  Speech,
  Users,
  Heart,
  ArrowRight,
  Sparkles,
  Rocket,
  Sun,
  Apple,
  Book,
  HelpCircle,
  X,
  Flame,
  Award,
  Calendar,
  Mic,
  Footprints,
  ArrowUpCircle,
  Star,
  MessageCircle,
  RotateCcw,
  Loader2
} from 'lucide-react';
import { UserRole, UserProfile, Module, DIAGNOSES, Badge, DEFAULT_BADGES } from './types';
import { getAIRecommendation, DiagnosticData, evaluateAnswer, generateSpeech } from './services/geminiService';
import { TRANSLATIONS, Language } from './translations';
import VoiceInput from './components/VoiceInput';
import PronunciationGuide from './components/PronunciationGuide';
import { pcmToWav, playCelebrationSound as playSuccessSound } from './lib/audioUtils';
import { supabase } from './lib/supabase';

// Mock Modules
const getMockModules = (lang: Language): Module[] => {
  const t = TRANSLATIONS[lang];
  const modules: Module[] = [];
  const isLatn = lang === 'uz-latn';

  DIAGNOSES.forEach((diag) => {
    const baseId = diag.id;
    const diagKey = `diagnosis${diag.id.charAt(0).toUpperCase() + diag.id.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase())}`;
    const diagName = (t as any)[diagKey] || diag.name;
    
    // Generate 30 days of content for each diagnosis
    for (let day = 1; day <= 30; day++) {
      const types: Module['type'][] = ['theory', 'video', 'exercise', 'performance', 'game', 'test', 'progress'];
      const type = types[(day - 1) % types.length];
      
      let title = '';
      let content = '';
      let points = 10;
      let expectedAnswer = '';
      let youtubeId: string | undefined = undefined;
      let question: string | undefined = undefined;
      let targetImage: string | undefined = undefined;
      let targetIcon: string | undefined = undefined;
      let sound: string | undefined = undefined;

      switch (type) {
        case 'theory':
          title = isLatn ? `${day}-kun. Nazariy asos: ${diagName}` : `${day}-кун. Назарий асос: ${diagName}`;
          content = isLatn ? `${diagName} haqida chuqurroq ma'lumot.` : `${diagName} ҳақида чуқурроқ маълумот.`;
          points = 10;
          expectedAnswer = isLatn ? "Tushundim" : "Тушундим";
          break;
        case 'video':
          title = isLatn ? `${day}-kun. Videodars: ${diagName}` : `${day}-кун. Видеодарс: ${diagName}`;
          content = isLatn ? `Mutaxassisdan video ko'rsatma.` : `Мутахассисдан видео кўрсатма.`;
          points = 15;
          expectedAnswer = isLatn ? "Disleksiya" : "Дислексия";
          youtubeId = "o_PcDaanIMI";
          question = isLatn 
            ? "Videoda aytilishicha, bola harflarni o'qishga qiynalib, so'zlarni adashtirib yuboradigan holat nima deb ataladi?" 
            : "Видеода айтилишича, бола ҳарфларни ўқишга қийналиб, сўзларни адаштириб юборадиган ҳолат нима деб аталади?";
          break;
        case 'exercise':
          title = isLatn ? `${day}-kun. Mashq: ${diagName}` : `${day}-кун. Машқ: ${diagName}`;
          points = 20;
          
          if (baseId === 's-blends') {
            content = (t as any).exerciseSBlendsInstr;
            const sTargets = [t.targetStop, t.targetStar, t.targetSpin, t.targetSmile, t.targetSnake];
            expectedAnswer = sTargets[(day - 1) % sTargets.length];
            targetIcon = "Speech";
            sound = 's';
          } else if (baseId === 'r-sounds') {
            content = (t as any).exerciseRSoundsInstr;
            const rTargets = [t.targetRaketa, t.targetRangi, t.targetRaqam, t.targetRadio, t.targetRasm];
            expectedAnswer = rTargets[(day - 1) % rTargets.length];
            targetIcon = "Rocket";
            sound = 'r';
          } else if (baseId === 'l-sounds') {
            content = (t as any).exerciseLSoundsInstr;
            const lTargets = [t.targetLola, t.targetLimon, t.targetLochin, t.targetLagan, t.targetLampa];
            expectedAnswer = lTargets[(day - 1) % lTargets.length];
            targetIcon = "Sun";
            sound = 'l';
          } else {
            content = isLatn ? `Kundalik bajarilishi kerak bo'lgan vazifa.` : `Кундалик бажарилиши керак бўлган вазифа.`;
            expectedAnswer = isLatn ? "Bajarildi" : "Бажарилди";
          }
          break;
        case 'performance':
          title = isLatn ? `${day}-kun. Tovush ijrosi: ${diagName}` : `${day}-кун. Товуш ижроси: ${diagName}`;
          content = isLatn ? `Tovushlarni to'g'ri talaffuz qiling.` : `Товушларни тўғри талаффуз қилинг.`;
          points = 20;
          
          if (baseId === 's-blends') {
            expectedAnswer = "Sssss";
            targetIcon = "Speech";
            sound = 's';
          } else if (baseId === 'r-sounds') {
            expectedAnswer = "Rrrrr";
            targetIcon = "Rocket";
            sound = 'r';
          } else if (baseId === 'l-sounds') {
            expectedAnswer = "Lllll";
            targetIcon = "Sun";
            sound = 'l';
          } else {
            const perfItems = [
              { word: isLatn ? "Raketa" : "Ракета", icon: "Rocket" },
              { word: isLatn ? "Quyosh" : "Қуёш", icon: "Sun" },
              { word: isLatn ? "Olma" : "Олма", icon: "Apple" },
              { word: isLatn ? "Kitob" : "Китоб", icon: "Book" },
              { word: isLatn ? "Yulduz" : "Юлдуз", icon: "Star" }
            ];
            const item = perfItems[(day - 1) % perfItems.length];
            expectedAnswer = item.word;
            targetIcon = item.icon;
          }
          break;
        case 'game':
          title = isLatn ? `${day}-kun. O'yin: ${diagName}` : `${day}-кун. Ўйин: ${diagName}`;
          content = isLatn ? `O'yin orqali o'rganish.` : `Ўйин орқали ўрганиш.`;
          points = 25;
          expectedAnswer = isLatn ? "Xursand" : "Хурсанд";
          break;
        case 'test':
          title = isLatn ? `${day}-kun. Test: ${diagName}` : `${day}-кун. Тест: ${diagName}`;
          content = isLatn ? `O'zlashtirilgan bilimlarni tekshiring.` : `Ўзлаштирилган билимларни текширинг.`;
          points = 30;
          expectedAnswer = isLatn ? "To'g'ri" : "Тўғри";
          break;
        case 'progress':
          title = isLatn ? `${day}-kun. Rivojlanish: ${diagName}` : `${day}-кун. Ривожланиш: ${diagName}`;
          content = isLatn ? `Sizning yutuqlaringiz.` : `Сизнинг ютуқларингиз.`;
          points = 5;
          expectedAnswer = isLatn ? "Yaxshi" : "Яхши";
          break;
      }

      modules.push({
        id: `${baseId}-day-${day}`,
        diagnosisId: baseId,
        title,
        type,
        content,
        points,
        completed: false,
        day,
        expectedAnswer,
        youtubeId,
        question,
        targetImage,
        targetIcon,
        sound,
        tasks: day === 1 ? [
          { id: 't1', title: isLatn ? 'Asosiy tushunchalar' : 'Асосий тушунчалар', completed: false, priority: 1 },
          { id: 't2', title: isLatn ? 'Tarixi' : 'Тарихи', completed: false, priority: 3 },
          { id: 't3', title: isLatn ? 'Alomatlari' : 'Аломатлари', completed: false, priority: 2 },
        ] : undefined
      });
    }
  });

  // Set some as completed for initial state
  modules.forEach(m => {
    if (m.day <= 2) m.completed = true;
  });

  return modules;
};

const getDiagnosticQuestions = (t: any, data: Partial<DiagnosticData>) => {
  const questions: { id: number, question: string, options: any[], multiSelect?: boolean }[] = [
    {
      id: 0,
      question: t.diagnosticQuestion0,
      options: [
        { label: t.hasDiagnosis, value: "yes" },
        { label: t.noDiagnosis, value: "no" }
      ],
      multiSelect: false
    },
    { 
      id: 1, 
      question: t.diagnosticQuestion1, 
      options: [
        { label: t.catSpeech, value: "speech" },
        { label: t.catHearing, value: "hearing" }
      ],
      multiSelect: false
    }
  ];

  // Step 2: Sub-diagnosis based on category
  if (data.mainFocus) {
    const subOptions = DIAGNOSES
      .filter(d => d.category === data.mainFocus && !['s-blends', 'r-sounds', 'l-sounds'].includes(d.id))
      .map(d => ({
        label: (t as any)[`diagnosis${d.id.charAt(0).toUpperCase() + d.id.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase())}`] || d.name,
        diagnosis: d.id
      }));

    if (subOptions.length > 0) {
      questions.push({
        id: 2,
        question: t.diagnosticQuestionSub,
        options: subOptions,
        multiSelect: false
      });
    }
  }

  // Step 3: Age
  questions.push({
    id: 3,
    question: t.diagnosticQuestion2,
    options: [
      { label: t.age35, value: 4 },
      { label: t.age68, value: 7 },
      { label: t.age912, value: 11 }
    ],
    multiSelect: false
  });

  // Step 4: Challenges - Only if no existing diagnosis
  if (!data.hasExistingDiagnosis) {
    questions.push({
      id: 4,
      question: t.diagnosticQuestion3,
      options: [
        { label: t.challengePronunciation, value: "pronunciation" },
        { label: t.challengeVocabulary, value: "vocabulary" },
        { label: t.challengeInstructions, value: "instructions" },
        { label: t.challengeSocial, value: "social" }
      ],
      multiSelect: true
    });

    // Step 5: Specific symptoms (Simple phrasing)
    if (data.mainFocus === 'speech') {
      questions.push({
        id: 5,
        question: t.diagnosticQuestion4,
        options: [
          { label: t.symptomSpeechR, value: "r-s-trouble" },
          { label: t.symptomSpeechFast, value: "fast-unclear" },
          { label: t.symptomSpeechRepeat, value: "stuttering" },
          { label: t.symptomSpeechLisp, value: "lisping" }
        ],
        multiSelect: true
      });
    }
  }

  return questions;
};

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all group ${
        active 
          ? 'bg-[#d1f2ba] border-2 border-[#a7c295] text-[#22493a]' 
          : 'hover:bg-[#e0eddb] text-[#777777]'
      }`}
    >
      <div className={`${active ? 'text-[#22493a]' : 'group-hover:text-[#4b4b4b]'}`}>
        {icon}
      </div>
      <span className={`hidden md:block font-black uppercase tracking-wider text-sm ${active ? 'text-[#22493a]' : 'group-hover:text-[#4b4b4b]'}`}>
        {label}
      </span>
    </button>
  );
}

function PathNode({ module, index, onClick, language }: { module: Module, index: number, onClick: () => void, language: Language, key?: string }) {
  const icons = {
    video: <Play className="w-6 h-6" />,
    exercise: <BookOpen className="w-6 h-6" />,
    game: <Gamepad2 className="w-6 h-6" />,
    test: <CheckCircle2 className="w-6 h-6" />,
    theory: <BookOpen className="w-6 h-6" />,
    performance: <Mic className="w-6 h-6" />,
    progress: <BarChart3 className="w-6 h-6" />
  };

  const colors = ['#22493a', '#d1f2ba', '#ffc800', '#ce82ff', '#ff4b4b'];
  const color = colors[index % colors.length];
  
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const offsetValue = isMobile ? '20px' : '40px';
  const offset = index % 2 === 0 ? `translateX(-${offsetValue})` : `translateX(${offsetValue})`;

  return (
    <div className="relative flex flex-col items-center group" style={{ transform: offset }}>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        animate={module.completed ? { 
          scale: [1, 1.1, 1],
          boxShadow: [
            "0 8px 0 0 rgba(0,0,0,0.1)",
            `0 0 20px 5px ${color}44`,
            "0 8px 0 0 rgba(0,0,0,0.1)"
          ]
        } : {}}
        transition={{ 
          duration: 2, 
          repeat: module.completed ? Infinity : 0,
          ease: "easeInOut" 
        }}
        onClick={onClick}
        className={`w-20 h-20 rounded-full flex items-center justify-center text-white shadow-[0_8px_0_0_rgba(0,0,0,0.1)] active:shadow-none active:translate-y-2 transition-all relative z-10 ${
          module.completed ? '' : 'grayscale'
        }`}
        style={{ backgroundColor: color }}
      >
        {(icons as any)[module.type] || <BookOpen className="w-6 h-6" />}
        <div className="absolute -bottom-2 bg-[#22493a] text-white text-[10px] font-black px-3 py-1 rounded-full border-2 border-white shadow-md">
          {module.day}-{language === 'uz-latn' ? 'KUN' : 'КУН'}
        </div>
        {module.completed && (
          <motion.div 
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            className="absolute -top-2 -right-2 bg-white rounded-full p-1 border-2 border-[#22493a] shadow-sm"
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            >
              <CheckCircle2 className="w-4 h-4 text-[#22493a]" />
            </motion.div>
          </motion.div>
        )}
      </motion.button>
      <div className="absolute top-full mt-4 bg-white border-2 border-[#cad5c5] px-4 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none shadow-xl">
        <p className="font-black text-sm text-[#4b4b4b]">{module.title}</p>
      </div>
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string, value: string, color: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-2 md:p-6 rounded-2xl md:rounded-3xl border-2 border-[#cad5c5] flex flex-col items-center text-center shadow-sm">
      <div className="w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center text-white mb-1.5 md:mb-4 shadow-md" style={{ backgroundColor: color }}>
        <div className="scale-75 md:scale-100">{icon}</div>
      </div>
      <p className="text-sm md:text-3xl font-black text-[#4b4b4b] mb-0.5 md:mb-1">{value}</p>
      <p className="text-[8px] md:text-sm font-bold text-[#777777] uppercase tracking-widest leading-tight">{label}</p>
    </div>
  );
}

function ConfirmationModal({ isOpen, onConfirm, onCancel, t }: { isOpen: boolean, onConfirm: () => void, onCancel: () => void, t: any }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-white rounded-[32px] border-4 border-[#cad5c5] p-8 max-w-sm w-full text-center shadow-2xl"
          >
            <div className="w-20 h-20 bg-[#ffdfe0] rounded-full flex items-center justify-center mx-auto mb-6">
              <HelpCircle className="w-12 h-12 text-[#ff4b4b]" />
            </div>
            <h3 className="text-2xl font-black text-[#4b4b4b] mb-4 uppercase tracking-tighter leading-none">
              {t.exitConfirmTitle || "Mashqni yakunlaysizmi?"}
            </h3>
            <p className="text-[#777777] font-bold mb-8 leading-tight">
              {t.exitConfirmDesc || "Hozir chiqsangiz, ushbu mashq uchun ballar saqlanmaydi."}
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={onConfirm}
                className="w-full py-4 bg-[#ff4b4b] text-white rounded-2xl font-black text-xl shadow-[0_4px_0_0_#ea2b2b] active:shadow-none active:translate-y-1 transition-all"
              >
                {t.yesExit || "Ha, chiqish"}
              </button>
              <button
                onClick={onCancel}
                className="w-full py-4 bg-white border-2 border-[#cad5c5] text-[#4b4b4b] rounded-2xl font-black text-xl hover:bg-[#f8faf7] transition-all"
              >
                {t.noStay || "Yo'q, qolish"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function BadgeCard({ badge, unlocked, t }: { badge: Badge, unlocked: boolean, t: any, key?: string }) {
  const icons: Record<string, React.ReactNode> = {
    'Footprints': <Footprints className="w-6 h-6 md:w-8 md:h-8" />,
    'Flame': <Flame className="w-6 h-6 md:w-8 md:h-8" />,
    'Mic': <Mic className="w-6 h-6 md:w-8 md:h-8" />,
    'Calendar': <Calendar className="w-6 h-6 md:w-8 md:h-8" />,
    'ArrowUpCircle': <ArrowUpCircle className="w-6 h-6 md:w-8 md:h-8" />,
    'Trophy': <Trophy className="w-6 h-6 md:w-8 md:h-8" />,
    'Star': <Star className="w-6 h-6 md:w-8 md:h-8" />,
    'MessageCircle': <MessageCircle className="w-6 h-6 md:w-8 md:h-8" />,
  };

  const getBadgeName = (id: string) => {
    if (id === 'first-step') return t.badgeFirstStep;
    if (id === 'streak-3') return t.badgeStreak3;
    if (id === 'sound-master') return t.badgeSoundMaster;
    if (id === 'week-warrior') return t.badgeWeekWarrior;
    if (id === 'level-up') return t.badgeLevelUp;
    if (id === 'points-500') return t.badgePoints500;
    if (id === 'module-master') return t.badgeModuleMaster;
    if (id === 'social-butterfly') return t.badgeSocialButterfly;
    return badge.name;
  };

  const getBadgeDesc = (id: string) => {
    if (id === 'first-step') return t.badgeFirstStepDesc;
    if (id === 'streak-3') return t.badgeStreak3Desc;
    if (id === 'sound-master') return t.badgeSoundMasterDesc;
    if (id === 'week-warrior') return t.badgeWeekWarriorDesc;
    if (id === 'level-up') return t.badgeLevelUpDesc;
    if (id === 'points-500') return t.badgePoints500Desc;
    if (id === 'module-master') return t.badgeModuleMasterDesc;
    if (id === 'social-butterfly') return t.badgeSocialButterflyDesc;
    return badge.description;
  };

  return (
    <div className={`p-3 md:p-4 rounded-3xl border-2 transition-all flex flex-col items-center text-center ${
      unlocked 
        ? 'bg-white border-[#22493a] shadow-lg' 
        : 'bg-[#f8faf7] border-[#cad5c5] grayscale opacity-40'
    }`}>
      <div className={`w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center mb-2 md:mb-3 ${
        unlocked ? 'bg-[#22493a] text-white' : 'bg-[#cad5c5] text-[#777777]'
      }`}>
        {icons[badge.icon] || <Award className="w-6 h-6 md:w-8 md:h-8" />}
      </div>
      <h4 className="font-black text-[#4b4b4b] text-sm mb-1">{getBadgeName(badge.id)}</h4>
      <p className="text-[10px] text-[#777777] font-bold leading-tight">{getBadgeDesc(badge.id)}</p>
    </div>
  );
}

function ChatMessage({ isMe, text }: { isMe: boolean, text: string, key?: any }) {
  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] p-4 rounded-2xl font-bold ${
        isMe 
          ? 'bg-[#d1f2ba] text-[#22493a] rounded-tr-none' 
          : 'bg-[#e0eddb] text-[#4b4b4b] border-2 border-[#cad5c5] rounded-tl-none'
      }`}>
        {text}
      </div>
    </div>
  );
}

const Confetti = () => {
  const colors = ['#22493a', '#ffc800', '#ff4b4b', '#3b82f6', '#a855f7'];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full"
          style={{ backgroundColor: colors[i % colors.length] }}
          initial={{ 
            top: '50%', 
            left: '50%', 
            scale: 0,
            opacity: 1
          }}
          animate={{ 
            top: `${Math.random() * 100}%`, 
            left: `${Math.random() * 100}%`,
            scale: [0, 1, 0],
            opacity: [1, 1, 0],
            rotate: Math.random() * 360
          }}
          transition={{ 
            duration: 1.5, 
            ease: "easeOut",
            delay: Math.random() * 0.2
          }}
        />
      ))}
    </div>
  );
};

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [view, setView] = useState<'home' | 'learn' | 'progress' | 'chat' | 'settings' | 'diagnostic' | 'sounds'>('home');
  const [language, setLanguage] = useState<Language>('uz-latn');
  const [selectedSoundPractice, setSelectedSoundPractice] = useState<string | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [soundPracticeFeedback, setSoundPracticeFeedback] = useState<{ correct: boolean, text: string } | null>(null);
  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const t = TRANSLATIONS[language];
  const MOCK_MODULES = getMockModules(language);
  
  // Diagnostic state
  const [diagnosticStep, setDiagnosticStep] = useState(0);
  const [diagnosticData, setDiagnosticData] = useState<Partial<DiagnosticData>>({
    challenges: []
  });

  const DIAGNOSTIC_QUESTIONS = getDiagnosticQuestions(t, diagnosticData);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isProgressAnimating, setIsProgressAnimating] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState<any>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatPartial, setChatPartial] = useState('');
  const [messages, setMessages] = useState<{isMe: boolean, text: string}[]>([]);

  const [currentModule, setCurrentModule] = useState<Module | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [unlockedBadge, setUnlockedBadge] = useState<Badge | null>(null);
  const [earnedXP, setEarnedXP] = useState(0);
  
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [userAnswer, setUserAnswer] = useState('');
  const [userAnswerPartial, setUserAnswerPartial] = useState('');
  const [evaluationFeedback, setEvaluationFeedback] = useState<{message: string, isCorrect: boolean} | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [videoKey, setVideoKey] = useState(0);

  // Profile Edit State
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    if (user && view === 'settings') {
      setEditFirstName(user.firstName);
      setEditLastName(user.lastName);
      setEditEmail(user.email);
    }
  }, [user, view]);

  useEffect(() => {
    if (t) {
      setMessages([
        { isMe: false, text: t.chatInitialSpecialist },
        { isMe: true, text: t.chatInitialUser }
      ]);
    }
  }, [language]);

  const getNextReviewDate = (intervalDays: number) => {
    const date = new Date();
    date.setDate(date.getDate() + intervalDays);
    return date.toISOString();
  };

  const updateMastery = (soundId: string) => {
    if (!user) return;

    const existingMastery = user.masteryLevels.find(m => m.soundId === soundId);
    let newMasteryLevels = [...user.masteryLevels];

    if (!existingMastery) {
      newMasteryLevels.push({
        soundId,
        level: 1,
        lastPracticeDate: new Date().toISOString(),
        nextReviewDate: getNextReviewDate(1),
        intervalDays: 1
      });
    } else {
      const nextInterval = existingMastery.intervalDays === 1 ? 3 : existingMastery.intervalDays === 3 ? 7 : existingMastery.intervalDays * 2;
      newMasteryLevels = newMasteryLevels.map(m => 
        m.soundId === soundId 
          ? { 
              ...m, 
              level: Math.min(3, m.level + 1), 
              lastPracticeDate: new Date().toISOString(),
              nextReviewDate: getNextReviewDate(nextInterval),
              intervalDays: nextInterval
            }
          : m
      );
    }

    setUser({ ...user, masteryLevels: newMasteryLevels });
  };

  useEffect(() => {
    if (role && !user) {
      setUser({
        id: '1',
        firstName: role === 'child' ? (language === 'uz-latn' ? 'Aleks' : 'Алекс') : (language === 'uz-latn' ? 'Ota-ona' : 'Ота-она'),
        lastName: language === 'uz-latn' ? 'Foydalanuvchi' : 'Фойдаланувчи',
        email: 'user@example.com',
        name: role === 'child' ? (language === 'uz-latn' ? 'Aleks' : 'Алекс') : (language === 'uz-latn' ? 'Ota-ona Foydalanuvchi' : 'Ота-она Фойдаланувчи'),
        role: role,
        points: 120,
        streak: 5,
        level: 3,
        progress: 6.6,
        badges: [DEFAULT_BADGES[0]], // Start with one unlocked badge
        completedModulesCount: 2,
        messageCount: 0,
        hearts: 5,
        masteryLevels: [],
        settings: {
          notificationsEnabled: true,
          darkMode: false
        }
      });
      setView('diagnostic');
    }
  }, [role, user]);

  const getDiagnosisName = (id: string) => {
    const key = `diagnosis${id.charAt(0).toUpperCase() + id.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase())}`;
    return (t as any)[key] || DIAGNOSES.find(d => d.id === id)?.name || (language === 'uz-latn' ? 'Umumiy yo\'nalish' : 'Умумий йўналиш');
  };

  const handleDiagnosticStep = async (value: any) => {
    const currentQ = DIAGNOSTIC_QUESTIONS[diagnosticStep];
    let newData = { ...diagnosticData };

    if (value !== 'done') {
      if (currentQ.id === 0) {
        newData.hasExistingDiagnosis = value === 'yes';
      } else if (currentQ.id === 1) {
        newData.mainFocus = value;
      } else if (currentQ.id === 2) {
        newData.diagnosis = value;
      } else if (currentQ.id === 3) {
        newData.age = value;
      } else if (currentQ.id === 4) {
        if (currentQ.multiSelect) {
          const challenges = newData.challenges || [];
          if (challenges.includes(value)) {
            newData.challenges = challenges.filter(c => c !== value);
          } else {
            newData.challenges = [...challenges, value];
          }
        } else {
          newData.challenges = [value];
        }
      } else if (currentQ.id === 5) {
        if (currentQ.multiSelect) {
          const symptoms = newData.symptoms || [];
          if (symptoms.includes(value)) {
            newData.symptoms = symptoms.filter(s => s !== value);
          } else {
            newData.symptoms = [...symptoms, value];
          }
        } else {
          newData.symptoms = [value];
        }
      }
      setDiagnosticData(newData);
    }

    const isMultiSelectDone = currentQ.multiSelect && value === 'done';
    const isSingleSelectDone = !currentQ.multiSelect;

    if (isSingleSelectDone || isMultiSelectDone) {
      if (diagnosticStep < DIAGNOSTIC_QUESTIONS.length - 1) {
        setDiagnosticStep(diagnosticStep + 1);
      } else {
        // Final step
        if (newData.hasExistingDiagnosis) {
          // Direct Routing (Bypass AI)
          setAiRecommendation({
            diagnosisId: newData.diagnosis || 'dyslalia',
            reasoning: language === 'uz-latn' 
              ? "Sizda mavjud tashxisga asoslanib, biz siz uchun shaxsiy ta'lim yo'lini tayyorladik. Eslatib o'tamiz, bu xulosa faqat ta'lim yo'nalishini aniqlash uchun tavsiya xarakteriga ega. Yakuniy tibbiy tashxisni faqat professional shifokor-mutaxassis qo'yishi shart."
              : "Сизда мавжуд ташхисга асосланиб, биз сиз учун шахсий таълим йўлини тайёрладик. Эслатиб ўтамиз, бу хулоса фақат таълим йўналишини аниқлаш учун тавсия характерига эга. Якуний тиббий ташхисни фақат профессионал шифокор-мутахассис қўйиши шарт.",
            recommendedModules: language === 'uz-latn'
              ? ["Asosiy mashqlar", "Kirish videosi", "Qiziqarli o'yin"]
              : ["Асосий машқлар", "Кириш видеоси", "Қизиқарли ўйин"],
            roadmapSummary: language === 'uz-latn'
              ? "30 kunlik reja: 1-10 kun: Asoslar, 11-20 kun: Mustahkamlash, 21-30 kun: Murakkab mashqlar."
              : "30 кунлик режа: 1-10 кун: Асослар, 11-20 кун: Мустаҳкамлаш, 21-30 кун: Мураккаб машқлар."
          });
        } else {
          // AI-navigation
          setIsAnalyzing(true);
          const recommendation = await getAIRecommendation({
            age: newData.age || 5,
            mainFocus: newData.mainFocus || 'speech',
            diagnosis: newData.diagnosis || 'dyslalia',
            challenges: newData.challenges || [],
            symptoms: newData.symptoms || [],
            observations: "Initial diagnostic questionnaire completed."
          }, language);
          setAiRecommendation(recommendation);
          setIsAnalyzing(false);
        }
      }
    }
  };

  const handleSendMessage = () => {
    if (!user || !chatInput.trim()) return;
    
    const newMessageCount = user.messageCount + 1;
    let newBadges = [...user.badges];
    let justUnlocked: Badge | null = null;

    if (newMessageCount >= 5 && !newBadges.find(b => b.id === 'social-butterfly')) {
      justUnlocked = DEFAULT_BADGES.find(b => b.id === 'social-butterfly') || null;
      if (justUnlocked) newBadges.push(justUnlocked);
    }

    setUser({
      ...user,
      messageCount: newMessageCount,
      badges: newBadges
    });

    setMessages([...messages, { isMe: true, text: chatInput }]);
    setChatInput('');

    if (justUnlocked) {
      setUnlockedBadge(justUnlocked);
      setShowCelebration(true);
      setTimeout(() => {
        setShowCelebration(false);
        setUnlockedBadge(null);
      }, 3000);
    }
  };

  const handleTaskPriorityChange = (taskId: string, newPriority: number) => {
    if (!currentModule) return;
    const updatedTasks = currentModule.tasks?.map(t => 
      t.id === taskId ? { ...t, priority: newPriority } : t
    );
    setCurrentModule({ ...currentModule, tasks: updatedTasks });
  };

  const applyRecommendation = () => {
    if (user && aiRecommendation) {
      setUser({ ...user, diagnosis: aiRecommendation.diagnosisId });
      setView('learn');
      setAiRecommendation(null);
      setDiagnosticStep(0);
      setDiagnosticData({ challenges: [] });
    }
  };

  const handleEvaluate = async (answer?: string) => {
    const finalAnswer = answer || userAnswer;
    if (!currentModule || !user || !finalAnswer.trim()) return;
    
    setIsEvaluating(true);
    setEvaluationFeedback(null);

    // Local check for performance modules for immediate feedback
    if (currentModule.type === 'performance') {
      const normalizedUser = finalAnswer.toLowerCase().replace(/[.,!?;:]/g, "").trim();
      const normalizedExpected = (currentModule.expectedAnswer || '').toLowerCase().replace(/[.,!?;:]/g, "").trim();
      
      if (normalizedUser === normalizedExpected) {
        setIsEvaluating(false);
        setEvaluationFeedback({ 
          message: language === 'uz-latn' ? "Barakalla! To'g'ri talaffuz qildingiz!" : "Баракалла! Тўғри талаффуз қилдингиз!", 
          isCorrect: true 
        });
        setTimeout(() => {
          handleModuleComplete(20);
        }, 1500);
        return;
      }
    }

    const roleName = user.role === 'child' ? (language === 'uz-latn' ? 'Bola' : 'Бола') : (language === 'uz-latn' ? 'Ota-ona' : 'Ота-она');
    const diagName = user.diagnosis ? getDiagnosisName(user.diagnosis) : '';
    const childProfile = `${user.name}, ${roleName}${diagName ? `, ${language === 'uz-latn' ? 'Tashxis' : 'Ташхис'}: ${diagName}` : ''}`;
    
    const response = await evaluateAnswer({
      moduleName: currentModule.title,
      question: currentModule.question,
      expectedAnswer: currentModule.expectedAnswer || '',
      userAnswer: finalAnswer,
      childProfile: childProfile,
      language: language
    });

    setIsEvaluating(false);
    setEvaluationFeedback({ message: response.feedbackMessage, isCorrect: response.isCorrect });

    if (response.isCorrect) {
      setTimeout(() => {
        handleModuleComplete(response.scoreDelta);
      }, 2000);
    } else {
      setUser(prev => prev ? { ...prev, hearts: Math.max(0, prev.hearts + response.heartsDelta) } : null);
    }
  };

  const playCelebrationSound = () => {
    playSuccessSound();
  };

  // Supabase Sync Logic
  const saveUserData = async (profile: UserProfile) => {
    if (!profile || !profile.id) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          id: profile.id,
          first_name: profile.firstName,
          last_name: profile.lastName,
          email: profile.email,
          role: profile.role,
          diagnosis: profile.diagnosis,
          points: profile.points,
          streak: profile.streak,
          level: profile.level,
          progress: profile.progress,
          badges: JSON.stringify(profile.badges),
          completed_modules_count: profile.completedModulesCount,
          message_count: profile.messageCount,
          hearts: profile.hearts,
          mastery_levels: JSON.stringify(profile.masteryLevels),
          settings: JSON.stringify(profile.settings),
          updated_at: new Date().toISOString()
        });
      if (error) throw error;
    } catch (err) {
      console.error('Error saving user data to Supabase:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const loadUserData = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) {
        if (error.code !== 'PGRST116') { // Record not found is fine
          throw error;
        }
        return null;
      }

      if (data) {
        const profile: UserProfile = {
          id: data.id,
          firstName: data.first_name,
          lastName: data.last_name,
          email: data.email,
          name: `${data.first_name} ${data.last_name}`,
          role: data.role,
          diagnosis: data.diagnosis,
          points: data.points,
          streak: data.streak,
          level: data.level,
          progress: data.progress,
          badges: JSON.parse(data.badges || '[]'),
          completedModulesCount: data.completed_modules_count,
          messageCount: data.message_count,
          hearts: data.hearts,
          masteryLevels: JSON.parse(data.mastery_levels || '[]'),
          settings: JSON.parse(data.settings || '{}')
        };
        return profile;
      }
    } catch (err) {
      console.error('Error loading user data from Supabase:', err);
    }
    return null;
  };

  // Initial Load
  useEffect(() => {
    const initUser = async () => {
      // Try to load from Supabase first
      const userId = '1'; // Hardcoded for now, would come from Auth
      const profile = await loadUserData(userId);
      
      if (profile) {
        setUser(profile);
      } else {
        // Fallback to initial mock user
        setUser({
          id: '1',
          firstName: 'Aziz',
          lastName: 'Karimov',
          email: 'aziz@example.com',
          name: 'Aziz Karimov',
          role: 'child',
          diagnosis: 'dyslalia',
          points: 120,
          streak: 3,
          level: 4,
          progress: 65,
          badges: DEFAULT_BADGES.slice(0, 2),
          completedModulesCount: 8,
          messageCount: 12,
          hearts: 5,
          masteryLevels: [
            { soundId: 'r-sounds', level: 2, intervalDays: 3, lastPracticeDate: new Date().toISOString() },
            { soundId: 's-blends', level: 1, intervalDays: 1, lastPracticeDate: new Date().toISOString() }
          ],
          settings: {
            notificationsEnabled: true,
            darkMode: false
          }
        });
      }
      setIsAuthReady(true);
    };
    initUser();
  }, []);

  // Sync with Supabase on user changes
  useEffect(() => {
    if (user && isAuthReady) {
      const timer = setTimeout(() => {
        saveUserData(user);
      }, 2000); // Debounce saves
      return () => clearTimeout(timer);
    }
  }, [user, isAuthReady]);

  const handleModuleComplete = (bonusPoints = 0) => {
    if (!currentModule || !user) return;

    playCelebrationSound();

    const newPoints = user.points + currentModule.points + bonusPoints;
    const newProgress = Math.min(100, user.progress + (100 / 30));
    const newLevel = Math.floor(newPoints / 100) + 1;
    const newCompletedCount = user.completedModulesCount + 1;
    
    setIsProgressAnimating(true);
    setTimeout(() => setIsProgressAnimating(false), 1000);

    let newBadges = [...user.badges];
    let justUnlocked: Badge | null = null;

    const unlockBadge = (id: string) => {
      if (!newBadges.find(b => b.id === id)) {
        const badge = DEFAULT_BADGES.find(b => b.id === id);
        if (badge) {
          newBadges.push(badge);
          justUnlocked = badge;
        }
      }
    };

    // Logic to unlock badges
    if (currentModule.id === '2') {
      unlockBadge('sound-master');
    }

    if (newPoints >= 500) {
      unlockBadge('points-500');
    }

    if (newCompletedCount >= 10) {
      unlockBadge('module-master');
    }

    setUser({
      ...user,
      points: newPoints,
      progress: newProgress,
      level: newLevel,
      completedModulesCount: newCompletedCount,
      badges: newBadges
    });

    if (justUnlocked) {
      setUnlockedBadge(justUnlocked);
    }
    
    setEarnedXP(currentModule.points);
    setShowCelebration(true);
    setCurrentModule(null);

    // Hide celebration after 3 seconds
    setTimeout(() => {
      setShowCelebration(false);
      setUnlockedBadge(null);
    }, 3000);
  };

  if (!role) {
    return (
      <div className="min-h-screen bg-[#22493a] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center"
        >
          <div className="mb-8">
            <div className="w-24 h-24 bg-[#22493a] rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="text-white w-12 h-12" />
            </div>
            <h1 className="text-3xl font-bold text-[#4b4b4b] mb-2 font-black tracking-tighter">{t.appName}</h1>
            <p className="text-[#777777] font-bold">{t.welcome}</p>
          </div>
          
          <div className="space-y-4">
            <button 
              onClick={() => setRole('child')}
              className="w-full py-4 px-6 bg-[#22493a] hover:bg-[#1b3a2e] text-white rounded-2xl font-black text-xl shadow-[0_4px_0_0_#1b3a2e] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3"
            >
              <Gamepad2 className="w-6 h-6" /> {t.roleChild}
            </button>
            <button 
              onClick={() => setRole('parent')}
              className="w-full py-4 px-6 bg-[#d1f2ba] hover:bg-[#a7c295] text-[#22493a] rounded-2xl font-black text-xl shadow-[0_4px_0_0_#a7c295] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3"
            >
              <Users className="w-6 h-6" /> {t.roleParent}
            </button>
            <button 
              onClick={() => setRole('specialist')}
              className="w-full py-4 px-6 bg-[#ffc800] hover:bg-[#e5b400] text-white rounded-2xl font-black text-xl shadow-[0_4px_0_0_#e5b400] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3"
            >
              <Heart className="w-6 h-6" /> {t.roleSpecialist}
            </button>
          </div>
          <div className="mt-8 pt-6 border-t-2 border-[#cad5c5] flex justify-center gap-4">
            <button 
              onClick={() => setLanguage('uz-latn')}
              className={`px-4 py-2 rounded-xl font-bold transition-all ${language === 'uz-latn' ? 'bg-[#22493a] text-white' : 'bg-[#e0eddb] text-[#777777]'}`}
            >
              Lotin
            </button>
            <button 
              onClick={() => setLanguage('uz-cyrl')}
              className={`px-4 py-2 rounded-xl font-bold transition-all ${language === 'uz-cyrl' ? 'bg-[#22493a] text-white' : 'bg-[#e0eddb] text-[#777777]'}`}
            >
              Кирилл
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (view === 'diagnostic') {
    const currentQ = DIAGNOSTIC_QUESTIONS[diagnosticStep];
    const progress = ((diagnosticStep + 1) / DIAGNOSTIC_QUESTIONS.length) * 100;

    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8">
        <div className="max-w-2xl w-full">
          <div className="flex items-center justify-between mb-12">
            <button onClick={() => setRole(null)} className="p-2 hover:bg-[#e0eddb] rounded-xl"><X className="text-[#777777]" /></button>
            <div className="flex-1 mx-8 h-4 bg-[#cad5c5] rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-[#22493a]" 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
              />
            </div>
            <HelpCircle className="text-[#777777]" />
          </div>

          <AnimatePresence mode="wait">
            {isAnalyzing ? (
              <motion.div
                key="analyzing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="text-center space-y-8"
              >
                <div className="relative w-32 h-32 mx-auto">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                    className="absolute inset-0 border-8 border-[#22493a]/20 border-t-[#22493a] rounded-full"
                  />
                  <Brain className="absolute inset-0 m-auto w-12 h-12 text-[#22493a]" />
                </div>
                <h2 className="text-3xl font-black text-[#4b4b4b]">{t.aiAnalyzing}</h2>
                <p className="text-[#777777] font-bold">{t.aiAnalyzingSubtitle}</p>
              </motion.div>
            ) : aiRecommendation ? (
              <motion.div
                key="recommendation"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#e0eddb] border-2 border-[#cad5c5] rounded-3xl p-8 text-center"
              >
                <div className="w-20 h-20 bg-[#22493a] rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-lg">
                  <Sparkles className="w-10 h-10" />
                </div>
                <h2 className="text-3xl font-black text-[#4b4b4b] mb-4">{t.personalizedPathReady}</h2>
                <div className="bg-white p-6 rounded-2xl border-2 border-[#cad5c5] mb-8 text-left">
                  <div className="flex items-center gap-4 mb-6 pb-6 border-b-2 border-[#e0eddb]">
                    <div className="w-16 h-16 bg-[#22493a]/10 rounded-2xl flex items-center justify-center text-[#22493a]">
                      {(() => {
                        const diag = DIAGNOSES.find(d => d.id === aiRecommendation.diagnosisId);
                        if (diag?.id === 'dyslalia') return <Speech className="w-8 h-8" />;
                        if (diag?.id === 'hearing-loss') return <Ear className="w-8 h-8" />;
                        if (diag?.id === 'attention') return <Brain className="w-8 h-8" />;
                        if (diag?.id === 'asd') return <Users className="w-8 h-8" />;
                        return <Sparkles className="w-8 h-8" />;
                      })()}
                    </div>
                    <div>
                      <p className="font-black text-[#22493a] uppercase tracking-wider text-sm mb-1">{t.recommendedPath}</p>
                      <p className="text-2xl font-black text-[#4b4b4b]">
                        {getDiagnosisName(aiRecommendation.diagnosisId)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <p className="font-black text-[#22493a] uppercase tracking-wider text-sm mb-1">{t.aiReasoning}</p>
                    <p className="text-[#4b4b4b] font-bold text-lg">{aiRecommendation.reasoning}</p>
                  </div>

                  <div className="mb-6 p-4 bg-[#e0eddb] rounded-xl border-2 border-[#cad5c5]">
                    <p className="font-black text-[#22493a] uppercase tracking-wider text-xs mb-2">
                      {language === 'uz-latn' ? '30-KUNLIK REJA' : '30-КУНЛИК РЕЖА'}
                    </p>
                    <p className="text-[#22493a] font-bold">{aiRecommendation.roadmapSummary}</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="font-black text-[#777777] uppercase tracking-wider text-xs mb-2">{t.aiSuggestedFocus}</p>
                      <div className="flex flex-wrap gap-2">
                        {aiRecommendation.recommendedModules.map((m: string, i: number) => (
                          <span key={i} className="bg-[#e0eddb] border-2 border-[#cad5c5] px-3 py-1 rounded-full text-xs font-bold text-[#4b4b4b]">{m}</span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="font-black text-[#777777] uppercase tracking-wider text-xs mb-2">{t.firstLessons}</p>
                      <div className="space-y-2">
                        {MOCK_MODULES.filter(m => m.diagnosisId === aiRecommendation.diagnosisId && m.day <= 3).map((m, i) => (
                          <div key={i} className="flex items-center gap-3 bg-[#e0eddb] p-3 rounded-xl border-2 border-[#cad5c5]">
                            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-[#22493a]">
                              {m.type === 'video' ? <Play className="w-4 h-4 fill-current" /> : m.type === 'game' ? <Gamepad2 className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                            </div>
                            <span className="font-bold text-[#4b4b4b] text-sm">{m.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={applyRecommendation}
                  className="w-full py-4 bg-[#22493a] text-white rounded-2xl font-black text-xl shadow-[0_4px_0_0_#1b3a2e] active:shadow-none active:translate-y-1 transition-all"
                >
                  {t.startJourney}
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={diagnosticStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="text-center"
              >
                <h2 className="text-2xl md:text-4xl font-black text-[#4b4b4b] mb-6 md:mb-12 px-4">{currentQ.question}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 px-4">
                  {currentQ.options.map((opt: any, i: number) => (
                    <motion.button
                      key={i}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleDiagnosticStep(opt.diagnosis || opt.value)}
                      className={`p-6 md:p-8 bg-white border-2 rounded-3xl flex flex-col items-center gap-3 md:gap-4 transition-all group ${
                        (() => {
                          const val = opt.diagnosis || opt.value;
                          if (currentQ.id === 0) return diagnosticData.hasExistingDiagnosis === (val === 'yes');
                          if (currentQ.id === 1) return diagnosticData.mainFocus === val;
                          if (currentQ.id === 2) return diagnosticData.diagnosis === val;
                          if (currentQ.id === 3) return diagnosticData.age === val;
                          if (currentQ.id === 4) return diagnosticData.challenges?.includes(val);
                          if (currentQ.id === 5) return diagnosticData.symptoms?.includes(val);
                          return false;
                        })()
                          ? 'border-[#22493a] bg-[#e0eddb]'
                          : 'border-[#cad5c5] hover:border-[#22493a] hover:bg-[#e0eddb]'
                      }`}
                    >
                      {opt.icon && (
                        <div className="w-12 h-12 md:w-16 md:h-16 bg-[#e0eddb] group-hover:bg-[#22493a]/10 rounded-2xl flex items-center justify-center text-[#777777] group-hover:text-[#22493a] transition-colors">
                          {opt.icon}
                        </div>
                      )}
                      <span className="text-lg md:text-xl font-black text-[#4b4b4b]">{opt.label}</span>
                    </motion.button>
                  ))}
                </div>
                {currentQ.multiSelect && (
                  <div className="flex flex-col md:flex-row gap-4 mt-8 md:mt-12 justify-center px-4">
                    {diagnosticStep > 0 && (
                      <button 
                        onClick={() => setDiagnosticStep(diagnosticStep - 1)}
                        className="w-full md:w-auto px-8 md:px-12 py-3 md:py-4 bg-white border-2 border-[#cad5c5] text-[#777777] rounded-2xl font-black text-lg md:text-xl shadow-[0_4px_0_0_#cad5c5] active:shadow-none active:translate-y-1 transition-all"
                      >
                        {t.back || 'ORQAGA'}
                      </button>
                    )}
                    <button 
                      onClick={() => handleDiagnosticStep('done')}
                      className="w-full md:w-auto px-8 md:px-12 py-3 md:py-4 bg-[#22493a] text-white rounded-2xl font-black text-lg md:text-xl shadow-[0_4px_0_0_#1b3a2e] active:shadow-none active:translate-y-1 transition-all"
                    >
                      {t.continue}
                    </button>
                  </div>
                )}
                {!currentQ.multiSelect && diagnosticStep > 0 && (
                  <button 
                    onClick={() => setDiagnosticStep(diagnosticStep - 1)}
                    className="mt-6 md:mt-8 text-[#777777] font-black uppercase tracking-wider text-xs md:text-sm hover:text-[#4b4b4b] transition-colors"
                  >
                    ← {t.back || 'ORQAGA'}
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row">
      <nav className="hidden md:flex w-64 border-r-2 border-[#cad5c5] h-screen sticky top-0 flex-col p-4">
        <div className="mb-8 px-4">
          <h1 className="text-2xl font-black text-[#22493a] tracking-tighter">{t.appName}</h1>
        </div>

        <div className="flex-1 space-y-2">
          <SidebarItem icon={<Home />} label={t.navHome} active={view === 'home'} onClick={() => setView('home')} />
          <SidebarItem icon={<BookOpen />} label={t.navLearn} active={view === 'learn'} onClick={() => setView('learn')} />
          <SidebarItem icon={<Mic />} label={t.navSounds} active={view === 'sounds'} onClick={() => setView('sounds')} />
          <SidebarItem icon={<BarChart3 />} label={t.navProgress} active={view === 'progress'} onClick={() => setView('progress')} />
          <SidebarItem icon={<MessageSquare />} label={t.navChat} active={view === 'chat'} onClick={() => setView('chat')} />
          <SidebarItem icon={<Settings />} label={t.navSettings} active={view === 'settings'} onClick={() => setView('settings')} />
        </div>

        <div className="mt-auto pt-4 border-t-2 border-[#cad5c5]">
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="w-10 h-10 bg-[#ce82ff] rounded-full flex items-center justify-center text-white font-bold">
              {user?.name[0]}
            </div>
            <div>
              <p className="font-bold text-[#4b4b4b] leading-none">{user?.name}</p>
              <p className="text-xs text-[#777777] uppercase font-bold tracking-wider mt-1">
                {role === 'child' ? t.roleChild : role === 'parent' ? t.roleParent : t.roleSpecialist}
              </p>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto pb-24 md:pb-0">
        <header className="h-16 border-b-2 border-[#cad5c5] sticky top-0 bg-white z-20 px-4 md:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-lg md:text-xl font-black text-[#22493a] tracking-tighter hidden sm:block">{t.appName}</h1>
            <div className="flex items-center gap-1.5 md:gap-3 bg-white border-2 border-[#cad5c5] px-2 md:px-4 py-1 md:py-1.5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-1">
                <Mic className="text-[#ce82ff] w-3.5 h-3.5 md:w-5 md:h-5" />
                <span className="font-black text-[#ce82ff] text-[10px] md:text-sm">{user?.points}</span>
              </div>
              <div className="w-[1px] h-3 md:h-5 bg-[#cad5c5]" />
              <motion.div 
                animate={{ scale: [1, 1.1, 1] }} 
                transition={{ repeat: Infinity, duration: 2 }}
                className="flex items-center gap-1"
              >
                <Flame className="text-[#ff4b4b] w-3.5 h-3.5 md:w-5 md:h-5 fill-[#ff4b4b]" />
                <span className="font-black text-[#ff4b4b] text-[10px] md:text-sm">{user?.streak}</span>
              </motion.div>
            </div>
          </div>
          
          <div className="flex-1 max-w-md mx-4 hidden lg:block">
            <div className="h-3 bg-[#cad5c5] rounded-full overflow-hidden">
              <motion.div 
                className="h-full" 
                initial={{ width: 0 }} 
                animate={{ 
                  width: `${user?.progress}%`,
                  backgroundColor: isProgressAnimating ? '#ffc800' : '#22493a',
                  scaleY: isProgressAnimating ? 1.4 : 1
                }} 
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            <div className="flex bg-[#f8faf7] p-1 rounded-2xl border-2 border-[#cad5c5] shadow-inner">
              <button 
                onClick={() => setLanguage('uz-latn')}
                className={`px-3 md:px-4 py-1.5 rounded-xl text-[10px] md:text-xs font-black transition-all ${language === 'uz-latn' ? 'bg-[#22493a] text-white shadow-lg scale-105' : 'text-[#777777] hover:bg-[#e0eddb]'}`}
              >
                LAT
              </button>
              <button 
                onClick={() => setLanguage('uz-cyrl')}
                className={`px-3 md:px-4 py-1.5 rounded-xl text-[10px] md:text-xs font-black transition-all ${language === 'uz-cyrl' ? 'bg-[#22493a] text-white shadow-lg scale-105' : 'text-[#777777] hover:bg-[#e0eddb]'}`}
              >
                КИР
              </button>
            </div>
            <button className="p-2 hover:bg-[#e0eddb] rounded-xl transition-colors hidden sm:block">
              <User className="text-[#777777] w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-4xl mx-auto pb-24 md:pb-8">
          <AnimatePresence mode="wait">
            {view === 'learn' && (
              <motion.div key="learn" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 md:space-y-12">
                <div className="bg-[#22493a] rounded-3xl p-6 md:p-8 text-white relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-2xl md:text-3xl font-black mb-2">{t.welcomeBack.replace('{name}', user?.name || '')}</h2>
                    <p className="text-white/90 text-base md:text-lg font-bold mb-6">{t.dailyWorkout}</p>
                    <button className="bg-white text-[#22493a] px-6 md:px-8 py-3 rounded-2xl font-black text-base md:text-lg shadow-[0_4px_0_0_#cad5c5] hover:bg-[#e0eddb] transition-all">
                      {t.startLesson}
                    </button>
                  </div>
                  <Sparkles className="absolute -right-8 -bottom-8 w-32 md:w-48 h-32 md:h-48 text-white/20 rotate-12" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
                  <div className="lg:col-span-2 flex flex-col items-center gap-6 md:gap-8 py-6 md:py-12">
                    <h3 className="text-xl md:text-2xl font-black text-[#4b4b4b] uppercase tracking-wider mb-2 text-center">
                      {t.yourPath}: {getDiagnosisName(user?.diagnosis || '')}
                    </h3>
                    <p className="text-[#777777] font-bold mb-4 md:mb-8 uppercase tracking-widest text-[10px] md:text-xs text-center">
                      {t.personalRoadmap30Days}
                    </p>
                    
                    <div className="relative flex flex-col items-center gap-8 md:gap-12 w-full max-w-sm">
                      {MOCK_MODULES.filter(m => !user?.diagnosis || m.diagnosisId === user?.diagnosis).map((module, idx) => (
                        <PathNode key={module.id} module={module} index={idx} onClick={() => setCurrentModule(module)} language={language} />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="bg-white border-2 border-[#cad5c5] rounded-3xl p-6">
                      <h3 className="text-xl font-black text-[#4b4b4b] mb-6 uppercase tracking-wider flex items-center gap-2">
                        <Mic className="text-[#ce82ff]" /> {t.achievements}
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        {DEFAULT_BADGES.map(badge => (
                          <BadgeCard 
                            key={badge.id} 
                            badge={badge} 
                            unlocked={user?.badges.some(b => b.id === badge.id) || false} 
                            t={t}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#d1f2ba] border-2 border-[#a7c295] rounded-3xl p-6">
                      <h3 className="text-xl font-black text-[#22493a] mb-4 uppercase tracking-wider">{t.dailyGoal}</h3>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-[#22493a]">{user?.progress}% {t.complete}</span>
                        <span className="text-xs font-black text-[#22493a] uppercase">Level {user?.level}</span>
                      </div>
                      <div className="h-3 bg-white rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full" 
                          initial={{ width: 0 }} 
                          animate={{ 
                            width: `${user?.progress}%`,
                            backgroundColor: isProgressAnimating ? '#ffc800' : '#22493a',
                            scaleY: isProgressAnimating ? 1.4 : 1
                          }} 
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'home' && (
              <motion.div key="home" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6 md:py-12">
                <h2 className="text-3xl md:text-4xl font-black text-[#4b4b4b] mb-2 md:mb-4">{t.dashboardTitle}</h2>
                <p className="text-[#777777] text-lg md:text-xl mb-8 md:mb-12">{t.dashboardSubtitle}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-8 md:mb-12">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setView('learn')}
                    className="bg-[#22493a] rounded-3xl p-6 md:p-8 text-white text-left relative overflow-hidden group shadow-lg"
                  >
                    <div className="relative z-10">
                      <h3 className="text-xl md:text-2xl font-black mb-1 md:mb-2 uppercase tracking-tight">{t.navLearn}</h3>
                      <p className="text-white/80 font-bold mb-4 md:mb-6 text-sm md:text-base">{t.dailyWorkout}</p>
                      <div className="flex items-center gap-2 font-black text-xs md:text-sm bg-white/20 w-fit px-3 md:px-4 py-2 rounded-xl group-hover:bg-white/30 transition-colors">
                        {t.startLesson} <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                    <BookOpen className="absolute -right-4 -bottom-4 w-24 md:w-32 h-24 md:h-32 text-white/10 -rotate-12 group-hover:scale-110 transition-transform" />
                  </motion.button>

                  <div className="bg-white rounded-3xl border-2 border-[#cad5c5] p-6 md:p-8 text-left relative overflow-hidden">
                    <div className="relative z-10">
                      <h3 className="text-xl md:text-2xl font-black text-[#4b4b4b] mb-1 md:mb-2 uppercase tracking-tight">
                        {t.marathon}
                      </h3>
                      <p className="text-[#777777] font-bold mb-3 md:mb-4 text-sm md:text-base">
                        {Math.round((user?.completedModulesCount || 0) / 30 * 100)}% {t.complete}
                      </p>
                      <div className="h-3 md:h-4 bg-[#e0eddb] rounded-full overflow-hidden border-2 border-[#cad5c5]">
                        <motion.div 
                          className="h-full bg-[#22493a]"
                          initial={{ width: 0 }}
                          animate={{ width: `${(user?.completedModulesCount || 0) / 30 * 100}%` }}
                        />
                      </div>
                    </div>
                    <Mic className="absolute -right-4 -bottom-4 w-24 md:w-32 h-24 md:h-32 text-[#ce82ff]/10 -rotate-12" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 md:gap-8 mb-8 md:mb-12">
                  <StatCard label={t.statTotalPoints} value={user?.points.toString() || "0"} color="#ce82ff" icon={<Mic />} />
                  <StatCard label={t.statCurrentLevel} value={user?.level.toString() || "1"} color="#22493a" icon={<Sparkles />} />
                  <StatCard label={t.statStreak} value={`${user?.streak} ${t.statDays}`} color="#ff4b4b" icon={<Flame fill="#ff4b4b" />} />
                </div>

                <div className="bg-white rounded-3xl border-2 border-[#cad5c5] p-6 md:p-8 text-left mb-8 md:mb-12">
                  <div className="flex items-center justify-between mb-4 md:mb-6">
                    <h3 className="text-xl md:text-2xl font-black text-[#4b4b4b] uppercase tracking-tight">
                      {t.marathon}
                    </h3>
                    <span className="bg-[#22493a] text-white px-3 md:px-4 py-1 rounded-full font-black text-xs md:text-sm">
                      {Math.round((user?.completedModulesCount || 0) / 30 * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                    {Array.from({ length: 30 }).map((_, i) => (
                      <div 
                        key={i} 
                        className={`aspect-square rounded-lg border-2 flex items-center justify-center transition-all ${
                          i < (user?.completedModulesCount || 0)
                            ? 'bg-[#22493a] border-[#22493a] text-white'
                            : 'bg-[#e0eddb] border-[#cad5c5] text-[#777777]'
                        }`}
                      >
                        {i < (user?.completedModulesCount || 0) ? <CheckCircle2 className="w-4 h-4" /> : <span className="text-[10px] font-black">{i + 1}</span>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border-2 border-[#cad5c5] p-6 md:p-8 text-left">
                  <h3 className="text-xl md:text-2xl font-black text-[#4b4b4b] uppercase tracking-tight mb-4 md:mb-6">
                    {t.leaderboard}
                  </h3>
                  <div className="space-y-3 md:space-y-4">
                    {[
                      { name: 'Sardor', points: 1500, avatar: 'bg-[#d1f2ba]' },
                      { name: 'Zarina', points: 1200, avatar: 'bg-[#ff4b4b]' },
                      { name: user?.name, points: user?.points, avatar: 'bg-[#22493a]', isMe: true },
                      { name: 'Aziz', points: 80, avatar: 'bg-[#ffc800]' },
                    ].sort((a, b) => (b.points || 0) - (a.points || 0)).map((leader, i) => (
                      <div key={i} className={`flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-2xl border-2 ${leader.isMe ? 'bg-[#d1f2ba] border-[#a7c295]' : 'bg-[#e0eddb] border-[#cad5c5]'}`}>
                        <div className="w-6 md:w-8 font-black text-[#777777] text-lg md:text-xl">{i + 1}</div>
                        <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full ${leader.avatar} flex items-center justify-center ${leader.avatar === 'bg-[#d1f2ba]' ? 'text-[#22493a]' : 'text-white'} font-black text-lg md:text-xl`}>
                          {leader.name?.charAt(0)}
                        </div>
                        <div className="flex-1 font-bold text-[#4b4b4b] text-base md:text-lg">{leader.name}</div>
                        <div className="font-black text-[#ffc800] text-lg md:text-xl">{leader.points} Ball</div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'sounds' && (
              <motion.div key="sounds" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8 md:space-y-12">
                {!selectedSoundPractice ? (
                  <>
                    <div className="text-center">
                      <h2 className="text-3xl md:text-4xl font-black text-[#4b4b4b] mb-4">{t.navSounds}</h2>
                      <p className="text-[#777777] text-lg md:text-xl">{t.selectSoundToPractice}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                      {[
                        { id: 's-blends', name: t.diagnosisSBlends, color: '#22493a' },
                        { id: 'r-sounds', name: t.diagnosisRSounds, color: '#ce82ff' },
                        { id: 'l-sounds', name: t.diagnosisLSounds, color: '#ff4b4b' }
                      ].map((sound) => {
                        const mastery = user?.masteryLevels.find(m => m.soundId === sound.id);
                        const isReviewDue = mastery?.nextReviewDate && new Date(mastery.nextReviewDate) <= new Date();
                        
                        return (
                          <motion.button
                            key={sound.id}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              setSelectedSoundPractice(sound.id);
                              setCurrentExerciseIndex(0);
                              setSoundPracticeFeedback(null);
                            }}
                            className={`relative bg-white rounded-3xl border-2 p-8 flex flex-col items-center gap-6 transition-all group ${
                              isReviewDue ? 'border-orange-400 shadow-[0_0_15px_rgba(251,146,60,0.3)]' : 'border-[#cad5c5] hover:border-[#22493a]'
                            }`}
                          >
                            {isReviewDue && (
                              <div className="absolute -top-3 -right-3 bg-orange-500 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg animate-bounce">
                                {language === 'uz-latn' ? 'TAKRORLASH!' : 'ТАКРОРЛАШ!'}
                              </div>
                            )}
                            
                            <div className="text-center">
                              <h3 className="text-2xl font-black text-[#4b4b4b] uppercase tracking-tight">{sound.name}</h3>
                              {mastery && (
                                <div className="mt-2 flex items-center justify-center gap-1">
                                  {[1, 2, 3].map((lvl) => (
                                    <Star 
                                      key={lvl} 
                                      className={`w-4 h-4 ${lvl <= mastery.level ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} 
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="max-w-2xl mx-auto space-y-6 md:space-y-8">
                    <div className="flex items-center justify-between mb-4 md:mb-8">
                      <button 
                        onClick={() => setSelectedSoundPractice(null)}
                        className="p-2 hover:bg-[#e0eddb] rounded-xl transition-colors"
                      >
                        <ChevronRight className="rotate-180 w-6 h-6 md:w-8 md:h-8 text-[#777777]" />
                      </button>
                      <div className="flex-1 mx-4 md:mx-8">
                        <div className="h-3 md:h-4 bg-[#cad5c5] rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full bg-[#22493a]" 
                            initial={{ width: 0 }} 
                            animate={{ width: `${((currentExerciseIndex + 1) / 10) * 100}%` }} 
                          />
                        </div>
                      </div>
                      <span className="font-black text-[#22493a] text-sm md:text-base">{currentExerciseIndex + 1}/10</span>
                    </div>

                    {(() => {
                      const soundData = [
                        { id: 's-blends', name: t.diagnosisSBlends, color: '#22493a', targets: [t.targetStop, t.targetStar, t.targetSpin, t.targetSmile, t.targetSnake, t.targetSpoon, t.targetSky, t.targetSnow, t.targetSmall, t.targetSpace] },
                        { id: 'r-sounds', name: t.diagnosisRSounds, color: '#ce82ff', targets: [t.targetRaketa, t.targetRangi, t.targetRaqam, t.targetRadio, t.targetRasm, t.targetRang, t.targetRost, t.targetRux, t.targetRul, t.targetRohm] },
                        { id: 'l-sounds', name: t.diagnosisLSounds, color: '#ff4b4b', targets: [t.targetLola, t.targetLimon, t.targetLochin, t.targetLagan, t.targetLampa, t.targetLenta, t.targetLoch, t.targetLutf, t.targetLazzat, t.targetLoviya] }
                      ].find(s => s.id === selectedSoundPractice);

                      const target = soundData?.targets[currentExerciseIndex] || '';

                      const playSample = async () => {
                        if (isPlayingSample) return;
                        setIsPlayingSample(true);
                        const result = await generateSpeech(target);
                        if (result) {
                          let audioUrl = '';
                          if (result.mimeType.includes('pcm')) {
                            // Extract sample rate from mimeType if possible, default to 24000
                            const rateMatch = result.mimeType.match(/rate=(\d+)/);
                            const rate = rateMatch ? parseInt(rateMatch[1]) : 24000;
                            audioUrl = pcmToWav(result.data, rate);
                          } else {
                            audioUrl = `data:${result.mimeType};base64,${result.data}`;
                          }

                          const audio = new Audio(audioUrl);
                          audio.onended = () => {
                            setIsPlayingSample(false);
                            if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
                          };
                          audio.onerror = () => {
                            console.error("Audio playback error");
                            setIsPlayingSample(false);
                            if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
                          };
                          audio.play().catch(err => {
                            console.error("Audio play failed:", err);
                            setIsPlayingSample(false);
                            if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
                          });
                        } else {
                          setIsPlayingSample(false);
                        }
                      };

                      return (
                        <div className="bg-white rounded-3xl border-2 border-[#cad5c5] p-5 md:p-12 flex flex-col items-center gap-4 md:gap-8 shadow-xl">
                          <div className="text-center space-y-3 w-full">
                            <div className="w-16 h-16 md:w-32 md:h-32 mx-auto rounded-full flex items-center justify-center text-white bg-[#22493a] shadow-lg mb-1" style={{ backgroundColor: soundData?.color }}>
                              {selectedSoundPractice === 's-blends' ? <Speech className="w-8 h-8 md:w-16 md:h-16" /> : selectedSoundPractice === 'r-sounds' ? <Mic className="w-8 h-8 md:w-16 md:h-16" /> : <MessageCircle className="w-8 h-8 md:w-16 md:h-16" />}
                            </div>
                            
                            <div className="flex justify-center gap-2 w-full max-w-[280px] md:max-w-xs mx-auto">
                              <button 
                                onClick={() => {
                                  if (currentExerciseIndex < 9) {
                                    setCurrentExerciseIndex(prev => prev + 1);
                                    setSoundPracticeFeedback(null);
                                  } else {
                                    updateMastery(selectedSoundPractice!);
                                    setSelectedSoundPractice(null);
                                    setCurrentExerciseIndex(0);
                                    setSoundPracticeFeedback(null);
                                  }
                                }}
                                className="flex-1 py-1.5 md:py-2.5 bg-[#e0eddb] text-[#22493a] rounded-xl md:rounded-2xl font-black text-[10px] md:text-sm border-2 border-[#cad5c5] hover:border-[#22493a] transition-all active:scale-95 flex items-center justify-center gap-1 md:gap-2"
                              >
                                {t.next} <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
                              </button>
                              <button 
                                onClick={() => {
                                  setSelectedSoundPractice(null);
                                  setCurrentExerciseIndex(0);
                                  setSoundPracticeFeedback(null);
                                }}
                                className="flex-1 py-1.5 md:py-2.5 bg-white text-[#777777] rounded-xl md:rounded-2xl font-black text-[10px] md:text-sm border-2 border-[#cad5c5] hover:border-red-400 hover:text-red-500 transition-all active:scale-95 flex items-center justify-center gap-1 md:gap-2"
                              >
                                <X className="w-3 h-3 md:w-4 md:h-4" /> {t.endExercise}
                              </button>
                            </div>

                            <p className="text-[#777777] font-black uppercase tracking-widest text-[10px] md:text-sm pt-1">{t.pronounceThis}</p>
                            <div className="flex items-center justify-center gap-3 md:gap-4">
                              <h3 className="text-3xl md:text-6xl font-black text-[#22493a] tracking-tight">{target}</h3>
                              <button 
                                onClick={playSample}
                                disabled={isPlayingSample}
                                className={`p-2 md:p-4 rounded-2xl bg-[#e0eddb] border-2 border-[#cad5c5] hover:border-[#22493a] transition-all ${isPlayingSample ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}
                                title={t.playSample}
                              >
                                {isPlayingSample ? <Loader2 className="w-5 h-5 md:w-8 md:h-8 text-[#22493a] animate-spin" /> : <Play className="w-5 h-5 md:w-8 md:h-8 text-[#22493a] fill-[#22493a]" />}
                              </button>
                            </div>
                          </div>

                          <div className="w-full max-w-md">
                            <VoiceInput 
                              expectedAnswer={target}
                              onResult={(result) => {
                                const isCorrect = result.toLowerCase().includes(target.toLowerCase());
                                setSoundPracticeFeedback({ correct: isCorrect, text: result });
                                
                                if (isCorrect) {
                                  if (user) {
                                    setUser({ ...user, points: user.points + 5 });
                                  }
                                  setTimeout(() => {
                                    if (currentExerciseIndex < 9) {
                                      setCurrentExerciseIndex(prev => prev + 1);
                                      setSoundPracticeFeedback(null);
                                    } else {
                                      // Finished all 10
                                      updateMastery(selectedSoundPractice!);
                                      setSelectedSoundPractice(null);
                                      setCurrentExerciseIndex(0);
                                      setSoundPracticeFeedback(null);
                                    }
                                  }, 1500);
                                }
                              }}
                            />
                          </div>

                          {soundPracticeFeedback && (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`relative p-4 rounded-2xl font-bold text-center w-full ${soundPracticeFeedback.correct ? 'bg-[#d1f2ba] text-[#22493a]' : 'bg-[#ffdfe0] text-[#ff4b4b]'}`}
                            >
                              {soundPracticeFeedback.correct && <Confetti />}
                              {soundPracticeFeedback.correct ? t.amazing : `${t.check}: ${soundPracticeFeedback.text}`}
                            </motion.div>
                          )}



                          <PronunciationGuide 
                            sound={selectedSoundPractice === 's-blends' ? 's' : selectedSoundPractice === 'r-sounds' ? 'r' : 'l'} 
                            feedback={soundPracticeFeedback ? (soundPracticeFeedback.correct ? 'correct' : 'incorrect') : null}
                          />
                        </div>
                      );
                    })()}
                  </div>
                )}
              </motion.div>
            )}

            {view === 'progress' && (
              <motion.div key="progress" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 md:space-y-8">
                <h2 className="text-2xl md:text-3xl font-black text-[#4b4b4b]">{t.developmentMap}</h2>
                <div className="bg-white rounded-3xl border-2 border-[#cad5c5] p-6 md:p-8">
                  <h3 className="text-lg md:text-xl font-black text-[#4b4b4b] mb-4 md:mb-6 uppercase tracking-wider">
                    {t.roadmap30Days}
                  </h3>
                  <div className="flex items-center gap-3 md:gap-4 mb-6 md:mb-8">
                    <div className="flex-1 h-3 md:h-4 bg-[#e0eddb] rounded-full overflow-hidden border-2 border-[#cad5c5]">
                      <motion.div 
                        className="h-full bg-[#22493a]" 
                        initial={{ width: 0 }} 
                        animate={{ width: `${(user?.completedModulesCount || 0) / 30 * 100}%` }} 
                      />
                    </div>
                    <span className="font-black text-[#22493a] text-sm md:text-base">{user?.completedModulesCount}/30</span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {Array.from({ length: 30 }).map((_, i) => (
                      <div 
                        key={i} 
                        className={`aspect-square rounded-lg border-2 flex items-center justify-center text-[10px] font-black transition-all ${
                          i < (user?.completedModulesCount || 0)
                            ? 'bg-[#22493a] border-[#22493a] text-white'
                            : 'bg-[#e0eddb] border-[#cad5c5] text-[#777777]'
                        }`}
                      >
                        {i + 1}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-2xl font-black text-[#4b4b4b]">{t.achievements}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {DEFAULT_BADGES.map(badge => (
                      <BadgeCard 
                        key={badge.id} 
                        badge={badge} 
                        unlocked={!!user?.badges.find(b => b.id === badge.id)} 
                        t={t} 
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'chat' && (
              <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-[calc(100vh-16rem)] md:h-[calc(100vh-12rem)] flex flex-col bg-white rounded-3xl border-2 border-[#cad5c5] overflow-hidden">
                <div className="p-3 md:p-4 border-b-2 border-[#cad5c5] flex items-center gap-3 md:gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-[#ffc800] rounded-full flex items-center justify-center text-white font-bold text-sm md:text-base">Dr. S</div>
                  <div>
                    <h3 className="font-bold text-[#4b4b4b] text-sm md:text-base">{t.drSarah} ({t.roleSpecialist})</h3>
                    <p className="text-[10px] md:text-xs text-[#22493a] font-bold uppercase">{t.online}</p>
                  </div>
                </div>
                <div className="flex-1 p-4 md:p-6 space-y-4 overflow-y-auto">
                  {messages.map((msg, i) => (
                    <ChatMessage key={i} isMe={msg.isMe} text={msg.text} />
                  ))}
                </div>
                <div className="p-3 md:p-4 border-t-2 border-[#cad5c5] flex gap-3 md:gap-4 items-center">
                  <VoiceInput 
                    onResult={(text) => setChatInput(prev => prev + (prev ? ' ' : '') + text)} 
                    onPartialResult={setChatPartial}
                    language="uz-UZ"
                  />
                  <div className="flex-1 relative">
                    <input 
                      type="text" 
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder={t.chatPlaceholder} 
                      className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-4 md:px-6 py-2 md:py-3 focus:outline-none focus:border-[#22493a] text-sm md:text-base" 
                    />
                    {chatPartial && !chatInput && (
                      <div className="absolute left-4 md:left-6 top-1/2 -translate-y-1/2 text-[#777777] opacity-50 pointer-events-none font-bold text-sm md:text-base">
                        {chatPartial}
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={handleSendMessage}
                    className="bg-[#d1f2ba] text-[#22493a] p-2 md:p-3 rounded-2xl shadow-[0_4px_0_0_#a7c295] active:shadow-none active:translate-y-1 transition-all"
                  >
                    <ArrowRight className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                </div>
              </motion.div>
            )}

            {view === 'settings' && (
              <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 md:space-y-8 pb-20">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl md:text-3xl font-black text-[#4b4b4b]">{t.settingsTitle}</h2>
                  {showSuccessToast && (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }} 
                      animate={{ opacity: 1, x: 0 }} 
                      exit={{ opacity: 0, x: 20 }}
                      className="bg-[#d1f2ba] border-2 border-[#22493a] text-[#1b3a2e] px-3 md:px-4 py-1 md:py-2 rounded-xl font-bold text-xs md:text-sm flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> {showSuccessToast}
                    </motion.div>
                  )}
                </div>

                <div className="bg-white rounded-3xl border-2 border-[#cad5c5] overflow-hidden">
                  {/* Personal Info */}
                  <div className="p-6 md:p-8 border-b-2 border-[#cad5c5]">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-[#d1f2ba]/20 rounded-xl flex items-center justify-center text-[#22493a]">
                        <User className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg md:text-xl font-black text-[#4b4b4b] uppercase tracking-tight">{t.personalInfo}</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      <div className="space-y-2">
                        <label className="text-xs md:text-sm font-black text-[#777777] uppercase tracking-wider ml-1">{t.firstName}</label>
                        <input 
                          type="text" 
                          value={editFirstName}
                          onChange={(e) => setEditFirstName(e.target.value)}
                          className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-4 md:px-6 py-2 md:py-3 focus:outline-none focus:border-[#22493a] font-bold text-[#4b4b4b] text-sm md:text-base" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs md:text-sm font-black text-[#777777] uppercase tracking-wider ml-1">{t.lastName}</label>
                        <input 
                          type="text" 
                          value={editLastName}
                          onChange={(e) => setEditLastName(e.target.value)}
                          className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-4 md:px-6 py-2 md:py-3 focus:outline-none focus:border-[#22493a] font-bold text-[#4b4b4b] text-sm md:text-base" 
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-xs md:text-sm font-black text-[#777777] uppercase tracking-wider ml-1">{t.email}</label>
                        <input 
                          type="email" 
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-4 md:px-6 py-2 md:py-3 focus:outline-none focus:border-[#22493a] font-bold text-[#4b4b4b] text-sm md:text-base" 
                        />
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        if (user) {
                          setUser({ ...user, firstName: editFirstName, lastName: editLastName, email: editEmail, name: `${editFirstName} ${editLastName}` });
                          setShowSuccessToast(t.profileUpdated);
                          setTimeout(() => setShowSuccessToast(null), 3000);
                        }
                      }}
                      className="mt-6 px-6 md:px-8 py-2 md:py-3 bg-[#d1f2ba] text-[#22493a] rounded-2xl font-black shadow-[0_4px_0_0_#a7c295] active:shadow-none active:translate-y-1 transition-all uppercase tracking-wider text-sm md:text-base"
                    >
                      {t.saveChanges}
                    </button>
                  </div>

                  {/* Security */}
                  <div className="p-8 border-b-2 border-[#cad5c5]">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-[#ff4b4b]/10 rounded-xl flex items-center justify-center text-[#ff4b4b]">
                        <Settings className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black text-[#4b4b4b] uppercase tracking-tight">{t.security}</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-black text-[#777777] uppercase tracking-wider ml-1">{t.newPassword}</label>
                        <input 
                          type="password" 
                          value={editNewPassword}
                          onChange={(e) => setEditNewPassword(e.target.value)}
                          className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-6 py-3 focus:outline-none focus:border-[#22493a] font-bold text-[#4b4b4b]" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-black text-[#777777] uppercase tracking-wider ml-1">{t.confirmPassword}</label>
                        <input 
                          type="password" 
                          value={editConfirmPassword}
                          onChange={(e) => setEditConfirmPassword(e.target.value)}
                          className="w-full bg-[#e0eddb] border-2 border-[#cad5c5] rounded-2xl px-6 py-3 focus:outline-none focus:border-[#22493a] font-bold text-[#4b4b4b]" 
                        />
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        if (editNewPassword && editNewPassword === editConfirmPassword) {
                          setShowSuccessToast(t.passwordChanged);
                          setEditNewPassword('');
                          setEditConfirmPassword('');
                          setTimeout(() => setShowSuccessToast(null), 3000);
                        }
                      }}
                      className="mt-6 px-8 py-3 bg-[#ff4b4b] text-white rounded-2xl font-black shadow-[0_4px_0_0_#d33131] active:shadow-none active:translate-y-1 transition-all uppercase tracking-wider"
                    >
                      {t.saveChanges}
                    </button>
                  </div>

                  {/* Other Settings */}
                  <div className="p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-[#22493a]/10 rounded-xl flex items-center justify-center text-[#22493a]">
                        <Settings className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black text-[#4b4b4b] uppercase tracking-tight">{t.languageAndScript}</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                      <button 
                        onClick={() => setLanguage('uz-latn')}
                        className={`p-4 rounded-2xl border-2 font-bold transition-all flex items-center justify-between ${
                          language === 'uz-latn' 
                            ? 'border-[#22493a] bg-[#e0eddb] text-[#22493a]' 
                            : 'border-[#cad5c5] hover:border-[#22493a]'
                        }`}
                      >
                        {t.settingsLatin}
                        {language === 'uz-latn' && <CheckCircle2 className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => setLanguage('uz-cyrl')}
                        className={`p-4 rounded-2xl border-2 font-bold transition-all flex items-center justify-between ${
                          language === 'uz-cyrl' 
                            ? 'border-[#22493a] bg-[#e0eddb] text-[#22493a]' 
                            : 'border-[#cad5c5] hover:border-[#22493a]'
                        }`}
                      >
                        {t.settingsCyrillic}
                        {language === 'uz-cyrl' && <CheckCircle2 className="w-5 h-5" />}
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-[#e0eddb] rounded-2xl border-2 border-[#cad5c5]">
                        <div className="flex items-center gap-3">
                          <MessageSquare className="text-[#777777]" />
                          <span className="font-bold text-[#4b4b4b]">{t.notifications}</span>
                        </div>
                        <button 
                          onClick={() => user && setUser({ ...user, settings: { ...user.settings, notificationsEnabled: !user.settings.notificationsEnabled } })}
                          className={`w-14 h-8 rounded-full transition-all relative ${user?.settings.notificationsEnabled ? 'bg-[#22493a]' : 'bg-[#cad5c5]'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${user?.settings.notificationsEnabled ? 'left-7' : 'left-1'}`} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-[#e0eddb] rounded-2xl border-2 border-[#cad5c5]">
                        <div className="flex items-center gap-3">
                          <Sparkles className="text-[#777777]" />
                          <span className="font-bold text-[#4b4b4b]">{t.darkMode}</span>
                        </div>
                        <button 
                          onClick={() => user && setUser({ ...user, settings: { ...user.settings, darkMode: !user.settings.darkMode } })}
                          className={`w-14 h-8 rounded-full transition-all relative ${user?.settings.darkMode ? 'bg-[#22493a]' : 'bg-[#cad5c5]'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${user?.settings.darkMode ? 'left-7' : 'left-1'}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t-2 border-[#cad5c5] px-6 py-3 flex justify-between items-center z-40 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
        <button 
          onClick={() => setView('home')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'home' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <Home className={`w-6 h-6 ${view === 'home' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navHome}</span>
        </button>
        <button 
          onClick={() => setView('learn')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'learn' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <BookOpen className={`w-6 h-6 ${view === 'learn' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navLearn}</span>
        </button>
        <button 
          onClick={() => setView('sounds')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'sounds' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <Mic className={`w-6 h-6 ${view === 'sounds' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navSounds}</span>
        </button>
        <button 
          onClick={() => setView('progress')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'progress' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <BarChart3 className={`w-6 h-6 ${view === 'progress' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navProgress}</span>
        </button>
        <button 
          onClick={() => setView('chat')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'chat' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <MessageSquare className={`w-6 h-6 ${view === 'chat' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navChat}</span>
        </button>
        <button 
          onClick={() => setView('settings')} 
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'settings' ? 'text-[#22493a]' : 'text-[#777777]'}`}
        >
          <Settings className={`w-6 h-6 ${view === 'settings' ? 'fill-[#22493a]/10' : ''}`} />
          <span className="text-[10px] font-black uppercase tracking-tighter">{t.navSettings}</span>
        </button>
      </nav>

      <AnimatePresence>
        {currentModule && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-white flex flex-col">
            <div className="h-20 border-b-2 border-[#cad5c5] px-8 flex items-center justify-between">
              <button onClick={() => setShowExitConfirm(true)} className="p-2 hover:bg-[#e0eddb] rounded-xl"><ChevronRight className="rotate-180 w-8 h-8 text-[#777777]" /></button>
              <div className="flex-1 max-w-2xl mx-8"><div className="h-4 bg-[#cad5c5] rounded-full overflow-hidden"><div className="h-full bg-[#22493a] w-1/2" /></div></div>
              <div className="flex items-center gap-2"><Heart className="text-[#ff4b4b] w-6 h-6 fill-[#ff4b4b]" /><span className="font-bold text-[#ff4b4b]">{user?.hearts || 0}</span></div>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 text-center overflow-y-auto">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-2xl w-full mx-auto">
                <h2 className="text-3xl md:text-4xl font-black text-[#4b4b4b] mb-6 md:mb-8">{currentModule.title}</h2>
                
                <div className="bg-[#e0eddb] rounded-3xl p-6 md:p-12 border-2 border-[#cad5c5] mb-8 md:mb-12 flex flex-col items-center justify-center relative overflow-hidden">
                  {/* Status Indicator */}
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    {isRecording && (
                      <motion.div 
                        animate={{ opacity: [1, 0.5, 1] }} 
                        transition={{ duration: 1, repeat: Infinity }}
                        className="flex items-center gap-2 px-3 py-1 bg-[#ff4b4b] text-white text-xs font-black rounded-full uppercase tracking-widest"
                      >
                        <div className="w-2 h-2 bg-white rounded-full" />
                        REC
                      </motion.div>
                    )}
                    {isEvaluating && (
                      <div className="flex items-center gap-2 px-3 py-1 bg-[#22493a] text-white text-xs font-black rounded-full uppercase tracking-widest">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        AI
                      </div>
                    )}
                  </div>

                  {(currentModule.type === 'performance' || currentModule.targetImage || currentModule.targetIcon) && (
                    <div className="w-full mb-6 md:mb-8 flex flex-col items-center">
                      <motion.div 
                        animate={isRecording ? { scale: [1, 1.05, 1], borderColor: ['#22493a', '#ff4b4b', '#22493a'] } : {}}
                        transition={{ duration: 0.5, repeat: Infinity }}
                        className={`bg-white p-6 md:p-8 rounded-3xl border-4 shadow-xl mb-6 flex flex-col items-center min-w-[220px] md:min-w-[280px] transition-colors ${
                          evaluationFeedback?.isCorrect ? 'border-[#22493a] bg-[#f0fff4]' : 
                          evaluationFeedback?.isCorrect === false ? 'border-[#ff4b4b] bg-[#fff5f5]' : 
                          'border-[#22493a]'
                        }`}
                      >
                        {currentModule.targetImage ? (
                          <img src={currentModule.targetImage} alt="Target" className="w-24 h-24 md:w-48 md:h-48 object-cover rounded-2xl mb-4 border-2 border-[#cad5c5]" referrerPolicy="no-referrer" />
                        ) : currentModule.targetIcon ? (
                          <motion.div 
                            animate={isRecording ? { rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] } : { rotate: [0, 5, -5, 0] }}
                            transition={{ duration: isRecording ? 0.3 : 2, repeat: Infinity }}
                            className={`w-20 h-20 md:w-32 md:h-32 rounded-full flex items-center justify-center mb-4 transition-colors ${
                              isRecording ? 'bg-[#ffdfe0]' : 'bg-[#d1f2ba]'
                            }`}
                          >
                            {currentModule.targetIcon === 'Rocket' ? (
                              <Rocket className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : currentModule.targetIcon === 'Sun' ? (
                              <Sun className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : currentModule.targetIcon === 'Apple' ? (
                              <Apple className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : currentModule.targetIcon === 'Book' ? (
                              <Book className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : currentModule.targetIcon === 'Star' ? (
                              <Star className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : currentModule.targetIcon === 'Speech' ? (
                              <Speech className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            ) : (
                              <Sparkles className={`w-10 h-10 md:w-16 md:h-16 ${isRecording ? 'text-[#ff4b4b]' : 'text-[#22493a]'}`} />
                            )}
                          </motion.div>
                        ) : null}
                        <p className="text-xs md:text-sm font-black text-[#777777] uppercase tracking-widest mb-2">{t.pronounceThis}</p>
                        <h3 className="text-3xl md:text-5xl font-black text-[#22493a] tracking-tight mb-2">{currentModule.expectedAnswer}</h3>
                        {userAnswerPartial && (
                          <p className="text-lg font-bold text-[#777777] italic">"{userAnswerPartial}..."</p>
                        )}
                        
                        {/* Pronunciation Guide */}
                        {currentModule.sound && (
                          <div className="mt-8 flex flex-col items-center">
                            <p className="text-xs font-black text-[#777777] uppercase tracking-widest mb-3">{t.pronunciationGuide}</p>
                            <PronunciationGuide sound={currentModule.sound} isAnimating={isRecording} />
                          </div>
                        )}
                      </motion.div>
                    </div>
                  )}

                  {currentModule.type === 'video' && currentModule.youtubeId ? (
                    <div className="w-full mb-6 flex flex-col items-center">
                      <div className="w-full rounded-2xl overflow-hidden shadow-lg mb-4 aspect-video">
                        <iframe 
                          key={videoKey}
                          width="100%" 
                          height="100%" 
                          src={`https://www.youtube.com/embed/${currentModule.youtubeId}?autoplay=1`} 
                          title="YouTube video player" 
                          frameBorder="0" 
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                          allowFullScreen
                        ></iframe>
                      </div>
                      <button 
                        onClick={() => setVideoKey(prev => prev + 1)}
                        className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-[#cad5c5] rounded-xl font-bold text-[#4b4b4b] hover:bg-[#e0eddb] transition-colors"
                      >
                        <RotateCcw className="w-5 h-5" />
                        {t.watchAgain}
                      </button>
                    </div>
                  ) : (
                    !(currentModule.type === 'performance' || currentModule.targetImage || currentModule.targetIcon) && (
                      currentModule.type === 'video' ? <Play className="w-12 h-12 text-[#22493a] fill-[#22493a] mb-4" /> : <Gamepad2 className="w-20 h-20 md:w-24 md:h-24 text-[#22493a] mb-4" />
                    )
                  )}
                  <p className="text-xl md:text-2xl font-bold text-[#4b4b4b] mb-6 md:mb-8">{currentModule.content}</p>

                  {currentModule.question && (
                    <div className="w-full bg-[#d1f2ba] p-4 md:p-6 rounded-2xl mb-6 border-2 border-[#22493a] text-left">
                      <h3 className="font-black text-[#22493a] mb-2 uppercase tracking-tight text-sm">{t.question}</h3>
                      <p className="text-lg md:text-xl font-bold text-[#4b4b4b]">{currentModule.question}</p>
                    </div>
                  )}
                  
                  {/* Speaking Controls - Always Visible & Centered on Mobile */}
                  <div className="w-full mt-4 flex flex-col items-center gap-4">
                    <div className={`w-full flex gap-3 items-center justify-center ${currentModule.type === 'performance' ? 'flex-col md:flex-row' : ''}`}>
                      <VoiceInput 
                        onResult={(text) => {
                          setUserAnswer(text);
                          if (currentModule.type === 'performance' || currentModule.targetImage || currentModule.targetIcon) {
                            handleEvaluate(text);
                          }
                        }} 
                        onPartialResult={setUserAnswerPartial}
                        onStateChange={setIsRecording}
                        language="uz-UZ"
                        className="flex-shrink-0"
                        size={currentModule.type === 'performance' ? 'lg' : 'md'}
                      />
                      <div className="flex-1 w-full max-w-md relative flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                            placeholder={t.enterAnswer}
                            className="w-full p-3 md:p-4 rounded-2xl border-2 border-[#cad5c5] text-lg md:text-xl font-bold text-[#4b4b4b] focus:border-[#22493a] focus:outline-none bg-white shadow-sm"
                            disabled={isEvaluating}
                          />
                          {userAnswerPartial && !userAnswer && (
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777777] opacity-50 pointer-events-none font-bold text-lg md:text-xl">
                              {userAnswerPartial}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleEvaluate()}
                          disabled={isEvaluating || !userAnswer.trim()}
                          className="bg-[#22493a] text-white p-3 md:p-4 rounded-2xl font-black text-sm md:text-base hover:bg-[#1b3a2e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[80px]"
                        >
                          {isEvaluating ? <Loader2 className="w-5 h-5 animate-spin" /> : t.check}
                        </button>
                      </div>
                    </div>
                    
                    {/* Status Text */}
                    <p className="text-sm font-black text-[#777777] uppercase tracking-widest h-5">
                      {isRecording ? "Eshityapman..." : isEvaluating ? "Tahlil qilinyapti..." : evaluationFeedback ? "" : "Gapirishga tayyorlaning"}
                    </p>
                  </div>
                </div>

                {evaluationFeedback && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} 
                    animate={{ opacity: 1, y: 0 }}
                    className={`w-full p-4 rounded-2xl border-2 mb-8 ${
                      evaluationFeedback.isCorrect 
                        ? 'bg-[#d1f2ba] border-[#22493a] text-[#1b3a2e]' 
                        : 'bg-[#ffdfe0] border-[#ff4b4b] text-[#ea2b2b]'
                    }`}
                  >
                    <p className="font-bold text-lg">{evaluationFeedback.message}</p>
                  </motion.div>
                )}

                {currentModule.tasks && (
                  <div className="w-full text-left space-y-4 mb-8">
                    <p className="font-black text-[#777777] uppercase tracking-widest text-xs mb-4">{t.tasks || 'VAZIFALAR'}</p>
                    {[...currentModule.tasks].sort((a, b) => a.priority - b.priority).map(task => (
                      <div key={task.id} className="bg-white p-4 rounded-2xl border-2 border-[#cad5c5] flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full ${
                            task.priority === 1 ? 'bg-[#ff4b4b]' : 
                            task.priority === 2 ? 'bg-[#ffc800]' : 'bg-[#22493a]'
                          }`} />
                          <span className="font-bold text-[#4b4b4b]">{task.title}</span>
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {[1, 2, 3].map(p => (
                            <button
                              key={p}
                              onClick={() => handleTaskPriorityChange(task.id, p)}
                              className={`w-8 h-8 rounded-lg text-xs font-black transition-all ${
                                task.priority === p ? 'bg-[#4b4b4b] text-white' : 'bg-[#e0eddb] text-[#777777] hover:bg-[#cad5c5]'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setShowExitConfirm(true)} className="py-4 bg-white border-2 border-[#cad5c5] rounded-2xl font-bold text-xl text-[#4b4b4b]">{t.skip}</button>
                  <button 
                    onClick={handleEvaluate} 
                    disabled={isEvaluating || !userAnswer.trim()}
                    className={`py-4 text-white rounded-2xl font-bold text-xl transition-all ${
                      isEvaluating || !userAnswer.trim() 
                        ? 'bg-[#cad5c5] text-[#afafaf]' 
                        : 'bg-[#22493a] shadow-[0_4px_0_0_#1b3a2e] hover:bg-[#1b3a2e]'
                    }`}
                  >
                    {isEvaluating ? t.checking : t.check}
                  </button>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Celebration Overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#22493a]/90 pointer-events-none"
          >
            <motion.div 
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              className="text-center text-white"
            >
              <Sparkles className="w-32 h-32 mx-auto mb-6" />
              <h2 className="text-6xl font-black mb-2 tracking-tighter">{t.moduleComplete}</h2>
              <p className="text-3xl font-bold">{t.earnedXP.replace('{xp}', earnedXP.toString())}</p>
              
              {unlockedBadge && (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="mt-8 bg-white p-6 rounded-3xl border-4 border-[#ce82ff] text-[#4b4b4b]"
                >
                  <Mic className="w-16 h-16 text-[#ce82ff] mx-auto mb-2" />
                  <h3 className="text-2xl font-black uppercase tracking-tighter">{t.newBadge}</h3>
                  <p className="text-xl font-bold">{unlockedBadge.name}</p>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmationModal 
        isOpen={showExitConfirm} 
        onConfirm={() => {
          setShowExitConfirm(false);
          setCurrentModule(null);
          setUserAnswer('');
          setEvaluationFeedback(null);
        }}
        onCancel={() => setShowExitConfirm(false)}
        t={t}
      />
    </div>
  );
}
