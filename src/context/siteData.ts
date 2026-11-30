import { createContext, useContext } from 'react';
import aboutJson from '../data/about.json';
import directingJson from '../data/directing.json';
import filmProgrammingJson from '../data/film-programming.json';
import journalismJson from '../data/journalism.json';
import producingJson from '../data/producing.json';
import themeJson from '../data/theme.json';
import type {
  AboutData,
  DirectingData,
  FilmProgrammingData,
  JournalismData,
  ProducingData,
  SiteContent,
  ThemeData,
} from '../types/content';

// Cast through explicit interfaces so empty arrays or omitted optional keys in CMS-edited JSON
// can never break `tsc -b` during Vercel builds.
export const defaultSiteContent: SiteContent = {
  about: aboutJson as AboutData,
  directing: directingJson as DirectingData,
  filmProgramming: filmProgrammingJson as FilmProgrammingData,
  journalism: journalismJson as JournalismData,
  producing: producingJson as ProducingData,
  theme: themeJson as ThemeData,
};

export interface SiteContextValue {
  content: SiteContent;
  onNavigate?: (path: string) => void;
}

export const SiteDataContext = createContext<SiteContextValue>({
  content: defaultSiteContent,
});

export function useSiteData(): SiteContent {
  return useContext(SiteDataContext).content;
}

export function usePreviewNavigate(): ((path: string) => void) | undefined {
  return useContext(SiteDataContext).onNavigate;
}
