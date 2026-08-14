export type UserRole = 'child' | 'parent' | 'specialist';

export interface Diagnosis {
  id: string;
  name: string;
  description: string;
  category: 'speech' | 'hearing';
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: number; // 1: High, 2: Medium, 3: Low
}

export interface Module {
  id: string;
  diagnosisId: string;
  title: string;
  type: 'theory' | 'video' | 'exercise' | 'performance' | 'game' | 'test' | 'progress';
  content: string;
  points: number;
  completed: boolean;
  day: number;
  tasks?: Task[];
  expectedAnswer?: string;
  youtubeId?: string;
  question?: string;
  targetImage?: string;
  targetIcon?: string;
  sound?: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface MasteryLevel {
  soundId: string;
  level: number; // 0: Not started, 1: Learning, 2: Mastering, 3: Mastered
  nextReviewDate?: string; // ISO string
  lastPracticeDate?: string; // ISO string
  intervalDays: number; // For SRS (1, 3, 7, etc.)
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  name: string; // Keep for backward compatibility or derived use
  role: UserRole;
  diagnosis?: string;
  points: number;
  streak: number;
  level: number;
  progress: number; // 0-100
  badges: Badge[];
  completedModulesCount: number;
  messageCount: number;
  hearts: number;
  masteryLevels: MasteryLevel[];
  settings: {
    notificationsEnabled: boolean;
    darkMode: boolean;
  };
}

export const DEFAULT_BADGES: Badge[] = [
  { id: 'first-step', name: 'Birinchi qadam', description: 'Birinchi mashqni bajaring', icon: 'Footprints' },
  { id: 'streak-3', name: '3 kunlik davomiylik', description: 'Ketma-ket 3 kun mashq qiling', icon: 'Flame' },
  { id: 'sound-master', name: 'Tovush ustasi', description: 'Maxsus tovush modulini o\'zlashtiring', icon: 'Mic' },
  { id: 'week-warrior', name: 'Hafta qahramoni', description: 'To\'liq bir hafta mashqlarni bajaring', icon: 'Calendar' },
  { id: 'level-up', name: 'Yangi daraja', description: '5-darajaga yeting', icon: 'ArrowUpCircle' },
  { id: 'points-500', name: 'Ballar yig\'uvchi', description: '500 ball to\'plang', icon: 'Trophy' },
  { id: 'module-master', name: 'Modul ustasi', description: '10 ta modulni yakunlang', icon: 'Star' },
  { id: 'social-butterfly', name: 'Muloqot ustasi', description: 'Chatda 5 ta xabar yuboring', icon: 'MessageCircle' },
];

export const DIAGNOSES: Diagnosis[] = [
  // Speech Development
  { id: 'dyslalia', name: 'Dislaliya', description: 'Tovush talaffuzi buzilishi', category: 'speech' },
  { id: 'dysarthria', name: 'Dizartriya', description: 'Nutqning motor buzilishi', category: 'speech' },
  { id: 'rhinolalia', name: 'Rinolaliya', description: 'Burun nutqi buzilishi', category: 'speech' },
  { id: 'alalia', name: 'Alaliya', description: 'Nutq rivojlanmaganligi', category: 'speech' },
  { id: 'logoneurosis', name: 'Logonevroz', description: 'Duduqlanish/Nutq xavotiri', category: 'speech' },
  { id: 'nrr', name: 'NRR', description: 'Nutqiy rivojlanishda orqada qolish', category: 'speech' },
  { id: 'dysgraphia', name: 'Dizgrafiya', description: 'Yozuv buzilishi', category: 'speech' },
  { id: 'dyslexia', name: 'Dizleksiya', description: 'O\'qish buzilishi', category: 'speech' },
  { id: 's-blends', name: 'S-birikmalar', description: 'S tovushi birikmalari', category: 'speech' },
  { id: 'r-sounds', name: 'R tovushi', description: 'R tovushi talaffuzi', category: 'speech' },
  { id: 'l-sounds', name: 'L tovushi', description: 'L tovushi talaffuzi', category: 'speech' },
  
  // Hearing Development
  { id: 'deaf', name: 'Kar', description: 'Eshitish qobiliyati butunlay yo\'qligi', category: 'hearing' },
  { id: 'hard-of-hearing', name: 'Zaif eshituvchi', description: 'Eshitish qobiliyati qisman yo\'qligi', category: 'hearing' },
  { id: 'cochlear-implant', name: 'Koxlear implantant foydalanuvchisi', description: 'Implant yordamida eshitish', category: 'hearing' },
];
