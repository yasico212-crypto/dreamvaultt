import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Video,
  Wallet,
  Flame,
  CheckSquare,
  Trophy,
  Image as ImageIcon,
  BarChart3,
  Sun,
  Moon,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Upload,
  Star,
  Calendar,
  Clock,
  DollarSign,
  Target,
  Award,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Menu,
  SlidersHorizontal,
  PiggyBank,
  CheckCircle2,
  Circle,
  Quote
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

// --- UTILITY FUNCTIONS ---
const formatKZT = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('ru-KZ', {
    maximumFractionDigits: 0
  }).format(num) + ' ₸';
};

const getTodayStr = () => {
  const d = new Date();
  return d.toISOString().split('T')[0];
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getLastNDays = (n) => {
  const dates = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
};

const MOTIVATIONAL_QUOTES = [
  "Elegance is discipline made visible. Build your empire one frame at a time.",
  "Your future self is watching your daily habits today.",
  "Consistency turns quiet mornings into extraordinary milestones.",
  "Create with intention, save with vision, live with grace.",
  "Every completed project brings your dream life closer into focus."
];

const DEFAULT_STORAGE_KEY = 'dreamvault_app_state_v1';

const INITIAL_STATE = {
  userName: 'Creator',
  theme: 'light',
  dreams: [], // { id, title, image, targetAmount, savedAmount, targetDate, description, isMain, isAchieved }
  projects: [], // { id, brand, title, contentType, price, receivedDate, deadline, status, savedAllocation }
  transactions: [], // { id, title, amount, savingsAmount, date, category, type: 'income'|'expense', comment, projectId? }
  habits: [], // { id, name, category, completedDates: ['YYYY-MM-DD'] }
  tasks: [], // { id, title, date, priority: 'High'|'Medium'|'Low', timeframe: 'Daily'|'Weekly'|'Monthly', completed }
  visionBoard: [], // { id, title, image, quote, category }
  unlockedAchievements: [] // ['first_1k', ...]
};

const ACHIEVEMENT_DEFS = [
  {
    id: 'first_1k',
    title: 'First 1,000 ₸',
    description: 'Earned your very first 1,000 ₸ in total income.',
    icon: Sparkles,
    check: (stats) => stats.totalEarnings >= 1000
  },
  {
    id: 'first_10k',
    title: 'First 10,000 ₸',
    description: 'Reached 10,000 ₸ in cumulative earnings.',
    icon: Wallet,
    check: (stats) => stats.totalEarnings >= 10000
  },
  {
    id: 'first_50k',
    title: 'First 50,000 ₸',
    description: 'Crossed the 50,000 ₸ milestone. Momentum is building!',
    icon: Award,
    check: (stats) => stats.totalEarnings >= 50000
  },
  {
    id: 'first_200k',
    title: '200,000 ₸ Creator',
    description: 'Achieved 200,000 ₸ in total earnings.',
    icon: Trophy,
    check: (stats) => stats.totalEarnings >= 200000
  },
  {
    id: 'first_client',
    title: 'First UGC Client',
    description: 'Added your first brand project to UGC Studio.',
    icon: Video,
    check: (stats) => stats.totalProjects >= 1
  },
  {
    id: 'first_paid',
    title: 'First Paid Project',
    description: 'Completed and received payment for a UGC project.',
    icon: CheckCircle2,
    check: (stats) => stats.completedOrders >= 1
  },
  {
    id: 'five_orders',
    title: '5 Completed Orders',
    description: 'Delivered and got paid for 5 brand collaborations.',
    icon: Star,
    check: (stats) => stats.completedOrders >= 5
  },
  {
    id: 'first_dream',
    title: 'First Dream Achieved',
    description: 'Fully funded or marked your first dream as achieved.',
    icon: Target,
    check: (stats) => stats.achievedDreamsCount >= 1
  },
  {
    id: 'habit_streak_7',
    title: '7-Day Discipline',
    description: 'Logged habit completions across 7 distinct days.',
    icon: Flame,
    check: (stats) => stats.activeHabitDays >= 7
  }
];

const PROJECT_STATUSES = [
  'Idea',
  'In Progress',
  'Filming',
  'Editing',
  'Sent to Client',
  'Paid',
  'Cancelled'
];

const STATUS_STYLES = {
  'Idea': 'bg-stone-200/80 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  'In Progress': 'bg-amber-100/90 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  'Filming': 'bg-orange-100/90 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
  'Editing': 'bg-yellow-100/90 text-yellow-800 dark:bg-yellow-950/70 dark:text-yellow-300',
  'Sent to Client': 'bg-blue-100/80 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
  'Paid': 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  'Cancelled': 'bg-rose-100/80 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
};

// --- REUSABLE UI COMPONENTS ---

const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
      <div
        className={`w-full ${maxWidth} rounded-3xl bg-[#FAF7F2] dark:bg-[#1E1A18] border border-[#E6DFD3] dark:border-[#332C28] shadow-2xl overflow-hidden transition-all`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD3] dark:border-[#332C28]">
          <h3 className="text-lg font-semibold tracking-tight text-[#2C221E] dark:text-[#F5EFE6]">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-[#7A6B63] hover:bg-[#EFE9DF] dark:hover:bg-[#2B2522] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center p-10 rounded-3xl border border-dashed border-[#D8CEBE] dark:border-[#3A322D] bg-[#F5F0E6]/50 dark:bg-[#1C1816]/60">
    <div className="w-14 h-14 rounded-2xl bg-[#EFE7D8] dark:bg-[#2A2320] flex items-center justify-center text-[#B08D57] mb-4 shadow-sm">
      <Icon className="w-7 h-7" />
    </div>
    <h4 className="text-lg font-semibold text-[#2C221E] dark:text-[#F5EFE6] mb-1.5">{title}</h4>
    <p className="text-sm text-[#7A6B63] dark:text-[#A3968E] max-w-md mb-5 leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] hover:bg-[#2C221E] dark:bg-[#C6A26B] dark:hover:bg-[#B59058] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium transition-all shadow-sm"
      >
        <Plus className="w-4 h-4" />
        {actionLabel}
      </button>
    )}
  </div>
);

// --- MAIN APPLICATION ---
export default function App() {
  // Load state safely from LocalStorage
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(DEFAULT_STORAGE_KEY);
      if (saved) {
        return { ...INITIAL_STATE, ...JSON.parse(saved) };
      }
    } catch (err) {
      console.error('Failed to parse DREAMVAULT storage:', err);
    }
    return INITIAL_STATE;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chartRange, setChartRange] = useState(7); // 7 or 30 days
  const [toastQueue, setToastQueue] = useState([]);
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(state.userName);

  // Modals State
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [dreamModalOpen, setDreamModalOpen] = useState(false);
  const [editingDream, setEditingDream] = useState(null);
  const [fundDreamModal, setFundDreamModal] = useState(null); // dream object

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [editingVision, setEditingVision] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null); // { title, message, onConfirm }

  const fileInputRef = useRef(null);

  // Sync to LocalStorage & Theme class
  useEffect(() => {
    try {
      localStorage.setItem(DEFAULT_STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Storage save error:', err);
    }
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state]);

  const addToast = (title, subtitle, type = 'info') => {
    const id = Date.now() + Math.random();
    setToastQueue((prev) => [...prev, { id, title, subtitle, type }]);
    setTimeout(() => {
      setToastQueue((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // --- DERIVED FINANCIAL & PRODUCTIVITY METRICS ---
  const metrics = useMemo(() => {
    const today = getTodayStr();
    const currentMonthPrefix = today.slice(0, 7); // YYYY-MM

    // Income & Expense from transactions
    let totalEarnings = 0;
    let totalSavingsFromTransactions = 0;
    let totalExpenses = 0;
    let monthlyEarnings = 0;

    state.transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const sav = Number(tx.savingsAmount) || 0;
      if (tx.type === 'income') {
        totalEarnings += amt;
        totalSavingsFromTransactions += sav;
        if (tx.date && tx.date.startsWith(currentMonthPrefix)) {
          monthlyEarnings += amt;
        }
      } else if (tx.type === 'expense') {
        totalExpenses += amt;
      }
    });

    // Savings allocated directly into dreams
    const dreamsSavedTotal = state.dreams.reduce(
      (sum, d) => sum + (Number(d.savedAmount) || 0),
      0
    );

    // Total Savings is the maximum of tracked transaction savings or allocated dream funds,
    // ensuring adding money to a dream or allocating savings from income always reflects accurately.
    const totalSavings = Math.max(totalSavingsFromTransactions, dreamsSavedTotal);
    const unallocatedSavings = Math.max(0, totalSavingsFromTransactions - dreamsSavedTotal);
    const availableBalance = Math.max(0, totalEarnings - totalSavingsFromTransactions - totalExpenses);

    // Projects stats
    const paidProjects = state.projects.filter((p) => p.status === 'Paid');
    const completedOrders = paidProjects.length;
    const expectedIncome = state.projects
      .filter((p) => p.status !== 'Paid' && p.status !== 'Cancelled')
      .reduce((sum, p) => sum + (Number(p.price) || 0), 0);
    const actualProjectIncome = paidProjects.reduce(
      (sum, p) => sum + (Number(p.price) || 0),
      0
    );

    // Main Dream
    const mainDream =
      state.dreams.find((d) => d.isMain && !d.isAchieved) ||
      state.dreams.find((d) => !d.isAchieved) ||
      state.dreams[0] ||
      null;

    const remainingToGoal = mainDream
      ? Math.max(0, (Number(mainDream.targetAmount) || 0) - (Number(mainDream.savedAmount) || 0))
      : 0;

    const mainDreamProgress =
      mainDream && Number(mainDream.targetAmount) > 0
        ? Math.min(100, Math.round(((Number(mainDream.savedAmount) || 0) / Number(mainDream.targetAmount)) * 100))
        : 0;

    // Tasks today
    const todaysTasks = state.tasks.filter(
      (t) => t.date === today || (t.timeframe === 'Daily' && !t.date)
    );
    const completedTodayCount = todaysTasks.filter((t) => t.completed).length;
    const todayTaskProgress =
      todaysTasks.length > 0 ? Math.round((completedTodayCount / todaysTasks.length) * 100) : 0;

    // Habit stats
    const uniqueHabitDates = new Set();
    state.habits.forEach((h) => {
      (h.completedDates || []).forEach((d) => uniqueHabitDates.add(d));
    });

    const achievedDreamsCount = state.dreams.filter(
      (d) => d.isAchieved || (Number(d.targetAmount) > 0 && Number(d.savedAmount) >= Number(d.targetAmount))
    ).length;

    return {
      totalEarnings,
      totalSavings,
      dreamsSavedTotal,
      unallocatedSavings,
      totalExpenses,
      availableBalance,
      monthlyEarnings,
      completedOrders,
      expectedIncome,
      actualProjectIncome,
      totalProjects: state.projects.length,
      mainDream,
      remainingToGoal,
      mainDreamProgress,
      todaysTasks,
      todayTaskProgress,
      achievedDreamsCount,
      activeHabitDays: uniqueHabitDates.size
    };
  }, [state.transactions, state.dreams, state.projects, state.tasks, state.habits]);

  // --- AUTOMATIC ACHIEVEMENT UNLOCKING ---
  useEffect(() => {
    const newlyUnlocked = [];
    ACHIEVEMENT_DEFS.forEach((ach) => {
      if (!state.unlockedAchievements.includes(ach.id) && ach.check(metrics)) {
        newlyUnlocked.push(ach);
      }
    });

    if (newlyUnlocked.length > 0) {
      setState((prev) => ({
        ...prev,
        unlockedAchievements: [
          ...prev.unlockedAchievements,
          ...newlyUnlocked.map((a) => a.id)
        ]
      }));
      newlyUnlocked.forEach((ach) => {
        addToast(`Achievement Unlocked: ${ach.title}`, ach.description, 'achievement');
      });
    }
  }, [metrics, state.unlockedAchievements]);

  // --- CHART DATA ---
  const earningsChartData = useMemo(() => {
    const days = getLastNDays(chartRange);
    return days.map((dateStr) => {
      const dayIncome = state.transactions
        .filter((t) => t.type === 'income' && t.date === dateStr)
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      const label = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      });
      return { date: label, earnings: dayIncome };
    });
  }, [state.transactions, chartRange]);

  const monthlyFinanceData = useMemo(() => {
    const monthsMap = {};
    // Ensure last 6 months appear on chart even if zero
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      monthsMap[key] = { month: label, income: 0, expenses: 0, savings: 0 };
    }

    state.transactions.forEach((tx) => {
      if (!tx.date) return;
      const key = tx.date.slice(0, 7);
      if (!monthsMap[key]) {
        const d = new Date(tx.date + 'T00:00:00');
        const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        monthsMap[key] = { month: label, income: 0, expenses: 0, savings: 0 };
      }
      const amt = Number(tx.amount) || 0;
      const sav = Number(tx.savingsAmount) || 0;
      if (tx.type === 'income') {
        monthsMap[key].income += amt;
        monthsMap[key].savings += sav;
      } else {
        monthsMap[key].expenses += amt;
      }
    });

    let cumulativeSavings = 0;
    return Object.keys(monthsMap)
      .sort()
      .map((k) => {
        cumulativeSavings += monthsMap[k].savings;
        return {
          ...monthsMap[k],
          cumulativeSavings
        };
      });
  }, [state.transactions]);

  // --- WEEKLY REVIEW DATA ---
  const weeklyReview = useMemo(() => {
    const last7 = getLastNDays(7);
    const weekSet = new Set(last7);

    const weekIncome = state.transactions
      .filter((t) => t.type === 'income' && weekSet.has(t.date))
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const weekPaidProjects = state.projects.filter(
      (p) => p.status === 'Paid' && (weekSet.has(p.deadline) || weekSet.has(p.receivedDate))
    ).length;

    const weekCompletedTasks = state.tasks.filter(
      (t) => t.completed && (!t.date || weekSet.has(t.date))
    ).length;

    let weekHabitCheckins = 0;
    const dayScores = {};
    last7.forEach((d) => (dayScores[d] = 0));

    state.habits.forEach((h) => {
      (h.completedDates || []).forEach((d) => {
        if (weekSet.has(d)) {
          weekHabitCheckins++;
          dayScores[d] = (dayScores[d] || 0) + 1;
        }
      });
    });

    state.tasks.forEach((t) => {
      if (t.completed && t.date && weekSet.has(t.date)) {
        dayScores[t.date] = (dayScores[t.date] || 0) + 1;
      }
    });

    const sortedDays = Object.entries(dayScores).sort((a, b) => b[1] - a[1]);
    const mostProductiveDay =
      sortedDays[0] && sortedDays[0][1] > 0
        ? new Date(sortedDays[0][0] + 'T00:00:00').toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
          })
        : 'No activity logged yet';

    // Generate smart, encouraging recommendations based on real user data
    const recommendations = [];
    if (state.projects.filter((p) => p.status === 'Sent to Client').length > 0) {
      recommendations.push(
        'Follow up gently with clients on projects marked "Sent to Client" to convert pending work into Paid income.'
      );
    }
    if (state.projects.length === 0) {
      recommendations.push(
        'Pitch 3–5 brands this week and log your first UGC collaboration inside UGC Studio.'
      );
    }
    if (metrics.mainDream && metrics.mainDreamProgress < 100) {
      recommendations.push(
        `Allocate at least 20–30% of every new UGC payout directly toward "${metrics.mainDream.title}".`
      );
    }
    if (state.habits.length > 0 && weekHabitCheckins < state.habits.length * 4) {
      recommendations.push(
        'Focus on completing your top 2 core habits (like UGC Work & Daily Planning) first thing in the morning.'
      );
    }
    if (recommendations.length === 0) {
      recommendations.push(
        'Maintain your balanced rhythm: review your Monthly Goals and set 3 high-impact priorities for Monday.'
      );
    }

    return {
      weekIncome,
      weekPaidProjects,
      weekCompletedTasks,
      weekHabitCheckins,
      mostProductiveDay,
      recommendations
    };
  }, [state, metrics]);

  // --- CRUD HANDLERS ---

  // 1. Transactions & Quick Add Income
  const handleSaveTransaction = (txData) => {
    setState((prev) => {
      let updatedDreams = [...prev.dreams];
      const savingsAmt = txData.type === 'income' ? Number(txData.savingsAmount) || 0 : 0;

      // If user chose to allocate savings directly to a specific dream on creation
      if (!txData.id && savingsAmt > 0 && txData.targetDreamId) {
        updatedDreams = updatedDreams.map((d) => {
          if (d.id === txData.targetDreamId) {
            const newSaved = (Number(d.savedAmount) || 0) + savingsAmt;
            return {
              ...d,
              savedAmount: newSaved,
              isAchieved: Number(d.targetAmount) > 0 && newSaved >= Number(d.targetAmount) ? true : d.isAchieved
            };
          }
          return d;
        });
      }

      const updatedTransactions = txData.id
        ? prev.transactions.map((t) => (t.id === txData.id ? { ...t, ...txData } : t))
        : [{ ...txData, id: 'tx_' + Date.now() }, ...prev.transactions];

      return {
        ...prev,
        dreams: updatedDreams,
        transactions: updatedTransactions
      };
    });

    addToast(
      txData.id ? 'Transaction Updated' : txData.type === 'income' ? 'Income Recorded' : 'Expense Recorded',
      `${txData.title} • ${formatKZT(txData.amount)}`
    );
  };

  const handleDeleteTransaction = (id) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id)
    }));
    addToast('Transaction Deleted', 'Financial totals have been recalculated.');
  };

  // 2. Dreams
  const handleSaveDream = (dreamData) => {
    setState((prev) => {
      let dreams = [...prev.dreams];
      if (dreamData.isMain) {
        dreams = dreams.map((d) => ({ ...d, isMain: false }));
      }
      if (dreamData.id) {
        dreams = dreams.map((d) => (d.id === dreamData.id ? { ...d, ...dreamData } : d));
      } else {
        const shouldBeMain = dreams.length === 0 ? true : !!dreamData.isMain;
        dreams.unshift({
          ...dreamData,
          id: 'dream_' + Date.now(),
          isMain: shouldBeMain,
          isAchieved:
            Number(dreamData.targetAmount) > 0 &&
            Number(dreamData.savedAmount) >= Number(dreamData.targetAmount)
        });
      }
      return { ...prev, dreams };
    });
    addToast(dreamData.id ? 'Dream Updated' : 'New Dream Added', dreamData.title);
  };

  const handleAddMoneyToDream = (dreamId, amountToAdd) => {
    const addVal = Number(amountToAdd) || 0;
    if (addVal <= 0) return;

    setState((prev) => {
      const updatedDreams = prev.dreams.map((d) => {
        if (d.id === dreamId) {
          const newSaved = (Number(d.savedAmount) || 0) + addVal;
          const achieved = Number(d.targetAmount) > 0 && newSaved >= Number(d.targetAmount);
          return {
            ...d,
            savedAmount: newSaved,
            isAchieved: achieved ? true : d.isAchieved
          };
        }
        return d;
      });
      return { ...prev, dreams: updatedDreams };
    });

    addToast('Savings Deposited', `Added ${formatKZT(addVal)} into your dream vault.`);
  };

  const handleToggleMainDream = (dreamId) => {
    setState((prev) => ({
      ...prev,
      dreams: prev.dreams.map((d) => ({
        ...d,
        isMain: d.id === dreamId
      }))
    }));
    addToast('Primary Dream Updated', 'Dashboard focus goal updated.');
  };

  const handleToggleAchievedDream = (dreamId) => {
    setState((prev) => ({
      ...prev,
      dreams: prev.dreams.map((d) =>
        d.id === dreamId ? { ...d, isAchieved: !d.isAchieved } : d
      )
    }));
  };

  const handleDeleteDream = (dreamId) => {
    setState((prev) => ({
      ...prev,
      dreams: prev.dreams.filter((d) => d.id !== dreamId)
    }));
    addToast('Dream Removed', 'Your dream list has been updated.');
  };

  // 3. UGC Projects
  const handleSaveProject = (projData) => {
    setState((prev) => {
      const existing = prev.projects.find((p) => p.id === projData.id);
      const isNowPaid = projData.status === 'Paid';
      const wasPaid = existing?.status === 'Paid';

      const projectId = projData.id || 'proj_' + Date.now();
      const updatedProjects = projData.id
        ? prev.projects.map((p) => (p.id === projData.id ? { ...p, ...projData } : p))
        : [{ ...projData, id: projectId }, ...prev.projects];

      let updatedTransactions = [...prev.transactions];
      let updatedDreams = [...prev.dreams];

      // Automatically record income transaction ONLY when status transitions to Paid
      if (isNowPaid && !wasPaid) {
        const savingsAmt = Number(projData.savedAllocation) || 0;
        const alreadyLogged = updatedTransactions.some((t) => t.projectId === projectId);
        if (!alreadyLogged) {
          updatedTransactions.unshift({
            id: 'tx_proj_' + Date.now(),
            projectId,
            title: `UGC: ${projData.brand} — ${projData.title}`,
            amount: Number(projData.price) || 0,
            savingsAmount: savingsAmt,
            date: getTodayStr(),
            category: 'UGC Brand Deal',
            type: 'income',
            comment: `Paid collaboration (${projData.contentType})`
          });

          if (savingsAmt > 0 && projData.targetDreamId) {
            updatedDreams = updatedDreams.map((d) => {
              if (d.id === projData.targetDreamId) {
                const newSaved = (Number(d.savedAmount) || 0) + savingsAmt;
                return {
                  ...d,
                  savedAmount: newSaved,
                  isAchieved:
                    Number(d.targetAmount) > 0 && newSaved >= Number(d.targetAmount)
                      ? true
                      : d.isAchieved
                };
              }
              return d;
            });
          }
        }
      }

      return {
        ...prev,
        projects: updatedProjects,
        transactions: updatedTransactions,
        dreams: updatedDreams
      };
    });

    addToast(
      projData.id ? 'Project Updated' : 'UGC Project Created',
      `${projData.brand} • ${projData.status}`
    );
  };

  const handleDeleteProject = (id) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id)
    }));
    addToast('Project Deleted', 'Removed from UGC Studio.');
  };

  // 4. Habits
  const handleSaveHabit = (habitData) => {
    setState((prev) => ({
      ...prev,
      habits: habitData.id
        ? prev.habits.map((h) => (h.id === habitData.id ? { ...h, ...habitData } : h))
        : [...prev.habits, { ...habitData, id: 'hab_' + Date.now(), completedDates: [] }]
    }));
    addToast(habitData.id ? 'Habit Updated' : 'Habit Created', habitData.name);
  };

  const handleToggleHabitDate = (habitId, dateStr) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const dates = h.completedDates || [];
        const exists = dates.includes(dateStr);
        return {
          ...h,
          completedDates: exists ? dates.filter((d) => d !== dateStr) : [...dates, dateStr]
        };
      })
    }));
  };

  const handleDeleteHabit = (id) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id)
    }));
    addToast('Habit Removed', 'Habit tracker updated.');
  };

  // 5. Tasks
  const handleSaveTask = (taskData) => {
    setState((prev) => ({
      ...prev,
      tasks: taskData.id
        ? prev.tasks.map((t) => (t.id === taskData.id ? { ...t, ...taskData } : t))
        : [{ ...taskData, id: 'task_' + Date.now(), completed: false }, ...prev.tasks]
    }));
    addToast(taskData.id ? 'Task Updated' : 'Task Added', taskData.title);
  };

  const handleToggleTask = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    }));
  };

  const handleDeleteTask = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id)
    }));
  };

  // 6. Vision Board
  const handleSaveVision = (cardData) => {
    setState((prev) => ({
      ...prev,
      visionBoard: cardData.id
        ? prev.visionBoard.map((v) => (v.id === cardData.id ? { ...v, ...cardData } : v))
        : [{ ...cardData, id: 'vis_' + Date.now() }, ...prev.visionBoard]
    }));
    addToast(cardData.id ? 'Vision Card Updated' : 'Added to Vision Board', cardData.title);
  };

  const handleDeleteVision = (id) => {
    setState((prev) => ({
      ...prev,
      visionBoard: prev.visionBoard.filter((v) => v.id !== id)
    }));
  };

  // --- EXPORT CSV & JSON BACKUP / RESTORE ---
  const handleExportCSV = () => {
    if (state.transactions.length === 0) {
      addToast('No Financial Data', 'Add transactions first before exporting CSV.');
      return;
    }
    const headers = ['ID', 'Date', 'Type', 'Category', 'Title', 'Amount (KZT)', 'Savings Allocated (KZT)', 'Comment'];
    const rows = state.transactions.map((t) => [
      t.id,
      t.date,
      t.type,
      `"${(t.category || '').replace(/"/g, '""')}"`,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      t.amount || 0,
      t.savingsAmount || 0,
      `"${(t.comment || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DREAMVAULT_Finance_${getTodayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('CSV Exported', 'Your financial ledger has been downloaded.');
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DREAMVAULT_Backup_${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Backup Created', 'Full DREAMVAULT JSON backup downloaded.');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (typeof parsed === 'object' && parsed !== null) {
          setState({ ...INITIAL_STATE, ...parsed });
          addToast('Data Restored', 'Your DREAMVAULT backup has been successfully loaded.');
        }
      } catch (err) {
        addToast('Invalid Backup File', 'Please select a valid DREAMVAULT JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- NAVIGATION CONFIG ---
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'dreams', label: 'My Dreams', icon: Sparkles },
    { id: 'ugc', label: 'UGC Studio', icon: Video },
    { id: 'finance', label: 'My Finance', icon: Wallet },
    { id: 'discipline', label: 'Discipline', icon: Flame },
    { id: 'planner', label: 'My Planner', icon: CheckSquare },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
    { id: 'vision', label: 'Vision Board', icon: ImageIcon },
    { id: 'review', label: 'Weekly Review', icon: BarChart3 }
  ];

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const dailyQuote = useMemo(() => {
    const dayIndex = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
    return MOTIVATIONAL_QUOTES[dayIndex];
  }, []);

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] dark:bg-[#14110F] text-[#2C221E] dark:text-[#F5EFE6] transition-colors duration-300 font-sans selection:bg-[#C6A26B]/30">
      {/* TOAST NOTIFICATIONS */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toastQueue.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl border backdrop-blur-md transition-all transform translate-y-0 ${
              toast.type === 'achievement'
                ? 'bg-gradient-to-r from-[#3D2E27] to-[#564136] text-[#FAF7F2] border-[#C6A26B]'
                : 'bg-[#FAF7F2]/95 dark:bg-[#221D1A]/95 text-[#2C221E] dark:text-[#F5EFE6] border-[#E6DFD3] dark:border-[#3A322D]'
            }`}
          >
            <div
              className={`p-2 rounded-xl shrink-0 ${
                toast.type === 'achievement'
                  ? 'bg-[#C6A26B] text-[#1E1A18]'
                  : 'bg-[#EFE7D8] dark:bg-[#2F2824] text-[#B08D57]'
              }`}
            >
              {toast.type === 'achievement' ? (
                <Trophy className="w-5 h-5" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.subtitle && (
                <p className="text-xs opacity-80 mt-0.5 line-clamp-2">{toast.subtitle}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* MOBILE DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR NAVIGATION */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 shrink-0 flex flex-col justify-between bg-[#F4EFE6] dark:bg-[#191513] border-r border-[#E6DFD3] dark:border-[#2C2521] transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 overflow-y-auto">
          {/* Brand Logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#3D2E27] to-[#6B5042] dark:from-[#C6A26B] dark:to-[#9C7A47] flex items-center justify-center text-[#FAF7F2] dark:text-[#181412] shadow-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-[0.18em] text-[#2C221E] dark:text-[#F5EFE6]">
                  DREAMVAULT
                </h1>
                <p className="text-[11px] uppercase tracking-widest text-[#8C7B70] dark:text-[#9E9087]">
                  Creator OS
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-2 rounded-xl text-[#7A6B63] hover:bg-[#E8E0D4] dark:hover:bg-[#26201D]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412] shadow-sm'
                      : 'text-[#6A5B52] dark:text-[#ABA098] hover:bg-[#EAE2D6] dark:hover:bg-[#241F1C]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.id === 'achievements' && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white/20 text-white dark:bg-black/20 dark:text-[#181412]'
                          : 'bg-[#E5DCCD] dark:bg-[#2B2420] text-[#7A6B63] dark:text-[#B5A89E]'
                      }`}
                    >
                      {state.unlockedAchievements.length}/{ACHIEVEMENT_DEFS.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Data Backup & Theme Toggle */}
        <div className="p-5 border-t border-[#E6DFD3] dark:border-[#2C2521] space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleExportJSON}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#FAF7F2] dark:bg-[#221D1A] border border-[#E2D9CB] dark:border-[#332B27] hover:border-[#B08D57] transition-colors"
              title="Download full JSON backup"
            >
              <Download className="w-3.5 h-3.5 text-[#B08D57]" />
              Backup
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#FAF7F2] dark:bg-[#221D1A] border border-[#E2D9CB] dark:border-[#332B27] hover:border-[#B08D57] transition-colors"
              title="Restore from JSON backup"
            >
              <Upload className="w-3.5 h-3.5 text-[#B08D57]" />
              Restore
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>

          <button
            onClick={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'light' ? 'dark' : 'light'
              }))
            }
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium bg-[#EAE2D6]/70 dark:bg-[#241F1C] text-[#4E3F37] dark:text-[#D5C9BE] hover:opacity-90 transition-all"
          >
            <span>{state.theme === 'light' ? 'Dark Luxury Mode' : 'Warm Ivory Mode'}</span>
            {state.theme === 'light' ? (
              <Moon className="w-4 h-4 text-[#B08D57]" />
            ) : (
              <Sun className="w-4 h-4 text-[#C6A26B]" />
            )}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/85 dark:bg-[#14110F]/85 backdrop-blur-md border-b border-[#E6DFD3]/80 dark:border-[#2A231F]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-[#F2ECE1] dark:bg-[#221D1A] text-[#3D2E27] dark:text-[#F5EFE6]"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                    DREAMVAULT
                  </span>
                  <span className="text-xs text-[#9C8D83]">•</span>
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">{todayFormatted}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {editingName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setState((p) => ({ ...p, userName: tempName.trim() || 'Creator' }));
                        setEditingName(false);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        className="px-2.5 py-0.5 text-lg font-semibold rounded-lg bg-white dark:bg-[#221D1A] border border-[#C6A26B] focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="p-1 rounded-lg bg-[#3D2E27] text-white dark:bg-[#C6A26B] dark:text-[#181412]"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <h2
                      onClick={() => {
                        setTempName(state.userName);
                        setEditingName(true);
                      }}
                      title="Click to personalize your name"
                      className="text-xl sm:text-2xl font-semibold tracking-tight cursor-pointer hover:text-[#B08D57] transition-colors"
                    >
                      Welcome back, {state.userName}
                    </h2>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIncomeModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#3D2E27] hover:bg-[#2A1F1A] dark:bg-[#C6A26B] dark:hover:bg-[#B48F57] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Income</span>
              </button>
            </div>
          </div>
          {/* Motivational Sub-banner */}
          <div className="bg-[#F3EDE2]/70 dark:bg-[#1B1715] border-t border-[#EAE2D6]/60 dark:border-[#26201D] px-4 sm:px-8 py-2">
            <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-[#73635A] dark:text-[#A3968E]">
              <p className="italic truncate">“{dailyQuote}”</p>
              <span className="hidden sm:inline-block shrink-0 ml-4 font-medium text-[#B08D57]">
                Currency: KZT (₸)
              </span>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
          {/* ==================== 1. DASHBOARD ==================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              {/* 5 Core KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] mb-2">
                    <span>Total Earnings</span>
                    <Wallet className="w-4 h-4 text-[#B08D57]" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight">
                    {formatKZT(metrics.totalEarnings)}
                  </p>
                  <p className="text-[11px] text-[#8C7B70] mt-1">All-time realized income</p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] mb-2">
                    <span>Total Savings</span>
                    <PiggyBank className="w-4 h-4 text-[#B08D57]" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#8F6B32] dark:text-[#D4B07A]">
                    {formatKZT(metrics.totalSavings)}
                  </p>
                  <p className="text-[11px] text-[#8C7B70] mt-1">Protected wealth & dream vaults</p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] mb-2">
                    <span>Remaining to Goal</span>
                    <Target className="w-4 h-4 text-[#B08D57]" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight">
                    {metrics.mainDream ? formatKZT(metrics.remainingToGoal) : '—'}
                  </p>
                  <p className="text-[11px] text-[#8C7B70] mt-1 truncate">
                    {metrics.mainDream ? `For: ${metrics.mainDream.title}` : 'Select a main dream'}
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] mb-2">
                    <span>Completed Orders</span>
                    <Video className="w-4 h-4 text-[#B08D57]" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight">
                    {metrics.completedOrders}
                  </p>
                  <p className="text-[11px] text-[#8C7B70] mt-1">Paid UGC collaborations</p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] mb-2">
                    <span>Monthly Earnings</span>
                    <Calendar className="w-4 h-4 text-[#B08D57]" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight">
                    {formatKZT(metrics.monthlyEarnings)}
                  </p>
                  <p className="text-[11px] text-[#8C7B70] mt-1">Current calendar month</p>
                </div>
              </div>

              {/* Earnings Chart + Main Financial Dream Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chart */}
                <div className="lg:col-span-2 p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] flex flex-col justify-between">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                      <h3 className="text-base font-semibold">Earnings Momentum</h3>
                      <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                        Income stream over the last {chartRange} days
                      </p>
                    </div>
                    <div className="inline-flex p-1 rounded-full bg-[#EAE2D6] dark:bg-[#26201D]">
                      {[7, 30].map((days) => (
                        <button
                          key={days}
                          onClick={() => setChartRange(days)}
                          className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all ${
                            chartRange === days
                              ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412]'
                              : 'text-[#6A5B52] dark:text-[#A3968E]'
                          }`}
                        >
                          {days} Days
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={earningsChartData}>
                        <defs>
                          <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#C6A26B" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#C6A26B" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke={state.theme === 'dark' ? '#2E2723' : '#E5DDD0'}
                        />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                          width={55}
                        />
                        <Tooltip
                          formatter={(value) => [formatKZT(value), 'Earnings']}
                          contentStyle={{
                            backgroundColor: state.theme === 'dark' ? '#241F1C' : '#FAF7F2',
                            borderColor: '#C6A26B',
                            borderRadius: '16px',
                            fontSize: '12px'
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="earnings"
                          stroke="#B08D57"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#goldGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Primary Financial Dream Card */}
                <div className="p-6 rounded-3xl bg-gradient-to-b from-[#3D2E27] to-[#2B201B] dark:from-[#251F1C] dark:to-[#191513] text-[#FAF7F2] border border-[#523F36] dark:border-[#362D28] flex flex-col justify-between shadow-lg">
                  {metrics.mainDream ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#C6A26B]/20 text-[#E2C28E] border border-[#C6A26B]/30">
                            <Star className="w-3 h-3 fill-current" /> Primary Dream
                          </span>
                          <button
                            onClick={() => setActiveTab('dreams')}
                            className="text-xs text-[#D5C9BE] hover:text-white underline underline-offset-4"
                          >
                            All Dreams
                          </button>
                        </div>

                        {metrics.mainDream.image ? (
                          <div className="w-full h-36 rounded-2xl overflow-hidden mb-4 border border-white/10">
                            <img
                              src={metrics.mainDream.image}
                              alt={metrics.mainDream.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-28 rounded-2xl mb-4 bg-white/5 border border-white/10 flex items-center justify-center">
                            <Sparkles className="w-8 h-8 text-[#C6A26B]" />
                          </div>
                        )}

                        <h3 className="text-lg font-semibold leading-snug">
                          {metrics.mainDream.title}
                        </h3>
                        {metrics.mainDream.targetDate && (
                          <p className="text-xs text-[#C7B9AE] mt-1">
                            Target date: {formatDisplayDate(metrics.mainDream.targetDate)}
                          </p>
                        )}
                      </div>

                      <div className="mt-6 space-y-3">
                        <div className="flex items-end justify-between text-xs">
                          <div>
                            <span className="text-[#C7B9AE] block">Saved</span>
                            <span className="text-base font-bold text-[#E2C28E]">
                              {formatKZT(metrics.mainDream.savedAmount)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[#C7B9AE] block">Target</span>
                            <span className="font-semibold">
                              {formatKZT(metrics.mainDream.targetAmount)}
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#C6A26B] to-[#E8CD9E] transition-all duration-500"
                            style={{ width: `${metrics.mainDreamProgress}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="font-semibold text-[#E2C28E]">
                            {metrics.mainDreamProgress}% Funded
                          </span>
                          <button
                            onClick={() => setFundDreamModal(metrics.mainDream)}
                            className="px-3.5 py-1.5 rounded-full bg-[#C6A26B] hover:bg-[#D4B07A] text-[#181412] font-semibold transition-colors"
                          >
                            + Deposit
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center py-6">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#E2C28E] mb-3">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-semibold mb-1">Define Your Primary Dream</h3>
                      <p className="text-xs text-[#C7B9AE] mb-5">
                        Create your first financial dream goal to track live progress right here.
                      </p>
                      <button
                        onClick={() => {
                          setEditingDream(null);
                          setDreamModalOpen(true);
                        }}
                        className="px-4 py-2 rounded-full bg-[#C6A26B] text-[#181412] text-xs font-semibold"
                      >
                        + Create Dream Goal
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Transactions & Today's Tasks */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Transactions */}
                <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-base font-semibold">Recent Transactions</h3>
                      <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                        Latest cash inflows & expenses
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('finance')}
                      className="text-xs font-medium text-[#B08D57] hover:underline flex items-center gap-1"
                    >
                      View Ledger <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {state.transactions.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm text-[#7A6B63] dark:text-[#A3968E] mb-3">
                        No transactions recorded yet.
                      </p>
                      <button
                        onClick={() => setIncomeModalOpen(true)}
                        className="px-4 py-2 rounded-full bg-[#EAE2D6] dark:bg-[#28221E] text-xs font-medium hover:border-[#B08D57] border border-transparent transition-all"
                      >
                        + Record First Income
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {state.transactions.slice(0, 5).map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#EAE2D6] dark:border-[#302925]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                tx.type === 'income'
                                  ? 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                                  : 'bg-rose-100/80 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400'
                              }`}
                            >
                              {tx.type === 'income' ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{tx.title}</p>
                              <p className="text-[11px] text-[#8C7B70]">
                                {formatDisplayDate(tx.date)} • {tx.category}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-3">
                            <p
                              className={`text-sm font-semibold ${
                                tx.type === 'income'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {tx.type === 'income' ? '+' : '-'}
                              {formatKZT(tx.amount)}
                            </p>
                            {tx.type === 'income' && Number(tx.savingsAmount) > 0 && (
                              <p className="text-[10px] text-[#B08D57]">
                                Saved: {formatKZT(tx.savingsAmount)}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Today's Focus Tasks */}
                <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-base font-semibold">Today’s Priorities</h3>
                      <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                        {metrics.todaysTasks.length > 0
                          ? `${metrics.todayTaskProgress}% completed today`
                          : 'Plan your actions for today'}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412] text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" /> Task
                    </button>
                  </div>

                  {metrics.todaysTasks.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm text-[#7A6B63] dark:text-[#A3968E] mb-3">
                        Your schedule for today is open.
                      </p>
                      <button
                        onClick={() => setActiveTab('planner')}
                        className="px-4 py-2 rounded-full bg-[#EAE2D6] dark:bg-[#28221E] text-xs font-medium"
                      >
                        Open My Planner
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {metrics.todaysTasks.slice(0, 6).map((task) => (
                        <div
                          key={task.id}
                          onClick={() => handleToggleTask(task.id)}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#EAE2D6] dark:border-[#302925] cursor-pointer hover:border-[#C6A26B] transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                                task.completed
                                  ? 'bg-[#3D2E27] border-[#3D2E27] text-white dark:bg-[#C6A26B] dark:border-[#C6A26B] dark:text-[#181412]'
                                  : 'border-[#B8ABA0]'
                              }`}
                            >
                              {task.completed && <Check className="w-3 h-3" />}
                            </button>
                            <span
                              className={`text-sm truncate ${
                                task.completed ? 'line-through opacity-50' : 'font-medium'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ml-2 ${
                              task.priority === 'High'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                : task.priority === 'Medium'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. MY DREAMS ==================== */}
          {activeTab === 'dreams' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">My Dreams Vault</h2>
                  <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
                    Every dream has a price tag and a plan. Fund your future step by step.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingDream(null);
                    setDreamModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm"
                >
                  <Plus className="w-4 h-4" /> New Dream
                </button>
              </div>

              {state.dreams.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="Your Dream Vault is Ready"
                  description="Add your first financial goal—whether it’s a MacBook Pro for editing, a studio camera setup, travel, or an emergency fund."
                  actionLabel="Create Your First Dream"
                  onAction={() => {
                    setEditingDream(null);
                    setDreamModalOpen(true);
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {state.dreams.map((dream) => {
                    const target = Number(dream.targetAmount) || 0;
                    const saved = Number(dream.savedAmount) || 0;
                    const remaining = Math.max(0, target - saved);
                    const progress =
                      target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

                    return (
                      <div
                        key={dream.id}
                        className={`rounded-3xl overflow-hidden bg-[#F4EFE6] dark:bg-[#1C1816] border transition-all flex flex-col justify-between ${
                          dream.isMain
                            ? 'border-[#B08D57] ring-1 ring-[#B08D57]/40 shadow-md'
                            : 'border-[#E6DFD3] dark:border-[#2E2723]'
                        }`}
                      >
                        <div>
                          {/* Image Banner */}
                          <div className="relative h-44 bg-[#EAE2D6] dark:bg-[#26201D]">
                            {dream.image ? (
                              <img
                                src={dream.image}
                                alt={dream.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#B08D57]/60">
                                <Sparkles className="w-10 h-10" />
                              </div>
                            )}

                            {/* Badges */}
                            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                              {dream.isMain && (
                                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#3D2E27] text-[#FAF7F2] shadow-sm flex items-center gap-1">
                                  <Star className="w-3 h-3 text-[#E2C28E] fill-current" /> Main Goal
                                </span>
                              )}
                              {dream.isAchieved && (
                                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-600 text-white shadow-sm flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Achieved
                                </span>
                              )}
                            </div>

                            {/* Action Buttons */}
                            <div className="absolute top-3 right-3 flex gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingDream(dream);
                                  setDreamModalOpen(true);
                                }}
                                className="p-2 rounded-full bg-[#FAF7F2]/90 dark:bg-[#1E1A18]/90 text-[#3D2E27] dark:text-[#F5EFE6] hover:scale-105 transition-transform"
                                title="Edit dream"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmDelete({
                                    title: 'Delete Dream',
                                    message: `Remove "${dream.title}" from your dreams?`,
                                    onConfirm: () => handleDeleteDream(dream.id)
                                  })
                                }
                                className="p-2 rounded-full bg-[#FAF7F2]/90 dark:bg-[#1E1A18]/90 text-rose-600 hover:scale-105 transition-transform"
                                title="Delete dream"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Body */}
                          <div className="p-5">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-lg font-bold leading-snug">{dream.title}</h3>
                            </div>
                            {dream.targetDate && (
                              <p className="text-xs text-[#8C7B70] mt-1 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" /> Est.{' '}
                                {formatDisplayDate(dream.targetDate)}
                              </p>
                            )}
                            {dream.description && (
                              <p className="text-xs text-[#6A5B52] dark:text-[#A3968E] mt-2.5 line-clamp-2">
                                {dream.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Financial Progress Footer */}
                        <div className="p-5 pt-0 space-y-4">
                          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#EAE2D6] dark:border-[#302925] space-y-2.5">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#8C7B70]">Saved</span>
                              <span className="font-bold text-[#8F6B32] dark:text-[#D4B07A]">
                                {formatKZT(saved)}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-[#8C7B70]">Target</span>
                              <span className="font-semibold">{formatKZT(target)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-[#8C7B70]">Remaining</span>
                              <span className="font-medium">{formatKZT(remaining)}</span>
                            </div>

                            <div className="pt-1">
                              <div className="flex justify-between text-[11px] font-semibold mb-1">
                                <span>Progress</span>
                                <span className="text-[#B08D57]">{progress}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-[#EAE2D6] dark:bg-[#332B27] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#8F6B32] to-[#C6A26B] transition-all duration-500"
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => setFundDreamModal(dream)}
                              className="flex-1 py-2 px-3 rounded-xl bg-[#3D2E27] hover:bg-[#2A1F1A] dark:bg-[#C6A26B] dark:hover:bg-[#B48F57] text-[#FAF7F2] dark:text-[#181412] text-xs font-semibold transition-colors"
                            >
                              + Add Funds
                            </button>
                            {!dream.isMain && (
                              <button
                                onClick={() => handleToggleMainDream(dream.id)}
                                className="py-2 px-3 rounded-xl bg-[#EAE2D6] dark:bg-[#28221E] text-xs font-medium hover:border-[#B08D57] border border-transparent"
                                title="Set as main dashboard dream"
                              >
                                Set Main
                              </button>
                            )}
                            <button
                              onClick={() => handleToggleAchievedDream(dream.id)}
                              className={`p-2 rounded-xl border text-xs transition-colors ${
                                dream.isAchieved
                                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                                  : 'bg-[#EAE2D6] dark:bg-[#28221E] border-transparent text-[#7A6B63]'
                              }`}
                              title={dream.isAchieved ? 'Achieved!' : 'Mark as achieved'}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 3. UGC STUDIO ==================== */}
          {activeTab === 'ugc' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">UGC Creator Studio</h2>
                  <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
                    Manage brand briefs, production stages, deadlines, and client payouts.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add New Project
                </button>
              </div>

              {/* Studio Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Expected Pipeline Income
                  </span>
                  <p className="text-2xl font-bold mt-1 text-[#B08D57]">
                    {formatKZT(metrics.expectedIncome)}
                  </p>
                  <span className="text-[11px] text-[#8C7B70]">
                    Active orders awaiting completion/payment
                  </span>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Actual Paid UGC Income
                  </span>
                  <p className="text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-400">
                    {formatKZT(metrics.actualProjectIncome)}
                  </p>
                  <span className="text-[11px] text-[#8C7B70]">
                    Counted only once status is Paid
                  </span>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Completed Orders
                  </span>
                  <p className="text-2xl font-bold mt-1">{metrics.completedOrders}</p>
                  <span className="text-[11px] text-[#8C7B70]">
                    Out of {state.projects.length} total projects
                  </span>
                </div>
              </div>

              {state.projects.length === 0 ? (
                <EmptyState
                  icon={Video}
                  title="No Brand Projects Yet"
                  description="Track your UGC ideas, pitches, filming schedules, and paid client deliverables. Marking a project as 'Paid' automatically logs your earnings."
                  actionLabel="Add First UGC Project"
                  onAction={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                />
              ) : (
                <div className="overflow-x-auto rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6DFD3] dark:border-[#2E2723] text-[11px] uppercase tracking-wider text-[#8C7B70]">
                        <th className="py-4 px-5">Brand & Project</th>
                        <th className="py-4 px-4">Content Type</th>
                        <th className="py-4 px-4">Fee (₸)</th>
                        <th className="py-4 px-4">Dates</th>
                        <th className="py-4 px-4">Status</th>
                        <th className="py-4 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD3]/70 dark:divide-[#2E2723]/70 text-sm">
                      {state.projects.map((proj) => (
                        <tr
                          key={proj.id}
                          className="hover:bg-[#FAF7F2]/60 dark:hover:bg-[#231E1B]/60 transition-colors"
                        >
                          <td className="py-4 px-5">
                            <p className="font-semibold">{proj.brand}</p>
                            <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                              {proj.title}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <span className="px-2.5 py-1 rounded-lg text-xs bg-[#EAE2D6] dark:bg-[#28221E]">
                              {proj.contentType}
                            </span>
                          </td>
                          <td className="py-4 px-4 font-semibold">{formatKZT(proj.price)}</td>
                          <td className="py-4 px-4 text-xs text-[#7A6B63] dark:text-[#A3968E]">
                            <div>In: {formatDisplayDate(proj.receivedDate) || '—'}</div>
                            <div className="font-medium text-[#2C221E] dark:text-[#F5EFE6]">
                              Due: {formatDisplayDate(proj.deadline) || '—'}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <select
                              value={proj.status}
                              onChange={(e) =>
                                handleSaveProject({ ...proj, status: e.target.value })
                              }
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer focus:outline-none ${
                                STATUS_STYLES[proj.status] || ''
                              }`}
                            >
                              {PROJECT_STATUSES.map((st) => (
                                <option
                                  key={st}
                                  value={st}
                                  className="bg-[#FAF7F2] text-[#2C221E] dark:bg-[#1E1A18] dark:text-[#F5EFE6]"
                                >
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingProject(proj);
                                  setProjectModalOpen(true);
                                }}
                                className="p-2 rounded-xl hover:bg-[#EAE2D6] dark:hover:bg-[#2B2420] text-[#6A5B52] dark:text-[#A3968E]"
                                title="Edit project"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmDelete({
                                    title: 'Delete Project',
                                    message: `Delete "${proj.brand} — ${proj.title}"?`,
                                    onConfirm: () => handleDeleteProject(proj.id)
                                  })
                                }
                                className="p-2 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600"
                                title="Delete project"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== 4. MY FINANCE ==================== */}
          {activeTab === 'finance' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Financial Ledger</h2>
                  <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
                    Clear separation between gross earnings, intentional savings, and expenses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#EAE2D6] dark:bg-[#26201D] text-xs font-semibold hover:border-[#B08D57] border border-transparent transition-all"
                  >
                    <Download className="w-4 h-4 text-[#B08D57]" /> Export CSV
                  </button>
                  <button
                    onClick={() => {
                      setEditingTransaction({ type: 'expense' });
                      setTransactionModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FAF7F2] dark:bg-[#221D1A] border border-[#D8CEBE] dark:border-[#3A322D] text-xs font-semibold hover:border-[#B08D57]"
                  >
                    <Plus className="w-4 h-4 text-rose-600" /> Add Expense
                  </button>
                  <button
                    onClick={() => setIncomeModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-xs font-semibold shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Income
                  </button>
                </div>
              </div>

              {/* 4 Financial Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">Total Income</span>
                  <p className="text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-400">
                    {formatKZT(metrics.totalEarnings)}
                  </p>
                  <span className="text-[11px] text-[#8C7B70]">All recorded inflows</span>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">Savings</span>
                  <p className="text-2xl font-bold mt-1 text-[#B08D57]">
                    {formatKZT(metrics.totalSavings)}
                  </p>
                  <span className="text-[11px] text-[#8C7B70]">Set aside intentionally</span>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">Expenses</span>
                  <p className="text-2xl font-bold mt-1 text-rose-700 dark:text-rose-400">
                    {formatKZT(metrics.totalExpenses)}
                  </p>
                  <span className="text-[11px] text-[#8C7B70]">Equipment, lifestyle & taxes</span>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Available Balance
                  </span>
                  <p className="text-2xl font-bold mt-1">{formatKZT(metrics.availableBalance)}</p>
                  <span className="text-[11px] text-[#8C7B70]">Income minus savings & expenses</span>
                </div>
              </div>

              {/* Monthly Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <h3 className="text-base font-semibold mb-1">Monthly Income vs. Expenses</h3>
                  <p className="text-xs text-[#7A6B63] dark:text-[#A3968E] mb-5">
                    6-month cash flow comparison (KZT)
                  </p>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyFinanceData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke={state.theme === 'dark' ? '#2E2723' : '#E5DDD0'}
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                          width={55}
                        />
                        <Tooltip
                          formatter={(value) => formatKZT(value)}
                          contentStyle={{
                            backgroundColor: state.theme === 'dark' ? '#241F1C' : '#FAF7F2',
                            borderColor: '#C6A26B',
                            borderRadius: '16px',
                            fontSize: '12px'
                          }}
                        />
                        <Bar dataKey="income" name="Income" fill="#B08D57" radius={[6, 6, 0, 0]} />
                        <Bar
                          dataKey="expenses"
                          name="Expenses"
                          fill="#8E6E63"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <h3 className="text-base font-semibold mb-1">Savings Growth Trajectory</h3>
                  <p className="text-xs text-[#7A6B63] dark:text-[#A3968E] mb-5">
                    Cumulative capital saved over time (KZT)
                  </p>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyFinanceData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke={state.theme === 'dark' ? '#2E2723' : '#E5DDD0'}
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#8C7B70' }}
                          axisLine={false}
                          tickLine={false}
                          width={55}
                        />
                        <Tooltip
                          formatter={(value) => formatKZT(value)}
                          contentStyle={{
                            backgroundColor: state.theme === 'dark' ? '#241F1C' : '#FAF7F2',
                            borderColor: '#C6A26B',
                            borderRadius: '16px',
                            fontSize: '12px'
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="cumulativeSavings"
                          name="Cumulative Savings"
                          stroke="#C6A26B"
                          strokeWidth={3}
                          dot={{ fill: '#3D2E27', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Transaction History Table */}
              {state.transactions.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="Your Ledger is Clean"
                  description="Start logging your UGC payouts, freelance income, and creator expenses. Every entry automatically updates your savings and balances."
                  actionLabel="Add First Income"
                  onAction={() => setIncomeModalOpen(true)}
                />
              ) : (
                <div className="overflow-x-auto rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6DFD3] dark:border-[#2E2723] text-[11px] uppercase tracking-wider text-[#8C7B70]">
                        <th className="py-4 px-5">Title & Note</th>
                        <th className="py-4 px-4">Category</th>
                        <th className="py-4 px-4">Date</th>
                        <th className="py-4 px-4">Savings Set Aside</th>
                        <th className="py-4 px-4">Amount</th>
                        <th className="py-4 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD3]/70 dark:divide-[#2E2723]/70 text-sm">
                      {state.transactions.map((tx) => (
                        <tr
                          key={tx.id}
                          className="hover:bg-[#FAF7F2]/60 dark:hover:bg-[#231E1B]/60 transition-colors"
                        >
                          <td className="py-4 px-5">
                            <p className="font-medium">{tx.title}</p>
                            {tx.comment && (
                              <p className="text-xs text-[#8C7B70] mt-0.5">{tx.comment}</p>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <span className="px-2.5 py-1 rounded-lg text-xs bg-[#EAE2D6] dark:bg-[#28221E]">
                              {tx.category}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-xs text-[#7A6B63] dark:text-[#A3968E]">
                            {formatDisplayDate(tx.date)}
                          </td>
                          <td className="py-4 px-4 text-xs font-medium text-[#B08D57]">
                            {tx.type === 'income' && Number(tx.savingsAmount) > 0
                              ? formatKZT(tx.savingsAmount)
                              : '—'}
                          </td>
                          <td
                            className={`py-4 px-4 font-semibold ${
                              tx.type === 'income'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : '-'}
                            {formatKZT(tx.amount)}
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingTransaction(tx);
                                  setTransactionModalOpen(true);
                                }}
                                className="p-2 rounded-xl hover:bg-[#EAE2D6] dark:hover:bg-[#2B2420] text-[#6A5B52] dark:text-[#A3968E]"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmDelete({
                                    title: 'Delete Transaction',
                                    message: `Remove "${tx.title}" from your ledger?`,
                                    onConfirm: () => handleDeleteTransaction(tx.id)
                                  })
                                }
                                className="p-2 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== 5. DISCIPLINE (HABIT TRACKER) ==================== */}
          {activeTab === 'discipline' && (
            <HabitTrackerView
              habits={state.habits}
              onAddHabit={() => {
                setEditingHabit(null);
                setHabitModalOpen(true);
              }}
              onEditHabit={(h) => {
                setEditingHabit(h);
                setHabitModalOpen(true);
              }}
              onDeleteHabit={(h) =>
                setConfirmDelete({
                  title: 'Remove Habit',
                  message: `Remove "${h.name}" from your routine tracker?`,
                  onConfirm: () => handleDeleteHabit(h.id)
                })
              }
              onToggleDate={handleToggleHabitDate}
            />
          )}

          {/* ==================== 6. MY PLANNER ==================== */}
          {activeTab === 'planner' && (
            <PlannerView
              tasks={state.tasks}
              onAddTask={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {/* ==================== 7. ACHIEVEMENTS ==================== */}
          {activeTab === 'achievements' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Milestones & Achievements</h2>
                <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
                  Badges unlock automatically as your earnings, orders, and habits grow.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {ACHIEVEMENT_DEFS.map((ach) => {
                  const Icon = ach.icon;
                  const unlocked = state.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-6 rounded-3xl border transition-all ${
                        unlocked
                          ? 'bg-gradient-to-br from-[#F6EFE2] to-[#EADCC5] dark:from-[#261F1B] dark:to-[#1C1714] border-[#C6A26B] shadow-md'
                          : 'bg-[#F4EFE6]/50 dark:bg-[#1A1614]/60 border-[#E6DFD3] dark:border-[#2A231F] opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                            unlocked
                              ? 'bg-[#3D2E27] text-[#E2C28E] dark:bg-[#C6A26B] dark:text-[#181412] shadow-sm'
                              : 'bg-[#E5DDD0] dark:bg-[#26201D] text-[#8C7B70]'
                          }`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            unlocked
                              ? 'bg-[#C6A26B]/25 text-[#7A5824] dark:text-[#E2C28E]'
                              : 'bg-[#E5DDD0] dark:bg-[#26201D] text-[#8C7B70]'
                          }`}
                        >
                          {unlocked ? 'Unlocked' : 'Locked'}
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{ach.title}</h3>
                      <p className="text-xs text-[#6A5B52] dark:text-[#A3968E] mt-1.5 leading-relaxed">
                        {ach.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 8. VISION BOARD ==================== */}
          {activeTab === 'vision' && (
            <VisionBoardView
              items={state.visionBoard}
              onAdd={() => {
                setEditingVision(null);
                setVisionModalOpen(true);
              }}
              onEdit={(item) => {
                setEditingVision(item);
                setVisionModalOpen(true);
              }}
              onDelete={(item) =>
                setConfirmDelete({
                  title: 'Remove Vision Card',
                  message: `Remove "${item.title}" from your Vision Board?`,
                  onConfirm: () => handleDeleteVision(item.id)
                })
              }
            />
          )}

          {/* ==================== 9. WEEKLY REVIEW ==================== */}
          {activeTab === 'review' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Automatic Weekly Review</h2>
                <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
                  A 7-day executive summary generated directly from your live DREAMVAULT activity.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    7-Day Earnings
                  </span>
                  <p className="text-2xl font-bold mt-1 text-[#B08D57]">
                    {formatKZT(weeklyReview.weekIncome)}
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Paid Orders This Week
                  </span>
                  <p className="text-2xl font-bold mt-1">{weeklyReview.weekPaidProjects}</p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Tasks Completed
                  </span>
                  <p className="text-2xl font-bold mt-1">{weeklyReview.weekCompletedTasks}</p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
                  <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                    Habit Check-Ins
                  </span>
                  <p className="text-2xl font-bold mt-1">{weeklyReview.weekHabitCheckins}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] space-y-4">
                  <h3 className="text-base font-semibold">Peak Momentum & Dream Progress</h3>
                  <div className="p-4 rounded-2xl bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#EAE2D6] dark:border-[#302925]">
                    <span className="text-xs text-[#8C7B70] block">Most Productive Day</span>
                    <span className="text-base font-semibold text-[#B08D57] mt-0.5 block">
                      {weeklyReview.mostProductiveDay}
                    </span>
                  </div>

                  {state.dreams.length > 0 ? (
                    <div className="space-y-3 pt-2">
                      <span className="text-xs font-medium text-[#7A6B63] dark:text-[#A3968E] block">
                        Active Dreams Snapshot
                      </span>
                      {state.dreams.slice(0, 3).map((d) => {
                        const pct =
                          Number(d.targetAmount) > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  ((Number(d.savedAmount) || 0) / Number(d.targetAmount)) * 100
                                )
                              )
                            : 0;
                        return (
                          <div key={d.id} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>{d.title}</span>
                              <span className="text-[#B08D57]">{pct}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#EAE2D6] dark:bg-[#2E2723]">
                              <div
                                className="h-full rounded-full bg-[#B08D57]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8C7B70]">
                      Add dreams in My Dreams to include goal progress in your weekly briefing.
                    </p>
                  )}
                </div>

                <div className="p-6 rounded-3xl bg-gradient-to-br from-[#3D2E27] to-[#291F1A] dark:from-[#241E1B] dark:to-[#181412] text-[#FAF7F2] border border-[#523F36] dark:border-[#362D28] space-y-4">
                  <div className="flex items-center gap-2 text-[#E2C28E]">
                    <Sparkles className="w-5 h-5" />
                    <h3 className="text-base font-semibold">Strategic Focus for Next Week</h3>
                  </div>
                  <ul className="space-y-3">
                    {weeklyReview.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs leading-relaxed text-[#EFE7DC]"
                      >
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== MODALS ==================== */}

      {/* Quick Add Income Modal */}
      <TransactionFormModal
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        initialData={{ type: 'income', category: 'UGC Brand Deal', date: getTodayStr() }}
        dreams={state.dreams}
        onSave={(data) => {
          handleSaveTransaction(data);
          setIncomeModalOpen(false);
        }}
      />

      {/* General Add/Edit Transaction Modal */}
      <TransactionFormModal
        isOpen={transactionModalOpen}
        onClose={() => {
          setTransactionModalOpen(false);
          setEditingTransaction(null);
        }}
        initialData={editingTransaction}
        dreams={state.dreams}
        onSave={(data) => {
          handleSaveTransaction(data);
          setTransactionModalOpen(false);
          setEditingTransaction(null);
        }}
      />

      {/* Dream Create/Edit Modal */}
      <DreamFormModal
        isOpen={dreamModalOpen}
        onClose={() => {
          setDreamModalOpen(false);
          setEditingDream(null);
        }}
        initialData={editingDream}
        onSave={(data) => {
          handleSaveDream(data);
          setDreamModalOpen(false);
          setEditingDream(null);
        }}
      />

      {/* Deposit Money to Dream Modal */}
      <DepositDreamModal
        dream={fundDreamModal}
        onClose={() => setFundDreamModal(null)}
        onDeposit={(dreamId, amount) => {
          handleAddMoneyToDream(dreamId, amount);
          setFundDreamModal(null);
        }}
      />

      {/* UGC Project Modal */}
      <ProjectFormModal
        isOpen={projectModalOpen}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        initialData={editingProject}
        dreams={state.dreams}
        onSave={(data) => {
          handleSaveProject(data);
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
      />

      {/* Habit Modal */}
      <HabitFormModal
        isOpen={habitModalOpen}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
        initialData={editingHabit}
        onSave={(data) => {
          handleSaveHabit(data);
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
      />

      {/* Task Modal */}
      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        initialData={editingTask}
        onSave={(data) => {
          handleSaveTask(data);
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      {/* Vision Board Modal */}
      <VisionFormModal
        isOpen={visionModalOpen}
        onClose={() => {
          setVisionModalOpen(false);
          setEditingVision(null);
        }}
        initialData={editingVision}
        onSave={(data) => {
          handleSaveVision(data);
          setVisionModalOpen(false);
          setEditingVision(null);
        }}
      />

      {/* Custom Confirmation Modal (No browser confirm()) */}
      <Modal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title={confirmDelete?.title || 'Confirm Action'}
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-[#6A5B52] dark:text-[#A3968E] mb-6">
          {confirmDelete?.message}
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            onClick={() => setConfirmDelete(null)}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              confirmDelete?.onConfirm?.();
              setConfirmDelete(null);
            }}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}

// --- SUB-VIEWS ---

function HabitTrackerView({ habits, onAddHabit, onEditHabit, onDeleteHabit, onToggleDate }) {
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayStr().slice(0, 7)); // YYYY-MM
  const last7Days = useMemo(() => getLastNDays(7), []);
  const todayStr = getTodayStr();

  const SUGGESTED_HABITS = [
    { name: 'English Learning', category: 'Languages' },
    { name: 'Chinese Learning', category: 'Languages' },
    { name: 'Programming', category: 'Skills' },
    { name: 'UGC Work', category: 'Career' },
    { name: 'Reading', category: 'Mindset' },
    { name: 'Daily Planning', category: 'Productivity' },
    { name: 'Personal Development', category: 'Growth' }
  ];

  // Generate calendar days for selectedMonth
  const calendarDays = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const list = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dayPadded = String(d).padStart(2, '0');
      list.push(`${selectedMonth}-${dayPadded}`);
    }
    return list;
  }, [selectedMonth]);

  // Weekly & Monthly consistency stats
  const stats = useMemo(() => {
    if (habits.length === 0) return { weeklyRate: 0, monthlyRate: 0 };
    const weekSet = new Set(last7Days);
    let weekDone = 0;
    let monthDone = 0;

    habits.forEach((h) => {
      (h.completedDates || []).forEach((d) => {
        if (weekSet.has(d)) weekDone++;
        if (d.startsWith(selectedMonth)) monthDone++;
      });
    });

    const weeklyRate = Math.round((weekDone / (habits.length * 7)) * 100);
    const daysPassedInMonth =
      selectedMonth === todayStr.slice(0, 7)
        ? Number(todayStr.slice(8, 10))
        : calendarDays.length;
    const monthlyRate =
      daysPassedInMonth > 0
        ? Math.min(100, Math.round((monthDone / (habits.length * daysPassedInMonth)) * 100))
        : 0;

    return { weeklyRate, monthlyRate };
  }, [habits, last7Days, selectedMonth, calendarDays, todayStr]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Discipline & Habit Studio</h2>
          <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
            Gentle consistency builds mastery. Every check-in strengthens your rhythm.
          </p>
        </div>
        <button
          onClick={onAddHabit}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" /> New Habit
        </button>
      </div>

      {/* Consistency Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
          <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">7-Day Consistency</span>
          <p className="text-2xl font-bold mt-1 text-[#B08D57]">{stats.weeklyRate}%</p>
          <span className="text-[11px] text-[#8C7B70]">Rolling 7-day completion rate</span>
        </div>

        <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
          <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">Monthly Rhythm</span>
          <p className="text-2xl font-bold mt-1">{stats.monthlyRate}%</p>
          <span className="text-[11px] text-[#8C7B70]">Selected month consistency</span>
        </div>

        <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
          <span className="text-xs text-[#7A6B63] dark:text-[#A3968E]">Active Habits</span>
          <p className="text-2xl font-bold mt-1">{habits.length}</p>
          <span className="text-[11px] text-[#8C7B70]">Daily rituals tracked</span>
        </div>
      </div>

      {habits.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={Flame}
            title="Design Your Daily Rituals"
            description="Create custom habits to track languages, UGC filming, reading, and personal growth—without guilt or pressure."
            actionLabel="Create Custom Habit"
            onAction={onAddHabit}
          />
          <div className="p-5 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8C7B70] mb-3">
              Inspiration Ideas
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_HABITS.map((sh) => (
                <span
                  key={sh.name}
                  className="px-3 py-1.5 rounded-full text-xs bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#E2D9CB] dark:border-[#332B27] text-[#6A5B52] dark:text-[#B5A89E]"
                >
                  {sh.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 7-Day Interactive Tracker Matrix */}
          <div className="overflow-x-auto rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] p-5">
            <h3 className="text-base font-semibold mb-4">Weekly Check-In Matrix</h3>
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-[#8C7B70] border-b border-[#E6DFD3] dark:border-[#2E2723]">
                  <th className="py-3 pr-4">Habit</th>
                  {last7Days.map((d) => {
                    const dateObj = new Date(d + 'T00:00:00');
                    const isToday = d === todayStr;
                    return (
                      <th key={d} className="py-3 px-2 text-center">
                        <div className={isToday ? 'text-[#B08D57] font-bold' : ''}>
                          {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                        </div>
                        <div className="text-[10px] opacity-75">{dateObj.getDate()}</div>
                      </th>
                    );
                  })}
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]/60 dark:divide-[#2E2723]/60">
                {habits.map((habit) => {
                  const completedSet = new Set(habit.completedDates || []);
                  return (
                    <tr key={habit.id}>
                      <td className="py-3.5 pr-4">
                        <p className="text-sm font-semibold">{habit.name}</p>
                        {habit.category && (
                          <span className="text-[11px] text-[#8C7B70]">{habit.category}</span>
                        )}
                      </td>
                      {last7Days.map((d) => {
                        const done = completedSet.has(d);
                        return (
                          <td key={d} className="py-3.5 px-2 text-center">
                            <button
                              onClick={() => onToggleDate(habit.id, d)}
                              className={`w-8 h-8 rounded-xl inline-flex items-center justify-center transition-all ${
                                done
                                  ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412] shadow-xs scale-105'
                                  : 'bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#DDD3C5] dark:border-[#342C28] hover:border-[#B08D57]'
                              }`}
                              aria-label={`Toggle ${habit.name} on ${d}`}
                            >
                              {done && <Check className="w-4 h-4" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3.5 pl-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => onEditHabit(habit)}
                            className="p-1.5 rounded-lg hover:bg-[#EAE2D6] dark:hover:bg-[#28221E] text-[#7A6B63]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteHabit(habit)}
                            className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Monthly Habit Calendar Heatmap */}
          <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-semibold">Monthly Habit Calendar</h3>
                <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
                  Visual overview of completed habits per day
                </p>
              </div>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-[#FAF7F2] dark:bg-[#231E1B] border border-[#DDD3C5] dark:border-[#342C28] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-16 gap-2">
              {calendarDays.map((dateStr) => {
                const dayNum = Number(dateStr.slice(8, 10));
                const completedCount = habits.filter((h) =>
                  (h.completedDates || []).includes(dateStr)
                ).length;
                const ratio = habits.length > 0 ? completedCount / habits.length : 0;

                let bgClass = 'bg-[#FAF7F2] dark:bg-[#231E1B] border-[#E5DDD0] dark:border-[#302925]';
                if (ratio > 0 && ratio < 0.5) {
                  bgClass = 'bg-[#E8D7BC] dark:bg-[#4A3B28] border-[#D4B88C]';
                } else if (ratio >= 0.5 && ratio < 1) {
                  bgClass = 'bg-[#C6A26B] text-[#181412] border-[#B08D57]';
                } else if (ratio === 1) {
                  bgClass =
                    'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#E2C28E] dark:text-[#181412] border-[#3D2E27]';
                }

                return (
                  <div
                    key={dateStr}
                    title={`${formatDisplayDate(dateStr)}: ${completedCount}/${habits.length} habits`}
                    className={`p-2 rounded-xl border text-center transition-all ${bgClass}`}
                  >
                    <div className="text-xs font-semibold">{dayNum}</div>
                    <div className="text-[10px] opacity-80">
                      {completedCount}/{habits.length}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PlannerView({ tasks, onAddTask, onEditTask, onToggleTask, onDeleteTask }) {
  const [filterTimeframe, setFilterTimeframe] = useState('All'); // All, Daily, Weekly, Monthly
  const todayStr = getTodayStr();

  const dailyTasks = tasks.filter((t) => t.timeframe === 'Daily' || t.date === todayStr);
  const completedDaily = dailyTasks.filter((t) => t.completed).length;
  const dailyPct =
    dailyTasks.length > 0 ? Math.round((completedDaily / dailyTasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    const priorityOrder = { High: 1, Medium: 2, Low: 3 };
    return tasks
      .filter((t) => (filterTimeframe === 'All' ? true : t.timeframe === filterTimeframe))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (priorityOrder[a.priority] || 9) - (priorityOrder[b.priority] || 9);
      });
  }, [tasks, filterTimeframe]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">My Planner</h2>
          <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
            Organize Daily Tasks, Weekly Milestones, Monthly Goals, and hard deadlines.
          </p>
        </div>
        <button
          onClick={onAddTask}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Task / Goal
        </button>
      </div>

      {/* Daily Execution Progress Bar */}
      <div className="p-6 rounded-3xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-semibold">Daily Task Completion</h3>
            <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
              {completedDaily} of {dailyTasks.length} daily tasks completed
            </p>
          </div>
          <span className="text-xl font-bold text-[#B08D57]">{dailyPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#EAE2D6] dark:bg-[#2E2723] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8F6B32] to-[#C6A26B] transition-all duration-500"
            style={{ width: `${dailyPct}%` }}
          />
        </div>
      </div>

      {/* Timeframe Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Daily', 'Weekly', 'Monthly'].map((tf) => (
          <button
            key={tf}
            onClick={() => setFilterTimeframe(tf)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              filterTimeframe === tf
                ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412]'
                : 'bg-[#F4EFE6] dark:bg-[#1C1816] text-[#6A5B52] dark:text-[#A3968E] border border-[#E6DFD3] dark:border-[#2E2723]'
            }`}
          >
            {tf === 'All' ? 'All Items' : `${tf} Goals`}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No Tasks in This View"
          description="Add your daily filming checklist, weekly client outreach targets, or monthly revenue goals."
          actionLabel="Create First Task"
          onAction={onAddTask}
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const isOverdue = !task.completed && task.date && task.date < todayStr;
            return (
              <div
                key={task.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] hover:border-[#C6A26B] transition-all"
              >
                <div
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-center gap-3.5 flex-1 min-w-0 cursor-pointer"
                >
                  <button
                    type="button"
                    className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-[#3D2E27] border-[#3D2E27] text-white dark:bg-[#C6A26B] dark:border-[#C6A26B] dark:text-[#181412]'
                        : 'border-[#B8ABA0]'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        task.completed ? 'line-through opacity-50' : ''
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#8C7B70]">
                      <span className="px-2 py-0.5 rounded-md bg-[#EAE2D6] dark:bg-[#28221E]">
                        {task.timeframe || 'Daily'}
                      </span>
                      {task.date && (
                        <span className={isOverdue ? 'text-rose-600 font-semibold' : ''}>
                          Due: {formatDisplayDate(task.date)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full ${
                      task.priority === 'High'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                        : task.priority === 'Medium'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                    }`}
                  >
                    {task.priority}
                  </span>
                  <button
                    onClick={() => onEditTask(task)}
                    className="p-2 rounded-xl hover:bg-[#EAE2D6] dark:hover:bg-[#28221E] text-[#7A6B63]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="p-2 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VisionBoardView({ items, onAdd, onEdit, onDelete }) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set(['All']);
    items.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((i) => i.category === selectedCategory);
  }, [items, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Aesthetic Vision Board</h2>
          <p className="text-sm text-[#7A6B63] dark:text-[#A3968E]">
            Curate visual anchors, lifestyle aesthetics, and quotes that keep your vision vivid.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412] text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Vision Card
        </button>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412]'
                  : 'bg-[#F4EFE6] dark:bg-[#1C1816] text-[#6A5B52] dark:text-[#A3968E] border border-[#E6DFD3] dark:border-[#2E2723]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Curate Your Future Reality"
          description="Pin inspiring images, studio aesthetics, travel destinations, and affirmations organized by category."
          actionLabel="Add First Vision Card"
          onAction={onAdd}
        />
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {filtered.map((card) => (
            <div
              key={card.id}
              className="break-inside-avoid rounded-3xl overflow-hidden bg-[#F4EFE6] dark:bg-[#1C1816] border border-[#E6DFD3] dark:border-[#2E2723] shadow-xs group"
            >
              {card.image && (
                <div className="relative overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
              )}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  {card.category && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#EAE2D6] dark:bg-[#28221E] text-[#8F6B32] dark:text-[#D4B07A]">
                      {card.category}
                    </span>
                  )}
                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      onClick={() => onEdit(card)}
                      className="p-1.5 rounded-lg hover:bg-[#EAE2D6] dark:hover:bg-[#28221E] text-[#7A6B63]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(card)}
                      className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-bold">{card.title}</h3>
                {card.quote && (
                  <p className="text-xs italic text-[#6A5B52] dark:text-[#A3968E] leading-relaxed">
                    “{card.quote}”
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- FORM MODALS ---

function TransactionFormModal({ isOpen, onClose, initialData, dreams, onSave }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [savingsAmount, setSavingsAmount] = useState('');
  const [targetDreamId, setTargetDreamId] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [category, setCategory] = useState('UGC Brand Deal');
  const [type, setType] = useState('income');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setAmount(initialData?.amount || '');
      setSavingsAmount(initialData?.savingsAmount || '');
      setTargetDreamId('');
      setDate(initialData?.date || getTodayStr());
      setCategory(
        initialData?.category || (initialData?.type === 'expense' ? 'Equipment & Props' : 'UGC Brand Deal')
      );
      setType(initialData?.type || 'income');
      setComment(initialData?.comment || '');
      setError('');
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmt = Number(amount);
    const numSav = type === 'income' ? Number(savingsAmount) || 0 : 0;

    if (!title.trim()) return setError('Please enter a title.');
    if (isNaN(numAmt) || numAmt <= 0) return setError('Please enter a valid amount in KZT.');
    if (numSav < 0 || numSav > numAmt) {
      return setError('Savings allocation cannot exceed the total income amount.');
    }

    onSave({
      id: initialData?.id,
      title: title.trim(),
      amount: numAmt,
      savingsAmount: numSav,
      targetDreamId,
      date,
      category: category.trim() || 'General',
      type,
      comment: comment.trim()
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        initialData?.id
          ? 'Edit Transaction'
          : type === 'income'
          ? 'Record New Income'
          : 'Record New Expense'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Type Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#EFE9DF] dark:bg-[#26201D]">
          {['income', 'expense'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`py-2 rounded-xl text-xs font-semibold capitalize transition-all ${
                type === t
                  ? 'bg-[#3D2E27] text-[#FAF7F2] dark:bg-[#C6A26B] dark:text-[#181412]'
                  : 'text-[#7A6B63]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Title *</label>
          <input
            type="text"
            placeholder={type === 'income' ? 'e.g., Skincare Brand Reel #1' : 'e.g., Ring Light & Tripod'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Amount (₸) *</label>
            <input
              type="number"
              min="1"
              step="any"
              placeholder="50000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Date *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
            />
          </div>
        </div>

        {type === 'income' && (
          <div className="p-4 rounded-2xl bg-[#F3EDE2] dark:bg-[#251F1C] border border-[#E2D9CB] dark:border-[#362E29] space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#8F6B32] dark:text-[#D4B07A] mb-1">
                How much of this income are you saving? (₸)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g., 15000"
                value={savingsAmount}
                onChange={(e) => setSavingsAmount(e.target.value)}
                className="w-full px-4 py-2 rounded-xl text-sm bg-white dark:bg-[#1C1816] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
              />
              {Number(amount) > 0 && (
                <div className="flex gap-2 mt-2">
                  {[10, 20, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setSavingsAmount(Math.round((Number(amount) * pct) / 100))}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/80 dark:bg-[#1C1816] border border-[#DDD3C5] dark:border-[#3A322D] hover:border-[#B08D57]"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!initialData?.id && dreams.length > 0 && Number(savingsAmount) > 0 && (
              <div>
                <label className="block text-xs font-medium mb-1">
                  Deposit directly into a Dream Vault (Optional)
                </label>
                <select
                  value={targetDreamId}
                  onChange={(e) => setTargetDreamId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-[#1C1816] border border-[#DDD3C5] dark:border-[#3A322D]"
                >
                  <option value="">Keep in General Savings</option>
                  {dreams.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium mb-1">Category</label>
          <input
            type="text"
            placeholder="UGC Brand Deal, Retainer, Editing, Props, Lifestyle..."
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Comment / Note</label>
          <textarea
            rows="2"
            placeholder="Optional details..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full px-4 py-2 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D] focus:outline-none focus:border-[#B08D57]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Save Entry
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DreamFormModal({ isOpen, onClose, initialData, onSave }) {
  const [title, setTitle] = useState('');
  const [image, setImage] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');
  const [isMain, setIsMain] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setImage(initialData?.image || '');
      setTargetAmount(initialData?.targetAmount || '');
      setSavedAmount(initialData?.savedAmount ?? 0);
      setTargetDate(initialData?.targetDate || '');
      setDescription(initialData?.description || '');
      setIsMain(!!initialData?.isMain);
      setError('');
    }
  }, [isOpen, initialData]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const saved = Number(savedAmount) || 0;
    if (!title.trim()) return setError('Please enter your dream title.');
    if (isNaN(target) || target <= 0) return setError('Target amount must be greater than 0 ₸.');
    if (saved < 0) return setError('Saved amount cannot be negative.');

    onSave({
      id: initialData?.id,
      title: title.trim(),
      image,
      targetAmount: target,
      savedAmount: saved,
      targetDate,
      description: description.trim(),
      isMain,
      isAchieved: initialData?.isAchieved || saved >= target
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Dream' : 'Create New Dream'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-medium">{error}</div>
        )}

        <div>
          <label className="block text-xs font-medium mb-1">Dream Title *</label>
          <input
            type="text"
            placeholder="e.g., iPhone 16 Pro Max for 4K UGC Filming"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Target Amount (₸) *</label>
            <input
              type="number"
              min="1"
              placeholder="750000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Already Saved (₸)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={savedAmount}
              onChange={(e) => setSavedAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Target Achievement Date</label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Photo (URL or Upload from Device)</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Paste image URL or upload file..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="flex-1 px-4 py-2 rounded-xl text-xs bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
            <label className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E] cursor-pointer shrink-0">
              Upload
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Why This Dream Matters</label>
          <textarea
            rows="2"
            placeholder="Describe how achieving this dream elevates your life or creator career..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-2 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={isMain}
            onChange={(e) => setIsMain(e.target.checked)}
            className="rounded accent-[#B08D57]"
          />
          Set as my Primary Focus Dream on Dashboard
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Save Dream
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DepositDreamModal({ dream, onClose, onDeposit }) {
  const [amount, setAmount] = useState('');
  useEffect(() => {
    if (dream) setAmount('');
  }, [dream]);

  if (!dream) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (Number(amount) > 0) {
      onDeposit(dream.id, Number(amount));
    }
  };

  return (
    <Modal isOpen={!!dream} onClose={onClose} title={`Deposit into "${dream.title}"`} maxWidth="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[#7A6B63] dark:text-[#A3968E]">
          Current saved: <strong className="text-[#B08D57]">{formatKZT(dream.savedAmount)}</strong> /{' '}
          {formatKZT(dream.targetAmount)}
        </p>
        <div>
          <label className="block text-xs font-medium mb-1">Amount to Add (₸)</label>
          <input
            type="number"
            min="1"
            step="any"
            placeholder="10000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            autoFocus
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Add to Vault
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectFormModal({ isOpen, onClose, initialData, dreams, onSave }) {
  const [brand, setBrand] = useState('');
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState('Instagram Reel / TikTok');
  const [price, setPrice] = useState('');
  const [receivedDate, setReceivedDate] = useState(getTodayStr());
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState('Idea');
  const [savedAllocation, setSavedAllocation] = useState('');
  const [targetDreamId, setTargetDreamId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setBrand(initialData?.brand || '');
      setTitle(initialData?.title || '');
      setContentType(initialData?.contentType || 'Instagram Reel / TikTok');
      setPrice(initialData?.price || '');
      setReceivedDate(initialData?.receivedDate || getTodayStr());
      setDeadline(initialData?.deadline || '');
      setStatus(initialData?.status || 'Idea');
      setSavedAllocation(initialData?.savedAllocation || '');
      setTargetDreamId('');
      setError('');
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const numPrice = Number(price);
    if (!brand.trim() || !title.trim()) {
      return setError('Brand name and project title are required.');
    }
    if (isNaN(numPrice) || numPrice < 0) {
      return setError('Please enter a valid project fee in KZT.');
    }

    onSave({
      id: initialData?.id,
      brand: brand.trim(),
      title: title.trim(),
      contentType: contentType.trim() || 'UGC Video',
      price: numPrice,
      receivedDate,
      deadline,
      status,
      savedAllocation: Number(savedAllocation) || 0,
      targetDreamId
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit UGC Project' : 'New UGC Project'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-medium">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Brand / Client Name *</label>
            <input
              type="text"
              placeholder="e.g., La Roche-Posay"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Project Title *</label>
            <input
              type="text"
              placeholder="e.g., Morning Routine Unboxing"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Content Type</label>
            <input
              type="text"
              placeholder="TikTok, Reel, Product Photos, Review..."
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Project Fee (₸) *</label>
            <input
              type="number"
              min="0"
              placeholder="35000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Order Received Date</label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Deadline</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Project Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          >
            {PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-[#8C7B70] mt-1">
            Note: Project fee is counted as earned income only when status is set to Paid.
          </p>
        </div>

        {status === 'Paid' && initialData?.status !== 'Paid' && (
          <div className="p-3.5 rounded-2xl bg-[#F3EDE2] dark:bg-[#251F1C] border border-[#E2D9CB] dark:border-[#362E29] space-y-2.5">
            <label className="block text-xs font-semibold text-[#8F6B32] dark:text-[#D4B07A]">
              Savings Allocation from this Payout (₸)
            </label>
            <input
              type="number"
              min="0"
              max={price || undefined}
              placeholder="Optional amount to save..."
              value={savedAllocation}
              onChange={(e) => setSavedAllocation(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-[#1C1816] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
            {dreams.length > 0 && Number(savedAllocation) > 0 && (
              <select
                value={targetDreamId}
                onChange={(e) => setTargetDreamId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-[#1C1816] border border-[#DDD3C5] dark:border-[#3A322D]"
              >
                <option value="">General Savings</option>
                {dreams.map((d) => (
                  <option key={d.id} value={d.id}>
                    Deposit into: {d.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Save Project
          </button>
        </div>
      </form>
    </Modal>
  );
}

function HabitFormModal({ isOpen, onClose, initialData, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Personal Development');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setCategory(initialData?.category || 'Personal Development');
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initialData?.id,
      name: name.trim(),
      category: category.trim()
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Habit' : 'New Daily Habit'} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1">Habit Name *</label>
          <input
            type="text"
            placeholder="e.g., English Learning, UGC Scripting, Reading..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            autoFocus
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Focus Pillar</label>
          <input
            type="text"
            placeholder="Languages, UGC Career, Mindset, Programming..."
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Save Habit
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TaskFormModal({ isOpen, onClose, initialData, onSave }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [priority, setPriority] = useState('Medium');
  const [timeframe, setTimeframe] = useState('Daily');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setDate(initialData?.date || getTodayStr());
      setPriority(initialData?.priority || 'Medium');
      setTimeframe(initialData?.timeframe || 'Daily');
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialData?.id,
      title: title.trim(),
      date,
      priority,
      timeframe
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Task' : 'New Task or Goal'} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1">Task / Goal Description *</label>
          <input
            type="text"
            placeholder="e.g., Film B-roll for skincare video"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Horizon</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            >
              <option value="Daily">Daily Task</option>
              <option value="Weekly">Weekly Goal</option>
              <option value="Monthly">Monthly Goal</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Due Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}

function VisionFormModal({ isOpen, onClose, initialData, onSave }) {
  const [title, setTitle] = useState('');
  const [image, setImage] = useState('');
  const [quote, setQuote] = useState('');
  const [category, setCategory] = useState('Lifestyle');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setImage(initialData?.image || '');
      setQuote(initialData?.quote || '');
      setCategory(initialData?.category || 'Lifestyle');
    }
  }, [isOpen, initialData]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialData?.id,
      title: title.trim(),
      image,
      quote: quote.trim(),
      category: category.trim() || 'Inspiration'
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Vision Card' : 'Add to Vision Board'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1">Dream / Aesthetic Title *</label>
          <input
            type="text"
            placeholder="e.g., Minimalist Daylight Studio"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Category</label>
          <input
            type="text"
            placeholder="Career, Lifestyle, Travel, Workspace, Wellness..."
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Image (URL or Upload)</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Paste image URL or upload file..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="flex-1 px-4 py-2 rounded-xl text-xs bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
            />
            <label className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E] cursor-pointer shrink-0">
              Upload
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Inspiring Quote / Affirmation</label>
          <textarea
            rows="2"
            placeholder="Write an affirmation or quote..."
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            className="w-full px-4 py-2 rounded-xl text-sm bg-white dark:bg-[#26201D] border border-[#DDD3C5] dark:border-[#3A322D]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#EAE2D6] dark:bg-[#28221E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-xs font-semibold bg-[#3D2E27] dark:bg-[#C6A26B] text-[#FAF7F2] dark:text-[#181412]"
          >
            Pin to Board
          </button>
        </div>
      </form>
    </Modal>
  );
}