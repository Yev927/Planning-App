export type Priority = 'low' | 'normal' | 'high' | 'critical';
export type TaskLevel = 0 | 1 | 2; // 0=Phase, 1=Tâche, 2=Sous-tâche
export type TaskStatus = 'todo' | 'inprogress' | 'done' | 'blocked';

export interface Task {
  id: string;
  name: string;
  level: TaskLevel;
  parentId: string | null;
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
  progress: number;
  status: TaskStatus;
  companyId: string | null;
  resourceId: string | null;
  color: string; // hex or '' (auto)
  priority: Priority;
  notes: string;
  predecessorId: string | null;
  milestone: boolean;
  order: number;
}

export interface Company {
  id: string;
  name: string;
  role: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  color: string;
}

export interface Resource {
  id: string;
  name: string;
  role: string;
  companyId: string;
  phone: string;
  email: string;
}

export interface Holiday {
  date: string;
  label: string;
}

export interface Baseline {
  id: string;
  name: string;
  date: string;
  tasks: Task[];
}

export interface TemplateTask {
  name: string;
  level: TaskLevel;
  offsetStart: number; // days from day 0
  duration: number;    // working days
  priority: Priority;
  color: string;
  role: string;
}

export interface Template {
  id: string;
  name: string;
  category: 'froid' | 'gc' | 'elec' | 'mes' | 'autre';
  description: string;
  tasks: TemplateTask[];
}

export interface ProjectInfo {
  title: string;
  aff: string;
  client: string;
  site: string;
  moe: string;
  ca: string;
  ver: string;
}

export interface AppState {
  project: ProjectInfo;
  tasks: Task[];
  companies: Company[];
  resources: Resource[];
  holidays: Holiday[];
  baselines: Baseline[];
  templates: Template[];
}
