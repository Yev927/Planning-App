import { Template, Company, Priority, TaskLevel } from './types';

export const COLORS = {
  accent: '#0077b6',
  accent2: '#023e8a',
  green: '#2a9d8f',
  red: '#d62828',
  yellow: '#e9a800',
  text: '#1a2b3c',
  text2: '#4a6785',
  text3: '#8aaccb',
};

export const TASK_SWATCHES = [
  '', // Auto
  '#0077b6', '#d62828', '#2a9d8f', '#e76f51', 
  '#7b2d8b', '#e9a800', '#2d6a4f', '#374785', '#555555'
];

export const DEFAULT_COMPANIES: Company[] = [
  {
    id: 'c1',
    name: 'CLAUGER',
    role: 'Froid Industriel',
    contact: 'Jean Dupont',
    phone: '04 00 00 00 00',
    email: 'j.dupont@clauger.fr',
    address: '69000 Lyon',
    color: '#0077b6'
  }
];

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 't1',
    name: 'Chambre Froide',
    category: 'froid',
    description: 'Structure standard pour une installation de chambre froide positive.',
    tasks: [
      { name: 'PHASE INSTALLATION', level: 0, offsetStart: 0, duration: 15, priority: 'normal', color: '', role: 'Froid' },
      { name: 'Tracé au sol', level: 1, offsetStart: 0, duration: 2, priority: 'normal', color: '', role: 'Froid' },
      { name: 'Pose des panneaux', level: 1, offsetStart: 2, duration: 5, priority: 'high', color: '', role: 'Froid' },
      { name: 'Installation groupe froid', level: 1, offsetStart: 7, duration: 3, priority: 'critical', color: '', role: 'Froid' },
      { name: 'Mise en service', level: 1, offsetStart: 12, duration: 3, priority: 'normal', color: '', role: 'MES' },
    ]
  },
  {
    id: 't2',
    name: 'Installation Électrique',
    category: 'elec',
    description: 'Armoires et câblage force/commande.',
    tasks: [
      { name: 'GÉNIE ÉLECTRIQUE', level: 0, offsetStart: 0, duration: 10, priority: 'normal', color: '', role: 'Elec' },
      { name: 'Pose chemins de câbles', level: 1, offsetStart: 0, duration: 4, priority: 'normal', color: '', role: 'Elec' },
      { name: 'Tirage de câbles', level: 1, offsetStart: 4, duration: 4, priority: 'normal', color: '', role: 'Elec' },
      { name: 'Raccordements armoires', level: 1, offsetStart: 8, duration: 2, priority: 'high', color: '', role: 'Elec' },
    ]
  }
];
