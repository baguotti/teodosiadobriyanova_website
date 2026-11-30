import { createContext, useContext } from 'react';
import aboutJson from '../data/about.json';
import directingJson from '../data/directing.json';
import filmProgrammingJson from '../data/film-programming.json';
import journalismJson from '../data/journalism.json';
import producingJson from '../data/producing.json';
import themeJson from '../data/theme.json';
import type { SiteContent } from '../types/content';

export const defaultSiteContent: SiteContent = {
  about: aboutJson,
  directing: directingJson,
  filmProgramming: filmProgrammingJson,
  journalism: journalismJson,
  producing: producingJson,
  theme: themeJson as SiteContent['theme'],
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
