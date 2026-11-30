import React, { useEffect } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { HandDrawnUnderline } from '../components/ui/HandDrawn';
import { usePreviewNavigate, useSiteData } from '../context/siteData';
import { normalizeUrl } from '../lib/url';
import type { JournalismItem } from '../types/content';

export const Journalism: React.FC = () => {
  const { journalism: journalismData } = useSiteData();
  const previewNavigate = usePreviewNavigate();

  useEffect(() => {
    if (!previewNavigate) {
      document.title = 'journalism — teodosia dobriyanova';
    }
  }, [previewNavigate]);

  const renderList = (items: JournalismItem[]) => (
    <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
      {items
        .filter((item) => item.title.trim())
        .map((item, idx) => {
          const href = normalizeUrl(item.url);
          return (
            <li key={`${item.title}-${idx}`} className="text-item leading-snug">
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink hover:text-earth hover:underline decoration-earth/45"
                >
                  {item.title}
                </a>
              ) : (
                <span className="text-ink">{item.title}</span>
              )}
              {item.outlet && (
                <span className="italic text-ink-muted">, {item.outlet}</span>
              )}
            </li>
          );
        })}
    </ul>
  );

  return (
    <PageWrapper>
      <h1 className="sr-only">journalism</h1>

      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={0}>video journalism</HandDrawnUnderline>
        </h2>
        {renderList(journalismData.videoReports)}
      </section>

      <section className="space-y-3.5 pt-2">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={3}>film criticism</HandDrawnUnderline>
        </h2>
        {renderList(journalismData.writtenArticles)}
      </section>
    </PageWrapper>
  );
};
