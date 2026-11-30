import React, { useEffect } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { HandDrawnUnderline } from '../components/ui/HandDrawn';
import { usePreviewNavigate, useSiteData } from '../context/siteData';
import { normalizeUrl } from '../lib/url';

export const FilmProgramming: React.FC = () => {
  const { filmProgramming: filmProgrammingData } = useSiteData();
  const previewNavigate = usePreviewNavigate();

  useEffect(() => {
    if (!previewNavigate) {
      document.title = 'film programming — teodosia dobriyanova';
    }
  }, [previewNavigate]);

  const seasons = filmProgrammingData.seasons.filter((s) => s.title.trim());
  const roles = filmProgrammingData.festivalRoles.filter((f) => f.name.trim());

  return (
    <PageWrapper>
      <h1 className="sr-only">film programming</h1>

      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={2}>curated seasons</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {seasons.map((item, idx) => {
            const href = normalizeUrl(item.link);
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
                {(item.venue || item.date) && (
                  <span className="italic text-ink-muted tabular-nums">
                    {item.venue ? `, ${item.venue}` : ''}
                    {item.date ? ` (${item.date})` : ''}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3.5 pt-2">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={0}>festival roles</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {roles.map((festival, idx) => {
            const href = normalizeUrl(festival.link);
            return (
              <li key={`${festival.name}-${idx}`} className="text-item leading-snug">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink hover:text-earth hover:underline decoration-earth/45"
                  >
                    {festival.name}
                  </a>
                ) : (
                  <span className="text-ink">{festival.name}</span>
                )}
                {(festival.role || festival.date) && (
                  <span className="italic text-ink-muted tabular-nums">
                    {festival.role ? `, ${festival.role}` : ''}
                    {festival.date ? ` (${festival.date})` : ''}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </PageWrapper>
  );
};
