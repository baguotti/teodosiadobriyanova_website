export interface WorkLink {
  title: string;
  subtitle?: string;
  link: string;
}

export interface AboutData {
  portrait?: string;
  bio: string;
  email?: string;
  instagramUrl?: string;
  workLinks: WorkLink[];
}

export interface FilmItem {
  title: string;
  translation?: string;
  format?: string;
  status?: string;
  still?: string;
}

export interface CreditItem {
  role: string;
  name: string;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface InstallationItem {
  title: string;
  translation?: string;
  year?: string;
  url?: string;
  description?: string;
  links?: LinkItem[];
  credits?: CreditItem[];
}

export interface DirectingData {
  films: FilmItem[];
  installations: InstallationItem[];
}

export interface SeasonItem {
  title: string;
  venue?: string;
  date?: string;
  description?: string;
  link?: string;
}

export interface FestivalRoleItem {
  name: string;
  role?: string;
  date?: string;
  link?: string;
}

export interface FilmProgrammingData {
  seasons: SeasonItem[];
  festivalRoles: FestivalRoleItem[];
}

export interface JournalismItem {
  title: string;
  outlet?: string;
  url?: string;
}

export interface JournalismData {
  videoReports: JournalismItem[];
  writtenArticles: JournalismItem[];
}

export interface ProducingProject {
  title: string;
  category?: string;
  link?: string;
  description?: string;
  credits?: CreditItem[];
  note?: string;
  externalLinkText?: string;
  externalLinkUrl?: string;
}

export interface ProducingData {
  projects: ProducingProject[];
}

export type ListDensity = 'compact' | 'normal' | 'relaxed';
export type FontScale = 'small' | 'normal' | 'large';

export interface ThemeData {
  canvas: string;
  canvasSubtle: string;
  border: string;
  ink: string;
  inkMuted: string;
  accent: string;
  grainOpacity: number;
  imageRadius: number;
  listDensity: ListDensity;
  fontScale: FontScale;
  maxWidth: number;
}

export interface SiteContent {
  about: AboutData;
  directing: DirectingData;
  filmProgramming: FilmProgrammingData;
  journalism: JournalismData;
  producing: ProducingData;
  theme: ThemeData;
}
