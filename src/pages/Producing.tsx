import React, { useEffect, useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { HandDrawnUnderline } from '../components/ui/HandDrawn';
import { usePreviewNavigate, useSiteData } from '../context/siteData';
import { normalizeUrl } from '../lib/url';

export const Producing: React.FC = () => {
  const { producing: producingData } = useSiteData();
  const previewNavigate = usePreviewNavigate();
  const [openCredits, setOpenCredits] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!previewNavigate) {
      document.title = 'producing — teodosia dobriyanova';
    }
  }, [previewNavigate]);

  const toggleCredits = (idx: number) => {
    setOpenCredits((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const projects = producingData.projects.filter((p) => p.title.trim());

  return (
    <PageWrapper>
      <h1 className="sr-only">producing</h1>

      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={1}>selected projects</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {projects.map((project, idx) => {
            const showCredits = !!openCredits[idx];
            const credits = (project.credits ?? []).filter((c) => c.role.trim() || c.name.trim());
            const hasCredits = credits.length > 0;
            const href = normalizeUrl(project.link);
            const noteHref = normalizeUrl(project.externalLinkUrl);

            return (
              <li key={`${project.title}-${idx}`} className="text-item leading-snug">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink hover:text-earth hover:underline decoration-earth/45"
                  >
                    {project.title}
                  </a>
                ) : (
                  <span className="text-ink">{project.title}</span>
                )}
                {project.category && (
                  <span className="italic text-ink-muted">, {project.category}</span>
                )}
                {hasCredits && (
                  <>
                    <span aria-hidden="true" className="text-border mx-2">&middot;</span>
                    <button
                      type="button"
                      onClick={() => toggleCredits(idx)}
                      aria-expanded={showCredits}
                      className="text-meta text-earth hover:text-ink hover:underline decoration-earth/45 lowercase cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth"
                    >
                      credits
                    </button>
                  </>
                )}

                {project.description && (
                  <p className="mt-0.5 text-meta text-ink-muted leading-snug max-w-2xl">
                    {project.description}
                  </p>
                )}

                {showCredits && hasCredits && (
                  <div className="mt-1.5 mb-2 space-y-1.5 text-meta text-ink-muted leading-relaxed max-w-2xl">
                    <p>
                      {credits.map((c, cIdx) => (
                        <React.Fragment key={`${c.role}-${cIdx}`}>
                          {c.role && <span className="italic">{c.role}:</span>}{' '}
                          <span className="text-ink">{c.name}</span>
                          {cIdx < credits.length - 1 ? ' · ' : ''}
                        </React.Fragment>
                      ))}
                    </p>
                    {project.note && (
                      <p className="text-xs text-ink-muted">
                        {project.note}{' '}
                        {noteHref && (
                          <a
                            href={noteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-ink hover:text-earth hover:underline decoration-earth/45"
                          >
                            {project.externalLinkText || noteHref}
                          </a>
                        )}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </PageWrapper>
  );
};
