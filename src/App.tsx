/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  LayoutDashboard, 
  Users, 
  HardHat, 
  Settings, 
  Package, 
  Printer, 
  Download, 
  Upload, 
  Save, 
  Moon, 
  Sun, 
  Menu, 
  HelpCircle,
  Search,
  Filter,
  MoreVertical,
  Trash2,
  Copy,
  Edit,
  ArrowRight,
  Maximize2,
  Minimize2,
  Target,
  Link as LinkIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Task, 
  Company, 
  Resource, 
  Holiday, 
  Baseline, 
  Template, 
  AppState,
  TaskLevel,
  TaskStatus,
  ProjectInfo
} from './types';
import { 
  parseDate, 
  FMT, 
  getToday, 
  isWE, 
  computeGStart, 
  getWeekNumber, 
  workDays, 
  addWorkDays, 
  nextWorkDay 
} from './utils/dateUtils';
import { COLORS, TASK_SWATCHES, DEFAULT_COMPANIES, DEFAULT_TEMPLATES } from './constants';

const LS_KEY = 'clauger_planning_moe_v1_2';

const INITIAL_PROJECT: ProjectInfo = {
  title: 'Nouveau Projet',
  aff: 'AF-2024-001',
  client: 'Client Industriel',
  site: 'Site de Lyon',
  moe: 'MOE Clauger',
  ca: '0',
  ver: '1.0'
};

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved state', e);
      }
    }
    return {
      project: INITIAL_PROJECT,
      tasks: [],
      companies: DEFAULT_COMPANIES,
      resources: [],
      holidays: [],
      baselines: [],
      templates: DEFAULT_TEMPLATES
    };
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('clauger_theme') as any) || 'light';
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'tasks' | 'entities' | 'resources' | 'config' | 'templates'>('tasks');
  const [zoom, setZoom] = useState(25);
  const [showLinks, setShowLinks] = useState(false);
  const [showBaseline, setShowBaseline] = useState(false);
  const [showCriticalPath, setShowCriticalPath] = useState(false);
  const [showPercent, setShowPercent] = useState(true);
  const [showStatus, setShowStatus] = useState(true);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const ganttRef = useRef<HTMLDivElement>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    localStorage.setItem('clauger_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Derived data
  const sortedTasks = useMemo(() => {
    return [...state.tasks].sort((a, b) => a.order - b.order);
  }, [state.tasks]);

  const allDates = useMemo(() => {
    const dates: string[] = [];
    state.tasks.forEach(t => {
      dates.push(t.start);
      dates.push(t.end);
    });
    if (dates.length === 0) dates.push(FMT(getToday()));
    return dates;
  }, [state.tasks]);

  const gStart = useMemo(() => computeGStart(allDates), [allDates]);
  const gStartMs = gStart.getTime();

  const getEffectiveStatus = (t: Task): TaskStatus | 'late' => {
    if (t.status === 'done') return 'done';
    if (t.status === 'blocked') return 'blocked';
    const end = parseDate(t.end);
    if (end < getToday() && t.progress < 100) return 'late';
    return t.status;
  };

  const dayIdx = (dateStr: string) => {
    const d = parseDate(dateStr);
    return Math.round((d.getTime() - gStartMs) / 86400000);
  };

  // KPI Calculations
  const kpis = useMemo(() => {
    const totalT = state.tasks.length;
    const phases = state.tasks.filter(t => t.level === 0).length;
    const avgProgress = totalT > 0 ? state.tasks.reduce((acc, t) => acc + t.progress, 0) / totalT : 0;
    const late = state.tasks.filter(t => getEffectiveStatus(t) === 'late').length;
    const critical = state.tasks.filter(t => t.priority === 'critical').length; // Mock simplified: critical priority as critical path for now
    
    let duration = 0;
    let minDate = allDates.length > 0 ? allDates[0] : FMT(getToday());
    let maxDate = allDates.length > 0 ? allDates[0] : FMT(getToday());
    
    allDates.forEach(d => {
      if (d < minDate) minDate = d;
      if (d > maxDate) maxDate = d;
    });
    
    duration = workDays(minDate, maxDate, state.holidays.map(h => h.date));

    return { totalT, phases, avgProgress, late, critical, duration, minDate, maxDate };
  }, [state.tasks, state.holidays, allDates]);

  // Handlers
  const addTask = (level: TaskLevel = 1, parentId: string | null = null) => {
    const today = FMT(getToday());
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      name: level === 0 ? 'NOUVELLE PHASE' : 'Nouvelle tâche',
      level,
      parentId,
      start: today,
      end: FMT(addWorkDays(today, 5, state.holidays.map(h => h.date))),
      progress: 0,
      status: 'todo',
      companyId: null,
      resourceId: null,
      color: '',
      priority: 'normal',
      notes: '',
      predecessorId: null,
      milestone: false,
      order: state.tasks.length
    };
    setState(prev => ({ ...prev, tasks: [...prev.tasks, newTask] }));
    setEditingTask(newTask);
  };

  const saveTask = (task: Task) => {
    setState(prev => {
      const idx = prev.tasks.findIndex(t => t.id === task.id);
      let newTasks = [...prev.tasks];
      if (idx > -1) {
        newTasks[idx] = task;
      } else {
        newTasks.push(task);
      }
      
      // Auto-recalculate phase dates
      if (task.parentId) {
        const parentIdx = newTasks.findIndex(t => t.id === task.parentId);
        if (parentIdx > -1) {
          const children = newTasks.filter(t => t.parentId === task.parentId);
          const minS = children.map(c => c.start).sort()[0];
          const maxE = children.map(c => c.end).sort().reverse()[0];
          newTasks[parentIdx] = { ...newTasks[parentIdx], start: minS, end: maxE };
        }
      }

      return { ...prev, tasks: newTasks };
    });
    setEditingTask(null);
  };

  const deleteTask = (id: string) => {
    if (confirm('Supprimer cette tâche ?')) {
      setState(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== id && t.parentId !== id) }));
      setEditingTask(null);
    }
  };

  const scrollToday = () => {
    const idx = dayIdx(FMT(getToday()));
    if (ganttRef.current) {
      const scrollPos = idx * zoom - 200;
      ganttRef.current.scrollTo({ left: scrollPos, behavior: 'smooth' });
    }
  };

  // Logo Component
  const Logo = () => (
    <div className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
        <rect width="36" height="36" rx="5" fill={COLORS.accent}/>
        <polygon points="18,4 32,12 32,24 18,32 4,24 4,12"
                 fill="none" stroke="#fff" strokeWidth="2"/>
        <circle cx="18" cy="18" r="4" fill="#fff"/>
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-bold text-lg tracking-tight">CLAUGER</span>
        <span className="text-[10px] opacity-70 font-mono">PLANNING MOE v{state.project.ver}</span>
      </div>
    </div>
  );

  const recalculatePhases = () => {
    setState(prev => {
      let newTasks = [...prev.tasks];
      const phases = newTasks.filter(t => t.level === 0);
      phases.forEach(phase => {
        const children = newTasks.filter(t => t.parentId === phase.id);
        if (children.length > 0) {
          const minS = children.map(c => c.start).sort()[0];
          const maxE = children.map(c => c.end).sort().reverse()[0];
          const idx = newTasks.findIndex(t => t.id === phase.id);
          newTasks[idx] = { ...newTasks[idx], start: minS, end: maxE };
        }
      });
      return { ...prev, tasks: newTasks };
    });
  };

  const insertTemplate = (template: Template) => {
    const today = getToday();
    const newTasks: Task[] = template.tasks.map((tt, i) => {
      const start = addWorkDays(today, tt.offsetStart, state.holidays.map(h => h.date));
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: tt.name,
        level: tt.level,
        parentId: null, // Simplified: for now flat insertion or first one as parent
        start: FMT(start),
        end: FMT(addWorkDays(start, tt.duration, state.holidays.map(h => h.date))),
        progress: 0,
        status: 'todo',
        companyId: null,
        resourceId: null,
        color: tt.color,
        priority: tt.priority,
        notes: '',
        predecessorId: null,
        milestone: false,
        order: state.tasks.length + i
      };
    });
    // Wire up children if they follow a phase
    let currentParentId: string | null = null;
    newTasks.forEach(nt => {
      if (nt.level === 0) currentParentId = nt.id;
      else if (nt.level > 0 && currentParentId) nt.parentId = currentParentId;
    });

    setState(prev => ({ ...prev, tasks: [...prev.tasks, ...newTasks] }));
    setActiveTab('tasks');
  };

  return (
    <div className={`flex flex-col h-screen overflow-hidden transition-colors ${theme === 'dark' ? 'bg-[#0f1923] text-white' : 'bg-[#f0f4f8] text-[#1a2b3c]'}`}>
      {/* Topbar */}
      <header className={`h-[52px] px-4 flex items-center justify-between border-b shrink-0 ${theme === 'dark' ? 'bg-[#1a2738] border-[#2d3a4d]' : 'bg-white border-[#d1dce8] shadow-sm'}`}>
        <div className="flex items-center gap-6">
          <Logo />
          <button 
            onClick={() => setShowProjectModal(true)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${theme === 'dark' ? 'bg-[#2d3a4d] hover:bg-[#3d4a5d]' : 'bg-[#e8f4fd] text-[#0077b6] hover:bg-[#d1e9f9]'}`}
          >
            {state.project.title}
          </button>
          
          <div className="flex items-center gap-1 border-l pl-4 border-opacity-20 ml-2">
            <button onClick={() => addTask(1)} className="p-1.5 hover:bg-black/10 rounded-md transition-all flex items-center gap-1 text-sm font-medium">
              <Plus size={16} /> <span className="hidden lg:inline">Tâche</span>
            </button>
            <button onClick={() => addTask(1, null)} className="p-1.5 hover:bg-black/10 rounded-md transition-all flex items-center gap-1 text-sm font-medium">
              <Target size={16} /> <span className="hidden lg:inline">Jalon</span>
            </button>
            <button onClick={recalculatePhases} title="Recalculer les dates des phases" className="p-1.5 hover:bg-black/10 rounded-md transition-all flex items-center gap-1 text-sm font-medium text-emerald-500">
              <CheckCircle2 size={16} /> <span className="hidden lg:inline">Phases</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-black/10 rounded-full"><Printer size={18} /></button>
          <button onClick={() => {
            const stateJson = JSON.stringify(state);
            const html = `
<!DOCTYPE html>
<html>
<head>
  <title>CLAUGER Planning - ${state.project.title}</title>
  <meta charset="utf-8">
  <style>
    body { font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #f0f4f8; }
    .card { background: white; padding: 2rem; border-radius: 1rem; shadow: 0 10px 15px -3px rgba(0,0,0,0.1); text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <h1>CLAUGER Planning MOE</h1>
    <p>Ce fichier est une sauvegarde de votre planning.</p>
    <p>Pour le visualiser, importez-le dans l'application principale.</p>
    <textarea id="_app_data" style="display:none">${stateJson.replace(/<\/script>/g, '<\\/script>')}</textarea>
    <button onclick="alert('Importez ce fichier dans l\\'application CLAUGER Planning pour continuer.')">Informations</button>
  </div>
</body>
</html>`;
            const blob = new Blob([html], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `clauger_planning_${state.project.aff}.html`;
            a.click();
          }} className="p-2 hover:bg-black/10 rounded-full" title="Enregistrer en HTML"><Save size={18} /></button>
          <button className="p-2 hover:bg-black/10 rounded-full"><Download size={18} /></button>
          <button className="p-2 hover:bg-black/10 rounded-full border border-current border-opacity-10 ml-2" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button className="p-2 hover:bg-black/10 rounded-full" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu size={18} />
          </button>
        </div>
      </header>

      {/* KPI Bar */}
      <div className={`grid grid-cols-5 h-[70px] border-b shrink-0 ${theme === 'dark' ? 'bg-[#1a2738] border-[#2d3a4d]' : 'bg-white border-[#d1dce8]'}`}>
        <div className="flex flex-col justify-center px-6 border-r border-current border-opacity-10">
          <span className="text-[10px] uppercase tracking-wider opacity-60">Tâches / Phases</span>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold">{kpis.totalT}</span>
            <span className="text-xs opacity-50">/ {kpis.phases} phases</span>
          </div>
        </div>
        <div className="flex flex-col justify-center px-6 border-r border-current border-opacity-10">
          <span className="text-[10px] uppercase tracking-wider opacity-60">Avancement Global</span>
          <div className="flex flex-col gap-1">
            <span className="text-xl font-bold">{Math.round(kpis.avgProgress)}%</span>
            <div className="w-full h-1 bg-current bg-opacity-10 rounded-full overflow-hidden">
               <div className="h-full bg-[#2a9d8f]" style={{ width: `${kpis.avgProgress}%` }} />
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center px-6 border-r border-current border-opacity-10">
          <span className="text-[10px] uppercase tracking-wider opacity-60">Tâches en Retard</span>
          <span className="text-xl font-bold text-[#d62828]">{kpis.late}</span>
        </div>
        <div className="flex flex-col justify-center px-6 border-r border-current border-opacity-10">
          <span className="text-[10px] uppercase tracking-wider opacity-60">Priorité Critique</span>
          <span className="text-xl font-bold text-[#e9a800]">{kpis.critical}</span>
        </div>
        <div className="flex flex-col justify-center px-6">
          <span className="text-[10px] uppercase tracking-wider opacity-60">Durée Projet</span>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold">{kpis.duration}</span>
            <span className="text-xs opacity-50">j.o.</span>
          </div>
        </div>
      </div>

      <main className="flex grow overflow-hidden">
        {/* Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.aside 
              initial={{ width: 0 }}
              animate={{ width: 340 }}
              exit={{ width: 0 }}
              className={`h-full border-r relative flex flex-col shrink-0 ${theme === 'dark' ? 'bg-[#1a2738] border-[#2d3a4d]' : 'bg-white border-[#d1dce8]'}`}
            >
              <div className="flex border-b border-current border-opacity-10 overflow-x-auto no-scrollbar">
                <TabButton active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} icon={<LayoutDashboard size={14}/>} label="📋 Tâches" />
                <TabButton active={activeTab === 'entities'} onClick={() => setActiveTab('entities')} icon={<Users size={14}/>} label="🏢 Entrep." />
                <TabButton active={activeTab === 'resources'} onClick={() => setActiveTab('resources')} icon={<HardHat size={14}/>} label="👷 Ress." />
                <TabButton active={activeTab === 'templates'} onClick={() => setActiveTab('templates')} icon={<Package size={14}/>} label="📦 Modèles" />
                <TabButton active={activeTab === 'config'} onClick={() => setActiveTab('config')} icon={<Settings size={14}/>} label="⚙️" />
              </div>

              <div className="grow overflow-y-auto p-4 space-y-4">
                {activeTab === 'tasks' && (
                  <>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" size={16} />
                      <input 
                        type="text" 
                        placeholder="Rechercher une tâche..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-[#0077b6] outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      {sortedTasks.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase())).map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          theme={theme} 
                          onClick={() => setEditingTask(task)} 
                          onDelete={() => deleteTask(task.id)}
                          companies={state.companies}
                        />
                      ))}
                    </div>
                  </>
                )}
                
                {activeTab === 'entities' && (
                  <div className="space-y-3">
                    <button onClick={() => setEditingCompany({ id: Math.random().toString(), name: '', role: '', contact: '', phone: '', email: '', address: '', color: COLORS.accent })} className="w-full py-2 bg-[#0077b6] text-white rounded-lg flex items-center justify-center gap-2 text-sm font-medium">
                      <Plus size={16} /> Ajouter une entreprise
                    </button>
                    {state.companies.map(c => (
                      <div key={c.id} className={`p-3 rounded-xl border relative group transition-all hover:shadow-md ${theme === 'dark' ? 'bg-[#2d3a4d] border-[#3d4a5d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold" style={{ backgroundColor: c.color }}>
                            {c.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-sm">{c.name}</div>
                            <div className="text-[10px] opacity-60 uppercase">{c.role}</div>
                          </div>
                        </div>
                        <div className="flex gap-2 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditingCompany(c)} className="p-1 hover:bg-black/10 rounded"><Edit size={14} /></button>
                          <button onClick={() => setState(prev => ({ ...prev, companies: prev.companies.filter(co => co.id !== c.id) }))} className="p-1 hover:bg-red-500/10 text-red-500 rounded"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'templates' && (
                  <div className="space-y-4">
                    {state.templates.map(t => (
                      <div key={t.id} className={`p-4 rounded-xl border group transition-all hover:shadow-md ${theme === 'dark' ? 'bg-[#2d3a4d] border-[#3d4a5d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}>
                        <div className="flex items-center gap-2 mb-2">
                           <span className="text-xl">{t.category === 'froid' ? '❄️' : t.category === 'elec' ? '⚡' : '📋'}</span>
                           <h4 className="font-bold text-sm">{t.name}</h4>
                        </div>
                        <p className="text-[11px] opacity-60 mb-4">{t.description}</p>
                        <button 
                          onClick={() => insertTemplate(t)}
                          className="w-full py-2 bg-[#0077b6] text-white rounded-lg flex items-center justify-center gap-2 text-xs font-bold hover:bg-[#023e8a]"
                        >
                          🚀 Insérer ce modèle
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'resources' && (
                  <div className="space-y-3">
                    <button onClick={() => setEditingResource({ id: Math.random().toString(), name: '', role: '', companyId: state.companies[0]?.id || '', phone: '', email: '' })} className="w-full py-2 bg-[#0077b6] text-white rounded-lg flex items-center justify-center gap-2 text-sm font-medium">
                      <Plus size={16} /> Ajouter une ressource
                    </button>
                    {state.resources.map(r => (
                      <div key={r.id} className={`p-3 rounded-xl border relative group transition-all ${theme === 'dark' ? 'bg-[#2d3a4d] border-[#3d4a5d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}>
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#e8f4fd] text-[#0077b6] flex items-center justify-center font-bold">
                               {r.name.charAt(0)}
                            </div>
                            <div>
                               <div className="font-bold text-sm">{r.name}</div>
                               <div className="text-[10px] opacity-60 uppercase">{r.role}</div>
                            </div>
                         </div>
                         <div className="flex gap-2 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setEditingResource(r)} className="p-1 hover:bg-black/10 rounded"><Edit size={14} /></button>
                         </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'config' && (
                  <div className="space-y-6">
                    <section>
                      <h3 className="text-xs font-bold uppercase opacity-60 mb-2">Jours Fériés</h3>
                      <div className="space-y-1">
                        {state.holidays.map((h, i) => (
                          <div key={i} className={`flex items-center justify-between p-2 rounded text-sm ${theme === 'dark' ? 'bg-[#2d3a4d]' : 'bg-black/5'}`}>
                            <span>{h.label} ({h.date})</span>
                            <button onClick={() => setState(prev => ({ ...prev, holidays: prev.holidays.filter((_, idx) => idx !== i) }))} className="text-red-500 hover:bg-red-500/10 p-1 rounded"><Trash2 size={14}/></button>
                          </div>
                        ))}
                        <button 
                          onClick={() => {
                            const d = prompt('Date (YYYY-MM-DD) ?', FMT(getToday()));
                            const l = prompt('Libellé ?', 'Férié');
                            if (d && l) setState(prev => ({ ...prev, holidays: [...prev.holidays, { date: d, label: l }] }));
                          }}
                          className="w-full py-1.5 border border-dashed border-current border-opacity-30 rounded-lg text-xs hover:bg-black/5 transition-colors"
                        >
                          ＋ Ajouter un jour férié
                        </button>
                      </div>
                    </section>
                    
                    <section>
                      <h3 className="text-xs font-bold uppercase opacity-60 mb-2">Exportations</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => {
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
                          const dlAnchorElem = document.createElement('a');
                          dlAnchorElem.setAttribute("href", dataStr);
                          dlAnchorElem.setAttribute("download", `clauger_planning_${state.project.aff}.json`);
                          dlAnchorElem.click();
                        }} className={`p-2 rounded text-[10px] font-bold uppercase flex items-center justify-center gap-1 hover:bg-black/10 ${theme === 'dark' ? 'bg-[#2d3a4d]' : 'bg-black/5'}`}>
                          <Download size={14}/> JSON
                        </button>
                        <button onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = '.json';
                          input.onchange = (e: any) => {
                            const file = e.target.files[0];
                            const reader = new FileReader();
                            reader.readAsText(file, "UTF-8");
                            reader.onload = (readerEvent) => {
                              try {
                                const content = JSON.parse(readerEvent.target?.result as string);
                                setState(content);
                              } catch (e) {
                                alert('Fichier JSON invalide');
                              }
                            }
                          };
                          input.click();
                        }} className={`p-2 rounded text-[10px] font-bold uppercase flex items-center justify-center gap-1 hover:bg-black/10 ${theme === 'dark' ? 'bg-[#2d3a4d]' : 'bg-black/5'}`}>
                          <Upload size={14}/> Importer
                        </button>
                      </div>
                    </section>

                    <button 
                      onClick={() => { if(confirm('TOUT EFFACER ?')) setState({ project: INITIAL_PROJECT, tasks: [], companies: DEFAULT_COMPANIES, resources: [], holidays: [], baselines: [], templates: DEFAULT_TEMPLATES }) }}
                      className="w-full py-2 border border-red-500/50 text-red-500 rounded-lg hover:bg-red-500/10 transition-colors text-sm font-bold mt-10"
                    >
                      🗑️ TOUT EFFACER
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Gantt Content Area */}
        <div className="grow overflow-hidden flex flex-col relative">
          {/* Gantt Toolbar */}
          <div className={`h-10 px-4 flex items-center justify-between border-b shrink-0 ${theme === 'dark' ? 'bg-[#2d3a4d] border-[#3d4a5d]' : 'bg-[#e8f4fd] border-[#d1dce8]'}`}>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <button onClick={() => setZoom(Math.max(10, zoom - 4))} className="p-1 hover:bg-black/10 rounded"><Minimize2 size={14}/></button>
                <input type="range" min="10" max="42" value={zoom} onChange={(e) => setZoom(parseInt(e.target.value))} className="w-24 accent-[#0077b6]" />
                <button onClick={() => setZoom(Math.min(42, zoom + 4))} className="p-1 hover:bg-black/10 rounded"><Maximize2 size={14}/></button>
                <span className="text-[10px] font-mono opacity-60">{zoom}px</span>
              </div>
              <div className="border-l border-current border-opacity-10 h-4 mx-2" />
              <button 
                onClick={scrollToday} 
                className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-colors ${theme === 'dark' ? 'bg-[#00b4d8] text-white font-bold' : 'bg-white text-[#0077b6] border border-[#0077b6] hover:bg-[#0077b6] hover:text-white'}`}
              >
                📍 Aujourd'hui
              </button>
            </div>

            <div className="flex items-center gap-2">
               <Toggle value={showLinks} onChange={setShowLinks} label="🔗 Liens" />
               <Toggle value={showBaseline} onChange={setShowBaseline} label="📐 BL" />
               <Toggle value={showCriticalPath} onChange={setShowCriticalPath} label="🔴 Crit." />
            </div>
          </div>

          {/* Timeline & Gantt Scrollable */}
          <div 
            ref={ganttRef}
            className="grow overflow-auto relative select-none"
          >
            <GanttTable 
              state={state} 
              zoom={zoom} 
              theme={theme} 
              gStart={gStart} 
              tasks={sortedTasks}
              onEditTask={setEditingTask}
              showPercent={showPercent}
              showStatus={showStatus}
            />
          </div>
        </div>
      </main>

      {/* Modals and Overlays */}
      <AnimatePresence>
        {editingTask && (
          <TaskModal 
            task={editingTask} 
            onClose={() => setEditingTask(null)} 
            onSave={saveTask} 
            onDelete={deleteTask}
            companies={state.companies}
            allTasks={state.tasks.filter(t => t.id !== editingTask.id)}
            holidays={state.holidays}
            theme={theme}
          />
        )}
        {editingCompany && (
          <CompanyModal
             company={editingCompany}
             onClose={() => setEditingCompany(null)}
             onSave={(comp: Company) => {
               setState(prev => {
                 const idx = prev.companies.findIndex(c => c.id === comp.id);
                 let newComps = [...prev.companies];
                 if (idx > -1) newComps[idx] = comp; else newComps.push(comp);
                 return { ...prev, companies: newComps };
               });
               setEditingCompany(null);
             }}
             theme={theme}
          />
        )}
        {editingResource && (
          <ResourceModal
            resource={editingResource}
            companies={state.companies}
            onClose={() => setEditingResource(null)}
            onSave={(res: Resource) => {
              setState(prev => {
                const idx = prev.resources.findIndex(r => r.id === res.id);
                let newRes = [...prev.resources];
                if (idx > -1) newRes[idx] = res; else newRes.push(res);
                return { ...prev, resources: newRes };
              });
              setEditingResource(null);
            }}
            theme={theme}
          />
        )}
        {showProjectModal && (
          <ProjectModal
            project={state.project}
            onClose={() => setShowProjectModal(false)}
            onSave={(proj: ProjectInfo) => {
              setState(prev => ({ ...prev, project: proj }));
              setShowProjectModal(false);
            }}
            theme={theme}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-components ---

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`px-3 py-3 text-xs font-bold whitespace-nowrap transition-all border-b-2 ${active ? 'border-[#0077b6] text-[#0077b6]' : 'border-transparent opacity-60 hover:opacity-100'}`}
    >
      <div className="flex items-center gap-1.5 uppercase tracking-wider">
        {icon}
        {label}
      </div>
    </button>
  );
}

function Toggle({ value, onChange, label }: { value: boolean, onChange: (v: boolean) => void, label: string }) {
  return (
    <button 
      onClick={() => onChange(!value)}
      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${value ? 'bg-[#0077b6] text-white' : 'bg-black/5 opacity-60 hover:bg-black/10'}`}
    >
      {label}
    </button>
  );
}

interface TaskCardProps {
  key?: string | number;
  task: Task;
  theme: string;
  onClick: () => void;
  onDelete: () => void;
  companies: Company[];
}

function TaskCard({ task, theme, onClick, onDelete, companies }: TaskCardProps) {
  const company = companies.find(c => c.id === task.companyId);
  const color = task.color || company?.color || '#94a3b8';
  
  return (
    <div 
      className={`relative p-3 rounded-xl border group cursor-pointer transition-all hover:translate-x-1 ${theme === 'dark' ? 'bg-[#2d3a4d] border-[#3d4a5d] hover:border-[#00b4d8]' : 'bg-[#f8fafc] border-[#d1dce8] hover:border-[#0077b6]'}`}
      onClick={onClick}
      style={{ marginLeft: task.level * 12 }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ backgroundColor: color }} />
      
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-0.5">
          <span className={`font-bold leading-tight ${task.level === 0 ? 'text-sm font-black uppercase' : 'text-xs'}`}>
            {task.name}
          </span>
          <div className="flex items-center gap-2 text-[10px] opacity-60 font-medium">
             <span className="flex items-center gap-1"><Clock size={10} /> {task.start}</span>
             {company && <span className="flex items-center gap-1"><Briefcase size={10} /> {company.name}</span>}
          </div>
        </div>
        <span className="text-[10px] font-bold">{task.progress}%</span>
      </div>

      <div className="mt-2 w-full h-1 bg-black/5 rounded-full overflow-hidden">
        <div className="h-full" style={{ width: `${task.progress}%`, backgroundColor: color }} />
      </div>

      <div className="flex gap-2 absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-inherit p-1 rounded">
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-red-500 hover:bg-red-500/10 p-1 rounded"><Trash2 size={12}/></button>
      </div>
    </div>
  );
}

// --- Gantt Table UI ---
function GanttTable({ state, zoom, theme, gStart, tasks, onEditTask, showPercent, showStatus }: any) {
  const holidayDates = state.holidays.map((h: any) => h.date);
  const todayStr = FMT(getToday());
  const gStartMs = gStart.getTime();

  // Columns generation
  const daysToShow = 90; // Default look ahead
  const columns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < daysToShow; i++) {
      const d = new Date(gStartMs + i * 86400000);
      cols.push({
        date: FMT(d),
        dayNum: d.getDate(),
        month: d.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }),
        wk: getWeekNumber(d),
        isWE: isWE(d),
        isH: holidayDates.includes(FMT(d)),
        isToday: FMT(d) === todayStr
      });
    }
    return cols;
  }, [gStartMs, holidayDates, todayStr]);

  // Month spans for header
  const monthSpans = useMemo(() => {
    const spans: any[] = [];
    let currentMonth = '';
    columns.forEach(c => {
      if (c.month !== currentMonth) {
        spans.push({ label: c.month, length: 1 });
        currentMonth = c.month;
      } else {
        spans[spans.length - 1].length++;
      }
    });
    return spans;
  }, [columns]);

  return (
    <div className="inline-block min-w-full">
      <table className="border-collapse table-fixed bg-inherit">
        <thead className="sticky top-0 z-20">
          {/* Month row */}
          <tr className="h-8">
            <th className="sticky left-0 z-30 bg-inherit border-b border-r border-[#d1dce8] w-[32px]"></th>
            <th className="sticky left-[32px] z-30 bg-inherit border-b border-r border-[#d1dce8] w-[200px]"></th>
            <th className="sticky left-[232px] z-30 bg-inherit border-b border-r border-[#d1dce8] w-[90px]"></th>
            <th className="sticky left-[322px] z-30 bg-inherit border-b border-r border-[#d1dce8] w-[72px]"></th>
            {monthSpans.map((m, i) => (
              <th key={i} colSpan={m.length} className={`text-[10px] uppercase tracking-wider font-bold text-white text-center border-b border-r border-white/20`} style={{ backgroundColor: COLORS.accent }}>
                {m.label}
              </th>
            ))}
          </tr>
          {/* Week row */}
          <tr className="h-6">
            <th className="sticky left-0 z-30 bg-inherit border-b border-r border-[#d1dce8]"></th>
            <th className="sticky left-[32px] z-30 bg-inherit border-b border-r border-[#d1dce8]"></th>
            <th className="sticky left-[232px] z-30 bg-inherit border-b border-r border-[#d1dce8]"></th>
            <th className="sticky left-[322px] z-30 bg-inherit border-b border-r border-[#d1dce8]"></th>
            {columns.map((c, i) => (
              i === 0 || c.wk !== columns[i-1].wk ? (
                <th key={i} colSpan={7} className={`text-[9px] font-bold text-center border-b border-r border-[#d1dce8] ${theme === 'dark' ? 'bg-[#0077b6]/30' : 'bg-[#e8f4fd] text-[#0077b6]'}`}>
                  S{c.wk}
                </th>
              ) : null
            )).filter(Boolean)}
          </tr>
          {/* Day row */}
          <tr className="h-8">
            <th className="sticky left-0 z-30 bg-inherit border-b border-r border-[#d1dce8] text-[9px] opacity-40">N°</th>
            <th className="sticky left-[32px] z-30 bg-inherit border-b border-r border-[#d1dce8] text-xs px-2 text-left">Désignation</th>
            <th className="sticky left-[232px] z-30 bg-inherit border-b border-r border-[#d1dce8] text-xs px-2 text-left">Entrep.</th>
            <th className="sticky left-[322px] z-30 bg-inherit border-b border-r border-[#d1dce8] text-xs px-2 text-center">Début</th>
            {columns.map((c, i) => (
              <th key={i} className={`text-[10px] font-mono border-r border-b border-[#d1dce8] ${c.isToday ? 'bg-yellow-400 font-bold' : c.isWE ? 'bg-black/5 opacity-40' : c.isH ? 'bg-red-100 text-red-500' : ''}`} style={{ width: zoom }}>
                {c.dayNum}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tasks.map((t: Task, idx: number) => {
             const company = state.companies.find((c: any) => c.id === t.companyId);
             const barColor = t.color || company?.color || COLORS.accent;
             const startIdx = dayIdx(t.start);
             const endIdx = dayIdx(t.end);
             const width = (endIdx - startIdx + 1) * zoom;
             const left = startIdx * zoom;

             return (
               <tr key={t.id} onDoubleClick={() => onEditTask(t)} className={`h-[32px] hover:bg-black/5 transition-colors group`}>
                 <td className="sticky left-0 z-10 bg-inherit border-r border-b border-[#d1dce8] text-[10px] text-center opacity-40">{idx+1}</td>
                 <td className={`sticky left-[32px] z-10 bg-inherit border-r border-b border-[#d1dce8] text-xs px-2 truncate font-medium ${t.level === 0 ? 'uppercase font-black' : ''}`} style={{ paddingLeft: t.level * 12 + 8 }}>
                    {t.name}
                 </td>
                 <td className="sticky left-[232px] z-10 bg-inherit border-r border-b border-[#d1dce8] text-[9px] px-2 uppercase font-bold truncate opacity-80">
                    {company?.name || '-'}
                 </td>
                 <td className="sticky left-[322px] z-10 bg-inherit border-r border-b border-[#d1dce8] text-[10px] text-center font-mono opacity-60">
                    {t.start.split('-').slice(1).reverse().join('/')}
                 </td>
                 {columns.map((c, i) => (
                   <td key={i} className={`border-r border-b border-[#d1dce8]/50 ${c.isWE ? 'bg-black/5' : c.isH ? 'bg-red-50 text-red-500/20' : ''}`}>
                      {/* Bar Container */}
                      {i === startIdx && (
                        <div 
                          className="absolute h-5 top-1.5 z-10 rounded shadow-md flex items-center px-2 cursor-pointer transition-transform hover:scale-[1.02]"
                          style={{ 
                            left: 0, 
                            width: width - 2, 
                            backgroundColor: barColor,
                            marginLeft: 1
                          }}
                        >
                          <div className="absolute left-0 top-0 bottom-0 bg-white/30" style={{ width: `${t.progress}%` }} />
                          {t.milestone && (
                            <div className="absolute -left-1.5 top-0 bottom-0 flex items-center">
                               <div className="w-3 h-3 bg-yellow-400 rotate-45 border border-black/20 shadow-sm" />
                            </div>
                          )}
                          <span className="text-[10px] text-white font-bold truncate z-10 pointer-events-none drop-shadow-md">
                            {t.name}
                          </span>
                        </div>
                      )}
                   </td>
                 ))}
               </tr>
             );
          })}
        </tbody>
      </table>
      
      {/* Today line overlay - computed position */}
      <div 
        className="absolute top-0 bottom-0 w-0.5 bg-yellow-400 z-10 shadow-[0_0_10px_rgba(250,204,21,0.5)] pointer-events-none" 
        style={{ left: 394 + dayIdx(todayStr) * zoom }} 
      />
    </div>
  );

  function dayIdx(dateStr: string) {
    const d = parseDate(dateStr);
    return Math.round((d.getTime() - gStartMs) / 86400000);
  }
}

function TaskModal({ task, onClose, onSave, onDelete, companies, allTasks, holidays, theme }: any) {
  const [formData, setFormData] = useState<Task>({ ...task });

  const duration = useMemo(() => {
    return workDays(formData.start, formData.end, holidays.map((h: any) => h.date));
  }, [formData.start, formData.end, holidays]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm bg-black/45">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col ${theme === 'dark' ? 'bg-[#1a2738] text-white border border-[#2d3a4d]' : 'bg-white text-[#1a2b3c]'}`}
      >
        <div className="p-4 border-b border-current border-opacity-10 flex items-center justify-between">
          <h2 className="font-bold flex items-center gap-2">
            <Edit size={18} className="text-[#0077b6]" />
            Édition de la tâche
          </h2>
          <button onClick={onClose} className="opacity-60 hover:opacity-100 p-1 rounded-full hover:bg-black/5"><ChevronLeft size={24}/></button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Libellé</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-[#0077b6] ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              />
            </div>
            
            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Niveau</label>
              <select 
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) as any })}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              >
                <option value={0}>Phase</option>
                <option value={1}>Tâche</option>
                <option value={2}>Sous-tâche</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Priorité</label>
              <select 
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              >
                <option value="low">Basse</option>
                <option value="normal">Normale</option>
                <option value="high">Haute</option>
                <option value="critical">Critique</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Date Début</label>
              <input 
                type="date" 
                value={formData.start}
                onChange={(e) => setFormData({ ...formData, start: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Date Fin</label>
              <input 
                type="date" 
                value={formData.end}
                onChange={(e) => setFormData({ ...formData, end: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Durée ({duration} j.o.)</label>
              <div className="flex items-center gap-2">
                <input 
                   type="number" 
                   value={duration} 
                   onChange={(e) => {
                     const d = parseInt(e.target.value);
                     if (d > 0) setFormData({ ...formData, end: FMT(addWorkDays(formData.start, d, holidays.map((h: any) => h.date))) });
                   }}
                   className={`w-20 px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
                />
                <span className="text-xs opacity-50">j.o.</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Avancement</label>
              <div className="flex items-center gap-3">
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={formData.progress} 
                  onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                  className="grow accent-[#0077b6]"
                />
                <span className="w-8 text-xs font-bold">{formData.progress}%</span>
              </div>
            </div>

            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Entreprise Responsable</label>
              <select 
                value={formData.companyId || ''}
                onChange={(e) => setFormData({ ...formData, companyId: e.target.value || null })}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}
              >
                <option value="">(Aucune)</option>
                {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
              </select>
            </div>

            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Couleur</label>
              <div className="flex flex-wrap gap-2">
                {TASK_SWATCHES.map(s => (
                  <button 
                    key={s} 
                    onClick={() => setFormData({ ...formData, color: s })}
                    className={`w-6 h-6 rounded-full border-2 ${formData.color === s ? 'border-blue-500 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: s || '#e2e8f0' }}
                    title={s === '' ? 'Automatique' : s}
                  />
                ))}
              </div>
            </div>
            
            <div className="col-span-2">
               <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.milestone} onChange={e => setFormData({...formData, milestone: e.target.checked})} className="w-4 h-4 accent-[#0077b6]" />
                  <span className="text-sm font-bold">Marquer comme jalon ◆</span>
               </label>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-current border-opacity-10 bg-black/5 flex items-center justify-between">
          <button onClick={() => onDelete(task.id)} className="px-4 py-2 text-red-500 hover:bg-red-500/10 rounded-lg flex items-center gap-2 transition-all font-bold text-sm">
            <Trash2 size={16} /> Supprimer
          </button>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-5 py-2 rounded-lg opacity-60 hover:opacity-100 font-bold text-sm">Annuler</button>
            <button onClick={() => onSave(formData)} className="px-8 py-2 bg-[#0077b6] text-white rounded-lg flex items-center gap-2 transition-all hover:bg-[#023e8a] shadow-lg shadow-blue-500/20 font-bold text-sm">
              <Save size={18} /> Enregistrer
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function CompanyModal({ company, onClose, onSave, theme }: any) {
  const [formData, setFormData] = useState<Company>({ ...company });
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm bg-black/45">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className={`w-full max-w-md rounded-2xl shadow-2xl flex flex-col ${theme === 'dark' ? 'bg-[#1a2738] text-white border border-[#2d3a4d]' : 'bg-white text-[#1a2b3c]'}`}
      >
        <div className="p-4 border-b border-current border-opacity-10 flex items-center justify-between">
          <h2 className="font-bold flex items-center gap-2">🏢 Entreprise</h2>
          <button onClick={onClose} className="opacity-60 hover:opacity-100"><ChevronLeft size={24}/></button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Nom</label>
            <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Rôle / Lot</label>
            <input type="text" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Couleur</label>
               <input type="color" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="w-full h-10 p-1 rounded-lg border cursor-pointer" />
             </div>
          </div>
        </div>
        <div className="p-4 bg-black/5 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-bold text-sm opacity-60">Annuler</button>
          <button onClick={() => onSave(formData)} className="px-6 py-2 bg-[#0077b6] text-white rounded-lg font-bold text-sm">Enregistrer</button>
        </div>
      </motion.div>
    </div>
  );
}

function ResourceModal({ resource, onClose, onSave, companies, theme }: any) {
  const [formData, setFormData] = useState<Resource>({ ...resource });
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm bg-black/45">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className={`w-full max-w-md rounded-2xl shadow-2xl flex flex-col ${theme === 'dark' ? 'bg-[#1a2738] text-white border border-[#2d3a4d]' : 'bg-white text-[#1a2b3c]'}`}
      >
        <div className="p-4 border-b border-current border-opacity-10 flex items-center justify-between">
          <h2 className="font-bold flex items-center gap-2">👷 Ressource</h2>
          <button onClick={onClose} className="opacity-60 hover:opacity-100"><ChevronLeft size={24}/></button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Nom Complet</label>
            <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Rôle</label>
            <input type="text" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Entreprise</label>
            <select value={formData.companyId} onChange={e => setFormData({...formData, companyId: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`}>
              {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="p-4 bg-black/5 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-bold text-sm opacity-60">Annuler</button>
          <button onClick={() => onSave(formData)} className="px-6 py-2 bg-[#0077b6] text-white rounded-lg font-bold text-sm">Enregistrer</button>
        </div>
      </motion.div>
    </div>
  );
}

function ProjectModal({ project, onClose, onSave, theme }: any) {
  const [formData, setFormData] = useState<ProjectInfo>({ ...project });
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm bg-black/45">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className={`w-full max-w-lg rounded-2xl shadow-2xl flex flex-col ${theme === 'dark' ? 'bg-[#1a2738] text-white border border-[#2d3a4d]' : 'bg-white text-[#1a2b3c]'}`}
      >
        <div className="p-4 border-b border-current border-opacity-10 flex items-center justify-between">
          <h2 className="font-bold flex items-center gap-2">📂 Informations Projet</h2>
          <button onClick={onClose} className="opacity-60 hover:opacity-100"><ChevronLeft size={24}/></button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Titre du Projet</label>
            <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Affaire N°</label>
            <input type="text" value={formData.aff} onChange={e => setFormData({...formData, aff: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Version</label>
            <input type="text" value={formData.ver} onChange={e => setFormData({...formData, ver: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
          <div className="col-span-2">
            <label className="text-[10px] font-bold uppercase opacity-60 mb-1 block">Client</label>
            <input type="text" value={formData.client} onChange={e => setFormData({...formData, client: e.target.value})} className={`w-full px-3 py-2 rounded-lg border outline-none ${theme === 'dark' ? 'bg-[#0f1923] border-[#2d3a4d]' : 'bg-[#f8fafc] border-[#d1dce8]'}`} />
          </div>
        </div>
        <div className="p-4 bg-black/5 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-bold text-sm opacity-60">Annuler</button>
          <button onClick={() => onSave(formData)} className="px-6 py-2 bg-[#0077b6] text-white rounded-lg font-bold text-sm">Enregistrer</button>
        </div>
      </motion.div>
    </div>
  );
}
