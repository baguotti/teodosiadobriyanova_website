import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { SiteDataProvider } from '../context/SiteDataContext';
import { defaultSiteContent } from '../context/siteData';
import { normalizeUrl } from '../lib/url';
import { Home } from '../pages/Home';
import { Directing } from '../pages/Directing';
import { FilmProgramming } from '../pages/FilmProgramming';
import { Journalism } from '../pages/Journalism';
import { Producing } from '../pages/Producing';
import type { SiteContent } from '../types/content';
import type { CompressedImage } from './imageCompress';
import { StyleDrawer } from './StyleDrawer';
import {
  EditableAbout,
  EditableDirecting,
  EditableFilmProgramming,
  EditableJournalism,
  EditableProducing,
} from './EditablePages';

type EditorPath = '/' | '/directing' | '/film-programming' | '/journalism' | '/producing';

interface AuthState {
  checked: boolean;
  authenticated: boolean;
  configured: boolean;
  localMode?: boolean;
}

const MAX_HISTORY = 30;
const COALESCE_MS = 1000;

interface DraftStore {
  draft: SiteContent;
  history: SiteContent[];
  lastEditAt: number;
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function sanitizeContentForPublish(raw: SiteContent): SiteContent {
  return {
    about: {
      portrait: (raw.about.portrait || '').trim(),
      bio: raw.about.bio.trim(),
      email: (raw.about.email || '').trim(),
      instagramUrl: normalizeUrl(raw.about.instagramUrl),
      workLinks: raw.about.workLinks
        .filter((w) => w.title.trim())
        .map((w) => ({
          title: w.title.trim(),
          subtitle: (w.subtitle || '').trim(),
          link: w.link.trim() || '/',
        })),
    },
    directing: {
      films: raw.directing.films
        .filter((f) => f.title.trim())
        .map((f) => ({
          title: f.title.trim(),
          translation: f.translation?.trim() || '',
          format: f.format?.trim() || '',
          status: f.status?.trim() || '',
          still: f.still?.trim() || '',
        })),
      installations: raw.directing.installations
        .filter((inst) => inst.title.trim())
        .map((inst) => ({
          title: inst.title.trim(),
          translation: inst.translation?.trim() || '',
          year: inst.year?.trim() || '',
          url: normalizeUrl(inst.url),
          description: inst.description?.trim() || '',
          links: (inst.links ?? [])
            .filter((l) => l.label.trim() && l.url.trim())
            .map((l) => ({ label: l.label.trim(), url: normalizeUrl(l.url) })),
          credits: (inst.credits ?? [])
            .filter((c) => c.role.trim() || c.name.trim())
            .map((c) => ({ role: c.role.trim(), name: c.name.trim() })),
        })),
    },
    filmProgramming: {
      seasons: raw.filmProgramming.seasons
        .filter((s) => s.title.trim())
        .map((s) => ({
          title: s.title.trim(),
          venue: s.venue?.trim() || '',
          date: s.date?.trim() || '',
          link: normalizeUrl(s.link),
        })),
      festivalRoles: raw.filmProgramming.festivalRoles
        .filter((r) => r.name.trim())
        .map((r) => ({
          name: r.name.trim(),
          role: r.role?.trim() || '',
          date: r.date?.trim() || '',
          link: normalizeUrl(r.link),
        })),
    },
    journalism: {
      videoReports: raw.journalism.videoReports
        .filter((v) => v.title.trim())
        .map((v) => ({
          title: v.title.trim(),
          outlet: v.outlet?.trim() || '',
          url: normalizeUrl(v.url),
        })),
      writtenArticles: raw.journalism.writtenArticles
        .filter((a) => a.title.trim())
        .map((a) => ({
          title: a.title.trim(),
          outlet: a.outlet?.trim() || '',
          url: normalizeUrl(a.url),
        })),
    },
    producing: {
      projects: raw.producing.projects
        .filter((p) => p.title.trim())
        .map((p) => ({
          ...p,
          title: p.title.trim(),
          category: p.category?.trim() || '',
          link: normalizeUrl(p.link),
          credits: (p.credits ?? [])
            .filter((c) => c.role.trim() || c.name.trim())
            .map((c) => ({ role: c.role.trim(), name: c.name.trim() })),
          externalLinkUrl: p.externalLinkUrl ? normalizeUrl(p.externalLinkUrl) : undefined,
        })),
    },
    theme: raw.theme,
  };
}

function getReferencedImagePaths(content: SiteContent): Set<string> {
  const paths = new Set<string>();
  if (content.about.portrait) paths.add(content.about.portrait);
  for (const film of content.directing.films) {
    if (film.still) paths.add(film.still);
  }
  return paths;
}

export const VisualEditor: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    checked: false,
    authenticated: false,
    configured: true,
  });
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [savedContent, setSavedContent] = useState<SiteContent>(defaultSiteContent);
  const [store, setStore] = useState<DraftStore>({
    draft: defaultSiteContent,
    history: [],
    lastEditAt: 0,
  });
  const { draft, history } = store;
  // Pending images waiting to be committed on next Publish
  const [pendingImages, setPendingImages] = useState<Record<string, CompressedImage>>({});
  // Session-retained preview data URLs so newly published images don't 404 during Vercel's 20s rebuild
  const [sessionPreviews, setSessionPreviews] = useState<Record<string, string>>({});
  const [loadingContent, setLoadingContent] = useState(false);

  const [activePath, setActivePath] = useState<EditorPath>('/');
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [styleOpen, setStyleOpen] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    document.title = 'edit — teodosia dobriyanova';
  }, []);

  const updateDraft = useCallback((updater: (prev: SiteContent) => SiteContent) => {
    const now = Date.now();
    setStore((prev) => {
      const nextDraft = updater(prev.draft);
      if (nextDraft === prev.draft) return prev;
      const shouldPush = prev.history.length === 0 || now - prev.lastEditAt > COALESCE_MS;
      return {
        draft: nextDraft,
        history: shouldPush
          ? [...prev.history.slice(-(MAX_HISTORY - 1)), prev.draft]
          : prev.history,
        lastEditAt: now,
      };
    });
    setStatusMessage(null);
  }, []);

  const handleUndo = useCallback(() => {
    setStore((prev) => {
      if (prev.history.length === 0) return prev;
      const previous = prev.history[prev.history.length - 1];
      return {
        draft: previous,
        history: prev.history.slice(0, -1),
        lastEditAt: 0,
      };
    });
    setStatusMessage(null);
  }, []);

  // Check session on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth', { cache: 'no-store' });
        if (!res.ok) throw new Error('Auth check failed');
        const data = (await res.json()) as {
          authenticated: boolean;
          configured: boolean;
          localMode?: boolean;
        };
        if (!cancelled) {
          setAuth({
            checked: true,
            authenticated: data.authenticated,
            configured: data.configured,
            localMode: data.localMode,
          });
        }
      } catch {
        if (!cancelled) {
          setAuth({ checked: true, authenticated: false, configured: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load latest committed content when authenticated
  useEffect(() => {
    if (!auth.authenticated) return;
    let cancelled = false;
    setLoadingContent(true);
    (async () => {
      try {
        const res = await fetch('/api/content', { cache: 'no-store' });
        if (res.status === 401) {
          if (!cancelled) {
            setAuth((prev) => ({ ...prev, authenticated: false }));
          }
          return;
        }
        if (!res.ok) {
          if (!cancelled) {
            setStatusMessage({
              type: 'error',
              text: 'Could not sync latest version from GitHub — showing current build.',
            });
          }
          return;
        }
        const fresh = await parseJsonSafe<Partial<SiteContent>>(res);
        if (!cancelled && fresh) {
          const merged: SiteContent = {
            about: fresh.about ?? defaultSiteContent.about,
            directing: fresh.directing ?? defaultSiteContent.directing,
            filmProgramming: fresh.filmProgramming ?? defaultSiteContent.filmProgramming,
            journalism: fresh.journalism ?? defaultSiteContent.journalism,
            producing: fresh.producing ?? defaultSiteContent.producing,
            theme: { ...defaultSiteContent.theme, ...(fresh.theme ?? {}) },
          };
          setSavedContent(merged);
          setStore({ draft: merged, history: [], lastEditAt: 0 });
        }
      } catch {
        if (!cancelled) {
          setStatusMessage({
            type: 'error',
            text: 'Could not sync latest version — showing current build.',
          });
        }
      } finally {
        if (!cancelled) setLoadingContent(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [auth.authenticated]);

  const isDirty = useMemo(() => {
    const referenced = getReferencedImagePaths(draft);
    const hasReferencedPendingImages = Object.keys(pendingImages).some((p) => referenced.has(p));
    if (hasReferencedPendingImages) return true;
    return JSON.stringify(draft) !== JSON.stringify(savedContent);
  }, [draft, savedContent, pendingImages]);

  // Warn before closing tab with unsaved edits
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Build preview content where uploaded images display via retained data URLs
  const previewContent = useMemo<SiteContent>(() => {
    if (Object.keys(sessionPreviews).length === 0) return draft;
    return {
      ...draft,
      about: {
        ...draft.about,
        portrait: draft.about.portrait
          ? sessionPreviews[draft.about.portrait] || draft.about.portrait
          : draft.about.portrait,
      },
      directing: {
        ...draft.directing,
        films: draft.directing.films.map((f) => ({
          ...f,
          still: f.still ? sessionPreviews[f.still] || f.still : f.still,
        })),
      },
    };
  }, [draft, sessionPreviews]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await parseJsonSafe<{ ok?: boolean; error?: string; localMode?: boolean }>(res);
      if (!res.ok) {
        setAuthError(data?.error || 'Incorrect password.');
        return;
      }
      setPassword('');
      setAuth({
        checked: true,
        authenticated: true,
        configured: true,
        localMode: data?.localMode,
      });
    } catch {
      setAuthError('Could not reach the server. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (isDirty && !window.confirm('You have unpublished changes. Log out anyway?')) {
      return;
    }
    await fetch('/api/auth', { method: 'DELETE' });
    setAuth((prev) => ({ ...prev, authenticated: false }));
    setStyleOpen(false);
  };

  const handleUploadImage = (img: CompressedImage) => {
    setPendingImages((prev) => ({ ...prev, [img.publicPath]: img }));
    setSessionPreviews((prev) => ({ ...prev, [img.publicPath]: img.previewUrl }));
    setStatusMessage(null);
  };

  const handleDiscard = () => {
    setStore({ draft: savedContent, history: [], lastEditAt: 0 });
    setPendingImages({});
    setStatusMessage(null);
  };

  const handlePublish = async () => {
    setPublishing(true);
    setStatusMessage(null);

    try {
      const cleaned = sanitizeContentForPublish(draft);
      const changedContent: Partial<SiteContent> = {};
      (Object.keys(cleaned) as (keyof SiteContent)[]).forEach((key) => {
        if (JSON.stringify(cleaned[key]) !== JSON.stringify(savedContent[key])) {
          (changedContent as Record<string, unknown>)[key] = cleaned[key];
        }
      });

      // Only upload images actually referenced in the cleaned content (no orphaned uploads)
      const referencedPaths = getReferencedImagePaths(cleaned);
      const images = Object.values(pendingImages)
        .filter((img) => referencedPaths.has(img.publicPath))
        .map(({ filename, base64 }) => ({ filename, base64 }));

      if (Object.keys(changedContent).length === 0 && images.length === 0) {
        setStore({ draft: cleaned, history: [], lastEditAt: 0 });
        setPendingImages({});
        setStatusMessage({ type: 'ok', text: 'Already up to date.' });
        return;
      }

      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: changedContent,
          images,
          message: 'Update site via visual editor',
        }),
      });

      const data = await parseJsonSafe<{ ok?: boolean; error?: string; localMode?: boolean }>(res);
      if (res.status === 401) {
        setAuth((prev) => ({ ...prev, authenticated: false }));
        setAuthError('Your session expired. Please sign in again.');
        return;
      }
      if (res.status === 413) {
        throw new Error('Too many or too large photos in one save — try publishing one photo at a time.');
      }
      if (!res.ok) {
        throw new Error(data?.error || `Publish failed (${res.status}). Please try again.`);
      }

      setStore({ draft: cleaned, history: [], lastEditAt: 0 });
      setSavedContent(cleaned);
      setPendingImages({});
      setStatusMessage({
        type: 'ok',
        text: data?.localMode
          ? 'Saved locally to src/data/.'
          : 'Published! Your live site will update in ~20 seconds.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Publish failed.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleSelectPath = useCallback((path: string) => {
    if (
      path === '/' ||
      path === '/directing' ||
      path === '/film-programming' ||
      path === '/journalism' ||
      path === '/producing'
    ) {
      setActivePath(path);
    }
  }, []);

  // ── Loading auth state ──
  if (!auth.checked) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center text-sm text-ink-muted">
        checking access…
      </div>
    );
  }

  // ── Login gate ──
  if (!auth.authenticated) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
        <div className="w-full max-w-xs space-y-5">
          <div className="space-y-1">
            <h1 className="text-lg text-ink lowercase">teodosia dobriyanova</h1>
            <p className="text-sm text-ink-muted lowercase">enter password to edit site</p>
          </div>

          {!auth.configured ? (
            <div className="p-3.5 rounded border border-[#E5E4E1] bg-white text-xs text-ink-muted space-y-1.5 leading-relaxed">
              <p className="text-ink font-medium">Setup needed in Vercel</p>
              <p>
                Add <code className="font-mono text-ink">EDIT_PASSWORD</code> and{' '}
                <code className="font-mono text-ink">GITHUB_TOKEN</code> in Vercel Project Settings
                → Environment Variables, then redeploy.
              </p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password"
                autoFocus
                required
                className="w-full text-sm px-3 py-2 rounded border border-[#E5E4E1] bg-white text-ink focus:outline-none focus:border-earth"
              />
              {authError && <p className="text-xs text-[#8E3B33]">{authError}</p>}
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full text-sm py-2 rounded bg-ink text-white hover:bg-earth cursor-pointer disabled:opacity-50 lowercase"
              >
                {loggingIn ? 'signing in…' : 'enter edit mode'}
              </button>
              {auth.localMode && (
                <p className="text-[11px] text-ink-muted">
                  local dev mode — default password is <code className="font-mono">dev</code>
                </p>
              )}
            </form>
          )}

          <div>
            <Link to="/" className="text-xs text-ink-muted hover:text-ink hover:underline lowercase">
              ← back to website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Visual Editor Studio ──
  return (
    <SiteDataProvider value={previewContent} onNavigate={handleSelectPath}>
      <div className="min-h-screen flex flex-col bg-canvas text-ink pt-12">
        {/* Top Studio Bar */}
        <div className="fixed top-0 inset-x-0 z-50 h-12 bg-white/95 backdrop-blur-xs border-b border-[#E5E4E1] px-3 sm:px-6 flex items-center justify-between gap-2 text-[#1E1F22]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-xs font-medium lowercase text-[#2F4B8A] bg-[#2F4B8A]/10 px-2 py-0.5 rounded shrink-0">
              {auth.localMode ? 'local edit' : 'edit mode'}
            </span>

            <div className="inline-flex rounded border border-[#E5E4E1] overflow-hidden text-xs shrink-0">
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`px-2.5 py-1 cursor-pointer lowercase ${
                  mode === 'edit' ? 'bg-[#1E1F22] text-white' : 'bg-white text-[#66686E]'
                }`}
              >
                edit
              </button>
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`px-2.5 py-1 cursor-pointer lowercase ${
                  mode === 'preview' ? 'bg-[#1E1F22] text-white' : 'bg-white text-[#66686E]'
                }`}
              >
                preview
              </button>
            </div>

            {loadingContent && (
              <span className="text-xs text-[#66686E] hidden sm:inline">syncing…</span>
            )}

            {statusMessage && (
              <span
                className={`text-xs truncate hidden md:inline ${
                  statusMessage.type === 'ok' ? 'text-[#2F4B8A]' : 'text-[#8E3B33]'
                }`}
              >
                {statusMessage.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                disabled={publishing}
                className="text-xs px-2 py-1.5 rounded border border-[#E5E4E1] bg-white text-[#66686E] hover:text-[#1E1F22] cursor-pointer lowercase"
              >
                undo
              </button>
            )}

            <button
              type="button"
              onClick={() => setStyleOpen((p) => !p)}
              className={`text-xs px-2.5 py-1.5 rounded border cursor-pointer lowercase ${
                styleOpen
                  ? 'border-[#1E1F22] bg-[#1E1F22] text-white'
                  : 'border-[#E5E4E1] bg-white text-[#1E1F22] hover:border-[#66686E]'
              }`}
            >
              style
            </button>

            {isDirty && (
              <button
                type="button"
                onClick={handleDiscard}
                disabled={publishing}
                className="text-xs px-2 py-1.5 rounded border border-[#E5E4E1] bg-white text-[#66686E] hover:text-[#1E1F22] cursor-pointer lowercase hidden sm:inline"
              >
                discard
              </button>
            )}

            <button
              type="button"
              onClick={() => void handlePublish()}
              disabled={!isDirty || publishing}
              className={`text-xs px-3 py-1.5 rounded font-medium lowercase cursor-pointer disabled:cursor-default ${
                isDirty
                  ? 'bg-[#2F4B8A] text-white hover:opacity-90'
                  : 'bg-[#F4F3F1] text-[#66686E]'
              }`}
            >
              {publishing ? 'publishing…' : isDirty ? 'publish' : 'saved'}
            </button>

            <a
              href={activePath}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#66686E] hover:text-[#1E1F22] px-1.5 py-1.5 hidden sm:inline lowercase"
            >
              view site ↗
            </a>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="text-xs text-[#66686E] hover:text-[#1E1F22] px-1.5 py-1.5 cursor-pointer lowercase"
            >
              log out
            </button>
          </div>
        </div>

        {/* Mobile status banner */}
        {statusMessage && (
          <div
            className={`md:hidden px-5 py-2 text-xs border-b border-[#E5E4E1] ${
              statusMessage.type === 'ok'
                ? 'bg-[#2F4B8A]/10 text-[#2F4B8A]'
                : 'bg-[#8E3B33]/10 text-[#8E3B33]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Live Site Navigation (switches editor page!) */}
        <div className={styleOpen ? 'lg:pr-80' : ''}>
          <Navbar activePath={activePath} onSelectPath={handleSelectPath} />

          {/* Active Page Canvas */}
          <div className="flex-grow">
            {mode === 'preview' ? (
              <>
                {activePath === '/' && <Home />}
                {activePath === '/directing' && <Directing />}
                {activePath === '/film-programming' && <FilmProgramming />}
                {activePath === '/journalism' && <Journalism />}
                {activePath === '/producing' && <Producing />}
              </>
            ) : (
              <>
                {activePath === '/' && (
                  <EditableAbout
                    data={draft.about}
                    imagePreviews={sessionPreviews}
                    onChange={(about) => updateDraft((prev) => ({ ...prev, about }))}
                    onUploadImage={handleUploadImage}
                  />
                )}
                {activePath === '/directing' && (
                  <EditableDirecting
                    data={draft.directing}
                    imagePreviews={sessionPreviews}
                    onChange={(directing) => updateDraft((prev) => ({ ...prev, directing }))}
                    onUploadImage={handleUploadImage}
                  />
                )}
                {activePath === '/film-programming' && (
                  <EditableFilmProgramming
                    data={draft.filmProgramming}
                    onChange={(filmProgramming) =>
                      updateDraft((prev) => ({ ...prev, filmProgramming }))
                    }
                  />
                )}
                {activePath === '/journalism' && (
                  <EditableJournalism
                    data={draft.journalism}
                    onChange={(journalism) => updateDraft((prev) => ({ ...prev, journalism }))}
                  />
                )}
                {activePath === '/producing' && (
                  <EditableProducing
                    data={draft.producing}
                    onChange={(producing) => updateDraft((prev) => ({ ...prev, producing }))}
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Slide-out Style Drawer */}
        {styleOpen && (
          <StyleDrawer
            theme={draft.theme}
            onChange={(theme) => updateDraft((prev) => ({ ...prev, theme }))}
            onClose={() => setStyleOpen(false)}
          />
        )}
      </div>
    </SiteDataProvider>
  );
};
