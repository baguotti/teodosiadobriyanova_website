import React, { useEffect } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Link } from 'react-router-dom';
import { HandDrawnUnderline } from '../components/ui/HandDrawn';
import { usePreviewNavigate, useSiteData } from '../context/siteData';
import { normalizeUrl } from '../lib/url';

export const Home: React.FC = () => {
  const { about: aboutData } = useSiteData();
  const previewNavigate = usePreviewNavigate();

  useEffect(() => {
    if (!previewNavigate) {
      document.title = 'teodosia dobriyanova — filmmaker, curator & video journalist';
    }
  }, [previewNavigate]);

  const instagramHref = normalizeUrl(aboutData.instagramUrl);
  const workItems = aboutData.workLinks.filter((item) => item.title.trim());

  return (
    <PageWrapper>
      {/* Portrait & Bio */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-7">
        {aboutData.portrait && (
          <div className="relative shrink-0">
            <div className="w-40 h-52 sm:w-44 sm:h-56 overflow-hidden site-image bg-canvas-subtle/40">
              <img
                src={aboutData.portrait}
                alt="Teodosia Dobriyanova"
                width={639}
                height={800}
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-[50%_18%]"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5 max-w-sm">
          <h1 className="text-item text-ink font-normal lowercase leading-relaxed">
            {aboutData.bio}
          </h1>

          <p className="text-meta text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1">
            {aboutData.email && (
              <a
                href={`mailto:${aboutData.email.trim()}`}
                className="hover:text-ink hover:underline decoration-earth/45"
              >
                {aboutData.email}
              </a>
            )}
            {aboutData.email && instagramHref && (
              <span aria-hidden="true" className="text-border">&middot;</span>
            )}
            {instagramHref && (
              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-ink hover:underline decoration-earth/45 lowercase"
              >
                instagram
              </a>
            )}
          </p>
        </div>
      </section>

      {/* Work Index */}
      {workItems.length > 0 && (
        <section aria-label="Work" className="space-y-2.5 -mt-4">
          <h2 className="text-meta font-normal text-ink lowercase">
            <HandDrawnUnderline size="sm" variant={1}>work</HandDrawnUnderline>
          </h2>

          <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
            {workItems.map((item, idx) => (
              <li key={`${item.link}-${idx}`} className="text-item leading-snug">
                <Link
                  to={item.link || '/'}
                  onClick={(e) => {
                    if (previewNavigate && item.link) {
                      e.preventDefault();
                      previewNavigate(item.link);
                    }
                  }}
                  className="group text-ink hover:text-earth lowercase"
                >
                  <HandDrawnUnderline hoverOnly size="sm" variant={idx + 2}>
                    {item.title}
                  </HandDrawnUnderline>
                </Link>
                {item.subtitle && (
                  <span className="italic text-ink-muted">, {item.subtitle}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageWrapper>
  );
};
