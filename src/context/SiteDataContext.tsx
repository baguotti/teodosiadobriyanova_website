import React, { useEffect, useMemo } from 'react';
import type { SiteContent } from '../types/content';
import { applyTheme } from '../lib/applyTheme';
import { defaultSiteContent, SiteDataContext } from './siteData';

export const SiteDataProvider: React.FC<{
  value?: SiteContent;
  onNavigate?: (path: string) => void;
  children: React.ReactNode;
}> = ({ value = defaultSiteContent, onNavigate, children }) => {
  useEffect(() => {
    applyTheme(value.theme);
  }, [value.theme]);

  const contextValue = useMemo(
    () => ({ content: value, onNavigate }),
    [value, onNavigate],
  );

  return (
    <SiteDataContext.Provider value={contextValue}>
      {children}
    </SiteDataContext.Provider>
  );
};
