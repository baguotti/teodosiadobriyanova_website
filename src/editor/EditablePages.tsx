import React, { useRef, useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { HandDrawnUnderline } from '../components/ui/HandDrawn';
import { normalizeUrl } from '../lib/url';
import type {
  AboutData,
  CreditItem,
  DirectingData,
  FilmProgrammingData,
  JournalismData,
  LinkItem,
  ProducingData,
} from '../types/content';
import { compressImageFile, type CompressedImage } from './imageCompress';

/* ── Shared small helpers ─────────────────────────────────────────── */

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

function adjustIndexAfterMove(current: number | null, from: number, to: number): number | null {
  if (current === null) return null;
  if (current === from) return to;
  if (from < current && to >= current) return current - 1;
  if (from > current && to <= current) return current + 1;
  return current;
}

function adjustIndexAfterDelete(current: number | null, deleted: number): number | null {
  if (current === null) return null;
  if (current === deleted) return null;
  return deleted < current ? current - 1 : current;
}

function removeItem<T>(list: T[], idx: number): T[] {
  return list.filter((_, i) => i !== idx);
}

function updateItem<T>(list: T[], idx: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === idx ? { ...item, ...patch } : item));
}

const PAGE_ROUTE_OPTIONS = [
  { label: 'Directing', value: '/directing' },
  { label: 'Film Programming', value: '/film-programming' },
  { label: 'Journalism', value: '/journalism' },
  { label: 'Producing', value: '/producing' },
];

const FieldInput: React.FC<{
  label: string;
  value: string;
  placeholder?: string;
  multiline?: boolean;
  isUrl?: boolean;
  onChange: (value: string) => void;
}> = ({ label, value, placeholder, multiline, isUrl, onChange }) => {
  const testHref = isUrl ? normalizeUrl(value) : '';
  return (
    <label className="block space-y-1">
      <span className="flex items-center justify-between text-[11px] text-[#66686E] lowercase">
        <span>{label}</span>
        {testHref && (
          <a
            href={testHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[#2F4B8A] hover:underline"
          >
            test link ↗
          </a>
        )}
      </span>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-sm px-2.5 py-1.5 rounded border border-[#E5E4E1] bg-white text-[#1E1F22] focus:outline-none focus:border-[#2F4B8A] leading-relaxed"
        />
      ) : (
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-sm px-2.5 py-1.5 rounded border border-[#E5E4E1] bg-white text-[#1E1F22] focus:outline-none focus:border-[#2F4B8A]"
        />
      )}
    </label>
  );
};

const RowActions: React.FC<{
  isEditing: boolean;
  onToggleEdit: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}> = ({ isEditing, onToggleEdit, onMoveUp, onMoveDown, onDelete, canMoveUp, canMoveDown }) => (
  <span className="inline-flex items-center gap-1 ml-2.5 align-middle">
    <button
      type="button"
      onClick={onToggleEdit}
      className={`text-[11px] px-1.5 py-0.5 rounded border cursor-pointer ${
        isEditing
          ? 'border-[#2F4B8A] bg-[#2F4B8A] text-white'
          : 'border-[#E5E4E1] bg-white/80 text-[#66686E] hover:text-[#1E1F22] hover:border-[#66686E]'
      }`}
    >
      {isEditing ? 'done' : 'edit'}
    </button>
    <button
      type="button"
      onClick={onMoveUp}
      disabled={!canMoveUp}
      title="Move up"
      className="text-[11px] px-1 py-0.5 rounded border border-[#E5E4E1] bg-white/80 text-[#66686E] hover:text-[#1E1F22] disabled:opacity-30 cursor-pointer disabled:cursor-default"
    >
      ↑
    </button>
    <button
      type="button"
      onClick={onMoveDown}
      disabled={!canMoveDown}
      title="Move down"
      className="text-[11px] px-1 py-0.5 rounded border border-[#E5E4E1] bg-white/80 text-[#66686E] hover:text-[#1E1F22] disabled:opacity-30 cursor-pointer disabled:cursor-default"
    >
      ↓
    </button>
    <button
      type="button"
      onClick={onDelete}
      title="Delete (can be undone with Undo)"
      className="text-[11px] px-1.5 py-0.5 rounded border border-[#E5E4E1] bg-white/80 text-[#8E3B33] hover:bg-[#8E3B33] hover:text-white hover:border-[#8E3B33] cursor-pointer"
    >
      ×
    </button>
  </span>
);

const AddButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="mt-2 inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-dashed border-[#2F4B8A]/50 text-[#2F4B8A] hover:bg-[#2F4B8A]/5 cursor-pointer lowercase"
  >
    + {label}
  </button>
);

const ImageUploadButton: React.FC<{
  label: string;
  onImageReady: (img: CompressedImage) => void;
  className?: string;
}> = ({ label, onImageReady, className = '' }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const compressed = await compressImageFile(file);
      onImageReady(compressed);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={`text-xs px-2.5 py-1 rounded bg-white text-[#1E1F22] border border-[#E5E4E1] hover:border-[#1E1F22] cursor-pointer lowercase ${className}`}
      >
        {busy ? 'compressing…' : label}
      </button>
    </>
  );
};

const CreditsEditor: React.FC<{
  credits: CreditItem[];
  onChange: (next: CreditItem[]) => void;
}> = ({ credits, onChange }) => (
  <div className="space-y-2 pt-2 border-t border-[#E5E4E1]">
    <div className="text-[11px] text-[#66686E] lowercase">credits</div>
    <div className="space-y-1.5">
      {credits.map((c, i) => (
        <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
          <input
            type="text"
            value={c.role}
            placeholder="Role (e.g. Director)"
            onChange={(e) => onChange(updateItem(credits, i, { role: e.target.value }))}
            className="w-36 sm:w-40 text-xs px-2 py-1 rounded border border-[#E5E4E1] bg-white text-[#1E1F22]"
          />
          <input
            type="text"
            value={c.name}
            placeholder="Name"
            onChange={(e) => onChange(updateItem(credits, i, { name: e.target.value }))}
            className="flex-1 min-w-[140px] text-xs px-2 py-1 rounded border border-[#E5E4E1] bg-white text-[#1E1F22]"
          />
          <button
            type="button"
            onClick={() => onChange(moveItem(credits, i, i - 1))}
            disabled={i === 0}
            className="text-[11px] px-1 py-0.5 rounded border border-[#E5E4E1] bg-white text-[#66686E] disabled:opacity-30 cursor-pointer"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onChange(moveItem(credits, i, i + 1))}
            disabled={i === credits.length - 1}
            className="text-[11px] px-1 py-0.5 rounded border border-[#E5E4E1] bg-white text-[#66686E] disabled:opacity-30 cursor-pointer"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => onChange(removeItem(credits, i))}
            className="text-[11px] px-1.5 py-0.5 rounded border border-[#E5E4E1] bg-white text-[#8E3B33] cursor-pointer"
          >
            ×
          </button>
        </div>
      ))}
    </div>
    <AddButton
      label="add credit"
      onClick={() => onChange([...credits, { role: '', name: '' }])}
    />
  </div>
);

/* ── Editable About Page ──────────────────────────────────────────── */

export const EditableAbout: React.FC<{
  data: AboutData;
  imagePreviews: Record<string, string>;
  onChange: (next: AboutData) => void;
  onUploadImage: (img: CompressedImage) => void;
}> = ({ data, imagePreviews, onChange, onUploadImage }) => {
  const [editingWorkIdx, setEditingWorkIdx] = useState<number | null>(null);
  const [editingContact, setEditingContact] = useState(false);

  const portraitSrc = data.portrait ? imagePreviews[data.portrait] || data.portrait : '';

  return (
    <PageWrapper>
      <section className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-7">
        <div className="shrink-0 space-y-2">
          <div className="w-40 h-52 sm:w-44 sm:h-56 overflow-hidden site-image bg-canvas-subtle/40">
            {portraitSrc && (
              <img
                src={portraitSrc}
                alt="Teodosia Dobriyanova"
                className="w-full h-full object-cover object-[50%_18%]"
              />
            )}
          </div>
          <div>
            <ImageUploadButton
              label="change photo"
              onImageReady={(img) => {
                onUploadImage(img);
                onChange({ ...data, portrait: img.publicPath });
              }}
            />
          </div>
        </div>

        <div className="space-y-2 max-w-md flex-1 w-full">
          <div className="text-[11px] text-[#66686E] lowercase">bio (click to edit)</div>
          <textarea
            rows={2}
            value={data.bio}
            aria-label="Short bio"
            onChange={(e) => onChange({ ...data, bio: e.target.value })}
            className="w-full text-item text-ink font-normal lowercase leading-relaxed bg-transparent rounded px-2 py-1.5 -mx-2 border border-dashed border-[#E5E4E1] hover:border-earth/55 focus:border-earth focus:bg-white/80 focus:outline-none resize-none"
          />

          <div className="text-meta text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{data.email || 'no email'}</span>
            <span aria-hidden="true" className="text-border">&middot;</span>
            <span className="lowercase">instagram</span>
            <button
              type="button"
              onClick={() => setEditingContact((p) => !p)}
              className="ml-1 text-[11px] px-1.5 py-0.5 rounded border border-[#E5E4E1] bg-white/80 text-[#66686E] hover:text-[#1E1F22] cursor-pointer"
            >
              {editingContact ? 'done' : 'edit contact'}
            </button>
          </div>

          {editingContact && (
            <div className="p-3 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 space-y-2.5 max-w-sm">
              <FieldInput
                label="email address"
                value={data.email || ''}
                onChange={(email) => onChange({ ...data, email })}
              />
              <FieldInput
                label="instagram url"
                isUrl
                value={data.instagramUrl || ''}
                onChange={(instagramUrl) => onChange({ ...data, instagramUrl })}
              />
            </div>
          )}
        </div>
      </section>

      <section aria-label="Work" className="space-y-2.5 -mt-4">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={1}>work</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {data.workLinks.map((item, idx) => {
            const isEditing = editingWorkIdx === idx;
            return (
              <li key={idx} className="text-item leading-snug">
                <button
                  type="button"
                  onClick={() => setEditingWorkIdx(isEditing ? null : idx)}
                  className="text-left hover:text-earth cursor-pointer"
                >
                  <span className="text-ink lowercase">{item.title || 'untitled'}</span>
                  {item.subtitle && (
                    <span className="italic text-ink-muted">, {item.subtitle}</span>
                  )}
                </button>
                <RowActions
                  isEditing={isEditing}
                  onToggleEdit={() => setEditingWorkIdx(isEditing ? null : idx)}
                  onMoveUp={() => {
                    onChange({ ...data, workLinks: moveItem(data.workLinks, idx, idx - 1) });
                    setEditingWorkIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                  }}
                  onMoveDown={() => {
                    onChange({ ...data, workLinks: moveItem(data.workLinks, idx, idx + 1) });
                    setEditingWorkIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                  }}
                  onDelete={() => {
                    onChange({ ...data, workLinks: removeItem(data.workLinks, idx) });
                    setEditingWorkIdx((curr) => adjustIndexAfterDelete(curr, idx));
                  }}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < data.workLinks.length - 1}
                />

                {isEditing && (
                  <div className="mt-2 mb-3 p-3 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl">
                    <FieldInput
                      label="section name"
                      value={item.title}
                      onChange={(title) =>
                        onChange({ ...data, workLinks: updateItem(data.workLinks, idx, { title }) })
                      }
                    />
                    <FieldInput
                      label="short description"
                      value={item.subtitle || ''}
                      onChange={(subtitle) =>
                        onChange({
                          ...data,
                          workLinks: updateItem(data.workLinks, idx, { subtitle }),
                        })
                      }
                    />
                    <label className="block space-y-1">
                      <span className="block text-[11px] text-[#66686E] lowercase">links to page</span>
                      <select
                        value={item.link}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            workLinks: updateItem(data.workLinks, idx, { link: e.target.value }),
                          })
                        }
                        className="w-full text-sm px-2.5 py-1.5 rounded border border-[#E5E4E1] bg-white text-[#1E1F22] focus:outline-none focus:border-[#2F4B8A]"
                      >
                        {PAGE_ROUTE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <AddButton
          label="add work item"
          onClick={() => {
            const next = [...data.workLinks, { title: '', subtitle: '', link: '/directing' }];
            onChange({ ...data, workLinks: next });
            setEditingWorkIdx(next.length - 1);
          }}
        />
      </section>
    </PageWrapper>
  );
};

/* ── Editable Directing Page ──────────────────────────────────────── */

export const EditableDirecting: React.FC<{
  data: DirectingData;
  imagePreviews: Record<string, string>;
  onChange: (next: DirectingData) => void;
  onUploadImage: (img: CompressedImage) => void;
}> = ({ data, imagePreviews, onChange, onUploadImage }) => {
  const [editingFilmIdx, setEditingFilmIdx] = useState<number | null>(null);
  const [editingInstIdx, setEditingInstIdx] = useState<number | null>(null);

  return (
    <PageWrapper>
      {/* Films */}
      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={1}>film</HandDrawnUnderline>
        </h2>

        <div className="space-y-8 max-w-2xl">
          {data.films.map((film, idx) => {
            const isEditing = editingFilmIdx === idx;
            const stillSrc = film.still ? imagePreviews[film.still] || film.still : '';
            return (
              <div key={idx} className="space-y-3">
                <div className="space-y-0.5 leading-snug">
                  <div className="text-item text-ink">
                    <button
                      type="button"
                      onClick={() => setEditingFilmIdx(isEditing ? null : idx)}
                      className="text-left hover:text-earth cursor-pointer"
                    >
                      <span>{film.title || 'untitled film'}</span>
                      {film.translation && (
                        <>
                          {' '}
                          <span className="italic text-ink-muted">({film.translation})</span>
                        </>
                      )}
                    </button>
                    <RowActions
                      isEditing={isEditing}
                      onToggleEdit={() => setEditingFilmIdx(isEditing ? null : idx)}
                      onMoveUp={() => {
                        onChange({ ...data, films: moveItem(data.films, idx, idx - 1) });
                        setEditingFilmIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                      }}
                      onMoveDown={() => {
                        onChange({ ...data, films: moveItem(data.films, idx, idx + 1) });
                        setEditingFilmIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                      }}
                      onDelete={() => {
                        onChange({ ...data, films: removeItem(data.films, idx) });
                        setEditingFilmIdx((curr) => adjustIndexAfterDelete(curr, idx));
                      }}
                      canMoveUp={idx > 0}
                      canMoveDown={idx < data.films.length - 1}
                    />
                  </div>
                  {(film.format || film.status) && (
                    <p className="text-meta text-ink-muted">
                      {film.format}
                      {film.format && film.status ? ' ' : ''}
                      {film.status && <span className="italic text-earth">({film.status})</span>}
                    </p>
                  )}
                </div>

                {isEditing && (
                  <div className="p-3.5 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <FieldInput
                        label="title"
                        value={film.title}
                        onChange={(title) =>
                          onChange({ ...data, films: updateItem(data.films, idx, { title }) })
                        }
                      />
                      <FieldInput
                        label="english title (optional)"
                        value={film.translation || ''}
                        onChange={(translation) =>
                          onChange({ ...data, films: updateItem(data.films, idx, { translation }) })
                        }
                      />
                      <FieldInput
                        label="format"
                        value={film.format || ''}
                        placeholder="Short Hybrid Documentary"
                        onChange={(format) =>
                          onChange({ ...data, films: updateItem(data.films, idx, { format }) })
                        }
                      />
                      <FieldInput
                        label="status (optional)"
                        value={film.status || ''}
                        placeholder="Currently in Post-production"
                        onChange={(status) =>
                          onChange({ ...data, films: updateItem(data.films, idx, { status }) })
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <ImageUploadButton
                        label={stillSrc ? 'replace film still' : 'upload film still'}
                        onImageReady={(img) => {
                          onUploadImage(img);
                          onChange({
                            ...data,
                            films: updateItem(data.films, idx, { still: img.publicPath }),
                          });
                        }}
                      />
                      {stillSrc && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange({ ...data, films: updateItem(data.films, idx, { still: '' }) })
                          }
                          className="text-xs text-[#8E3B33] hover:underline cursor-pointer"
                        >
                          remove still
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {stillSrc && (
                  <div className="space-y-1.5">
                    <div className="w-full max-w-[490px] aspect-[3/2] overflow-hidden site-image bg-canvas-subtle/40">
                      <img
                        src={stillSrc}
                        alt={`Still from ${film.title}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <ImageUploadButton
                      label="change still"
                      onImageReady={(img) => {
                        onUploadImage(img);
                        onChange({
                          ...data,
                          films: updateItem(data.films, idx, { still: img.publicPath }),
                        });
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <AddButton
          label="add film"
          onClick={() => {
            const next = [...data.films, { title: '', translation: '', format: '', status: '', still: '' }];
            onChange({ ...data, films: next });
            setEditingFilmIdx(next.length - 1);
          }}
        />
      </section>

      {/* Interactive Installations */}
      <section className="space-y-3.5 pt-2">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={3}>interactive installation</HandDrawnUnderline>
        </h2>

        <div className="space-y-8 max-w-2xl">
          {data.installations.map((item, idx) => {
            const isEditing = editingInstIdx === idx;
            const links: LinkItem[] = item.links ?? [];
            const credits: CreditItem[] = item.credits ?? [];

            return (
              <div key={idx} className="space-y-2.5">
                <div className="text-item leading-snug">
                  <button
                    type="button"
                    onClick={() => setEditingInstIdx(isEditing ? null : idx)}
                    className="text-left hover:text-earth cursor-pointer"
                  >
                    <span className="text-ink">{item.title || 'untitled installation'}</span>
                    {item.translation && (
                      <>
                        {' '}
                        <span className="italic text-ink-muted">({item.translation})</span>
                      </>
                    )}
                    {item.year && (
                      <span className="text-meta text-ink-muted tabular-nums">, {item.year}</span>
                    )}
                  </button>
                  <RowActions
                    isEditing={isEditing}
                    onToggleEdit={() => setEditingInstIdx(isEditing ? null : idx)}
                    onMoveUp={() => {
                      onChange({
                        ...data,
                        installations: moveItem(data.installations, idx, idx - 1),
                      });
                      setEditingInstIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                    }}
                    onMoveDown={() => {
                      onChange({
                        ...data,
                        installations: moveItem(data.installations, idx, idx + 1),
                      });
                      setEditingInstIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                    }}
                    onDelete={() => {
                      onChange({
                        ...data,
                        installations: removeItem(data.installations, idx),
                      });
                      setEditingInstIdx((curr) => adjustIndexAfterDelete(curr, idx));
                    }}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < data.installations.length - 1}
                  />
                </div>

                {item.description && (
                  <p className="text-meta text-ink-muted leading-relaxed">{item.description}</p>
                )}

                {isEditing && (
                  <div className="p-3.5 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <FieldInput
                        label="title"
                        value={item.title}
                        onChange={(title) =>
                          onChange({
                            ...data,
                            installations: updateItem(data.installations, idx, { title }),
                          })
                        }
                      />
                      <FieldInput
                        label="english title (optional)"
                        value={item.translation || ''}
                        onChange={(translation) =>
                          onChange({
                            ...data,
                            installations: updateItem(data.installations, idx, { translation }),
                          })
                        }
                      />
                      <FieldInput
                        label="year"
                        value={item.year || ''}
                        onChange={(year) =>
                          onChange({
                            ...data,
                            installations: updateItem(data.installations, idx, { year }),
                          })
                        }
                      />
                      <FieldInput
                        label="main link"
                        isUrl
                        value={item.url || ''}
                        onChange={(url) =>
                          onChange({
                            ...data,
                            installations: updateItem(data.installations, idx, { url }),
                          })
                        }
                      />
                    </div>

                    <FieldInput
                      label="description"
                      multiline
                      value={item.description || ''}
                      onChange={(description) =>
                        onChange({
                          ...data,
                          installations: updateItem(data.installations, idx, { description }),
                        })
                      }
                    />

                    {/* Links */}
                    <div className="space-y-1.5 pt-2 border-t border-[#E5E4E1]">
                      <div className="text-[11px] text-[#66686E] lowercase">additional links</div>
                      {links.map((lk, lkIdx) => (
                        <div key={lkIdx} className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                          <input
                            type="text"
                            value={lk.label}
                            placeholder="Label"
                            onChange={(e) =>
                              onChange({
                                ...data,
                                installations: updateItem(data.installations, idx, {
                                  links: updateItem(links, lkIdx, { label: e.target.value }),
                                }),
                              })
                            }
                            className="w-36 text-xs px-2 py-1 rounded border border-[#E5E4E1] bg-white"
                          />
                          <input
                            type="text"
                            value={lk.url}
                            placeholder="https://..."
                            onChange={(e) =>
                              onChange({
                                ...data,
                                installations: updateItem(data.installations, idx, {
                                  links: updateItem(links, lkIdx, { url: e.target.value }),
                                }),
                              })
                            }
                            className="flex-1 min-w-[140px] text-xs px-2 py-1 rounded border border-[#E5E4E1] bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...data,
                                installations: updateItem(data.installations, idx, {
                                  links: removeItem(links, lkIdx),
                                }),
                              })
                            }
                            className="text-[11px] px-1.5 py-0.5 rounded border border-[#E5E4E1] bg-white text-[#8E3B33] cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <AddButton
                        label="add link"
                        onClick={() =>
                          onChange({
                            ...data,
                            installations: updateItem(data.installations, idx, {
                              links: [...links, { label: '', url: '' }],
                            }),
                          })
                        }
                      />
                    </div>

                    <CreditsEditor
                      credits={credits}
                      onChange={(nextCredits) =>
                        onChange({
                          ...data,
                          installations: updateItem(data.installations, idx, {
                            credits: nextCredits,
                          }),
                        })
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <AddButton
          label="add installation"
          onClick={() => {
            const next = [
              ...data.installations,
              { title: '', translation: '', year: '', url: '', description: '', links: [], credits: [] },
            ];
            onChange({ ...data, installations: next });
            setEditingInstIdx(next.length - 1);
          }}
        />
      </section>
    </PageWrapper>
  );
};

/* ── Editable Film Programming Page ───────────────────────────────── */

export const EditableFilmProgramming: React.FC<{
  data: FilmProgrammingData;
  onChange: (next: FilmProgrammingData) => void;
}> = ({ data, onChange }) => {
  const [editingSeasonIdx, setEditingSeasonIdx] = useState<number | null>(null);
  const [editingRoleIdx, setEditingRoleIdx] = useState<number | null>(null);

  return (
    <PageWrapper>
      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={2}>curated seasons</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {data.seasons.map((item, idx) => {
            const isEditing = editingSeasonIdx === idx;
            return (
              <li key={idx} className="text-item leading-snug">
                <button
                  type="button"
                  onClick={() => setEditingSeasonIdx(isEditing ? null : idx)}
                  className="text-left hover:text-earth cursor-pointer"
                >
                  <span className="text-ink">{item.title || 'untitled season'}</span>
                  {(item.venue || item.date) && (
                    <span className="italic text-ink-muted tabular-nums">
                      {item.venue ? `, ${item.venue}` : ''}
                      {item.date ? ` (${item.date})` : ''}
                    </span>
                  )}
                </button>
                <RowActions
                  isEditing={isEditing}
                  onToggleEdit={() => setEditingSeasonIdx(isEditing ? null : idx)}
                  onMoveUp={() => {
                    onChange({ ...data, seasons: moveItem(data.seasons, idx, idx - 1) });
                    setEditingSeasonIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                  }}
                  onMoveDown={() => {
                    onChange({ ...data, seasons: moveItem(data.seasons, idx, idx + 1) });
                    setEditingSeasonIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                  }}
                  onDelete={() => {
                    onChange({ ...data, seasons: removeItem(data.seasons, idx) });
                    setEditingSeasonIdx((curr) => adjustIndexAfterDelete(curr, idx));
                  }}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < data.seasons.length - 1}
                />

                {isEditing && (
                  <div className="mt-2 mb-3 p-3 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl">
                    <FieldInput
                      label="season title"
                      value={item.title}
                      onChange={(title) =>
                        onChange({ ...data, seasons: updateItem(data.seasons, idx, { title }) })
                      }
                    />
                    <FieldInput
                      label="venue"
                      value={item.venue || ''}
                      placeholder="Barbican Centre"
                      onChange={(venue) =>
                        onChange({ ...data, seasons: updateItem(data.seasons, idx, { venue }) })
                      }
                    />
                    <FieldInput
                      label="date"
                      value={item.date || ''}
                      placeholder="April 2026"
                      onChange={(date) =>
                        onChange({ ...data, seasons: updateItem(data.seasons, idx, { date }) })
                      }
                    />
                    <FieldInput
                      label="link"
                      isUrl
                      value={item.link || ''}
                      placeholder="https://..."
                      onChange={(link) =>
                        onChange({ ...data, seasons: updateItem(data.seasons, idx, { link }) })
                      }
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <AddButton
          label="add season"
          onClick={() => {
            const next = [{ title: '', venue: '', date: '', link: '' }, ...data.seasons];
            onChange({ ...data, seasons: next });
            setEditingSeasonIdx(0);
          }}
        />
      </section>

      <section className="space-y-3.5 pt-2">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={0}>festival roles</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {data.festivalRoles.map((festival, idx) => {
            const isEditing = editingRoleIdx === idx;
            return (
              <li key={idx} className="text-item leading-snug">
                <button
                  type="button"
                  onClick={() => setEditingRoleIdx(isEditing ? null : idx)}
                  className="text-left hover:text-earth cursor-pointer"
                >
                  <span className="text-ink">{festival.name || 'untitled festival'}</span>
                  {(festival.role || festival.date) && (
                    <span className="italic text-ink-muted tabular-nums">
                      {festival.role ? `, ${festival.role}` : ''}
                      {festival.date ? ` (${festival.date})` : ''}
                    </span>
                  )}
                </button>
                <RowActions
                  isEditing={isEditing}
                  onToggleEdit={() => setEditingRoleIdx(isEditing ? null : idx)}
                  onMoveUp={() => {
                    onChange({
                      ...data,
                      festivalRoles: moveItem(data.festivalRoles, idx, idx - 1),
                    });
                    setEditingRoleIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                  }}
                  onMoveDown={() => {
                    onChange({
                      ...data,
                      festivalRoles: moveItem(data.festivalRoles, idx, idx + 1),
                    });
                    setEditingRoleIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                  }}
                  onDelete={() => {
                    onChange({
                      ...data,
                      festivalRoles: removeItem(data.festivalRoles, idx),
                    });
                    setEditingRoleIdx((curr) => adjustIndexAfterDelete(curr, idx));
                  }}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < data.festivalRoles.length - 1}
                />

                {isEditing && (
                  <div className="mt-2 mb-3 p-3 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl">
                    <FieldInput
                      label="festival name"
                      value={festival.name}
                      onChange={(name) =>
                        onChange({
                          ...data,
                          festivalRoles: updateItem(data.festivalRoles, idx, { name }),
                        })
                      }
                    />
                    <FieldInput
                      label="role"
                      value={festival.role || ''}
                      onChange={(role) =>
                        onChange({
                          ...data,
                          festivalRoles: updateItem(data.festivalRoles, idx, { role }),
                        })
                      }
                    />
                    <FieldInput
                      label="date"
                      value={festival.date || ''}
                      onChange={(date) =>
                        onChange({
                          ...data,
                          festivalRoles: updateItem(data.festivalRoles, idx, { date }),
                        })
                      }
                    />
                    <FieldInput
                      label="link"
                      isUrl
                      value={festival.link || ''}
                      placeholder="https://..."
                      onChange={(link) =>
                        onChange({
                          ...data,
                          festivalRoles: updateItem(data.festivalRoles, idx, { link }),
                        })
                      }
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <AddButton
          label="add festival role"
          onClick={() => {
            const next = [{ name: '', role: '', date: '', link: '' }, ...data.festivalRoles];
            onChange({ ...data, festivalRoles: next });
            setEditingRoleIdx(0);
          }}
        />
      </section>
    </PageWrapper>
  );
};

/* ── Editable Journalism Page ─────────────────────────────────────── */

export const EditableJournalism: React.FC<{
  data: JournalismData;
  onChange: (next: JournalismData) => void;
}> = ({ data, onChange }) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const renderSection = (
    heading: string,
    variant: number,
    listKey: 'videoReports' | 'writtenArticles',
    addLabel: string,
  ) => {
    const list = data[listKey];
    return (
      <section className={`space-y-3.5 ${listKey === 'writtenArticles' ? 'pt-2' : ''}`}>
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={variant}>{heading}</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {list.map((item, idx) => {
            const key = `${listKey}-${idx}`;
            const isEditing = editingKey === key;
            return (
              <li key={idx} className="text-item leading-snug">
                <button
                  type="button"
                  onClick={() => setEditingKey(isEditing ? null : key)}
                  className="text-left hover:text-earth cursor-pointer"
                >
                  <span className="text-ink">{item.title || 'untitled piece'}</span>
                  {item.outlet && <span className="italic text-ink-muted">, {item.outlet}</span>}
                </button>
                <RowActions
                  isEditing={isEditing}
                  onToggleEdit={() => setEditingKey(isEditing ? null : key)}
                  onMoveUp={() => {
                    onChange({ ...data, [listKey]: moveItem(list, idx, idx - 1) });
                    setEditingKey((curr) => {
                      if (!curr?.startsWith(`${listKey}-`)) return curr;
                      const currIdx = Number(curr.slice(listKey.length + 1));
                      const nextIdx = adjustIndexAfterMove(currIdx, idx, idx - 1);
                      return nextIdx === null ? null : `${listKey}-${nextIdx}`;
                    });
                  }}
                  onMoveDown={() => {
                    onChange({ ...data, [listKey]: moveItem(list, idx, idx + 1) });
                    setEditingKey((curr) => {
                      if (!curr?.startsWith(`${listKey}-`)) return curr;
                      const currIdx = Number(curr.slice(listKey.length + 1));
                      const nextIdx = adjustIndexAfterMove(currIdx, idx, idx + 1);
                      return nextIdx === null ? null : `${listKey}-${nextIdx}`;
                    });
                  }}
                  onDelete={() => {
                    onChange({ ...data, [listKey]: removeItem(list, idx) });
                    setEditingKey((curr) => {
                      if (!curr?.startsWith(`${listKey}-`)) return curr;
                      const currIdx = Number(curr.slice(listKey.length + 1));
                      const nextIdx = adjustIndexAfterDelete(currIdx, idx);
                      return nextIdx === null ? null : `${listKey}-${nextIdx}`;
                    });
                  }}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < list.length - 1}
                />

                {isEditing && (
                  <div className="mt-2 mb-3 p-3 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 space-y-2.5 max-w-2xl">
                    <FieldInput
                      label="title"
                      value={item.title}
                      onChange={(title) =>
                        onChange({ ...data, [listKey]: updateItem(list, idx, { title }) })
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <FieldInput
                        label="publication / outlet"
                        value={item.outlet || ''}
                        onChange={(outlet) =>
                          onChange({ ...data, [listKey]: updateItem(list, idx, { outlet }) })
                        }
                      />
                      <FieldInput
                        label="link"
                        isUrl
                        value={item.url || ''}
                        placeholder="https://..."
                        onChange={(url) =>
                          onChange({ ...data, [listKey]: updateItem(list, idx, { url }) })
                        }
                      />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <AddButton
          label={addLabel}
          onClick={() => {
            const next = [{ title: '', outlet: '', url: '' }, ...list];
            onChange({ ...data, [listKey]: next });
            setEditingKey(`${listKey}-0`);
          }}
        />
      </section>
    );
  };

  return (
    <PageWrapper>
      {renderSection('video journalism', 0, 'videoReports', 'add video')}
      {renderSection('film criticism', 3, 'writtenArticles', 'add article')}
    </PageWrapper>
  );
};

/* ── Editable Producing Page ──────────────────────────────────────── */

export const EditableProducing: React.FC<{
  data: ProducingData;
  onChange: (next: ProducingData) => void;
}> = ({ data, onChange }) => {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  return (
    <PageWrapper>
      <section className="space-y-3.5">
        <h2 className="text-meta font-normal text-ink lowercase">
          <HandDrawnUnderline size="sm" variant={1}>selected projects</HandDrawnUnderline>
        </h2>

        <ul className="list-disc pl-5 marker:text-ink-muted site-list max-w-4xl">
          {data.projects.map((project, idx) => {
            const isEditing = editingIdx === idx;
            const credits = project.credits ?? [];
            return (
              <li key={idx} className="text-item leading-snug">
                <button
                  type="button"
                  onClick={() => setEditingIdx(isEditing ? null : idx)}
                  className="text-left hover:text-earth cursor-pointer"
                >
                  <span className="text-ink">{project.title || 'untitled project'}</span>
                  {project.category && (
                    <span className="italic text-ink-muted">, {project.category}</span>
                  )}
                </button>
                <RowActions
                  isEditing={isEditing}
                  onToggleEdit={() => setEditingIdx(isEditing ? null : idx)}
                  onMoveUp={() => {
                    onChange({ ...data, projects: moveItem(data.projects, idx, idx - 1) });
                    setEditingIdx((curr) => adjustIndexAfterMove(curr, idx, idx - 1));
                  }}
                  onMoveDown={() => {
                    onChange({ ...data, projects: moveItem(data.projects, idx, idx + 1) });
                    setEditingIdx((curr) => adjustIndexAfterMove(curr, idx, idx + 1));
                  }}
                  onDelete={() => {
                    onChange({ ...data, projects: removeItem(data.projects, idx) });
                    setEditingIdx((curr) => adjustIndexAfterDelete(curr, idx));
                  }}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < data.projects.length - 1}
                />

                {isEditing && (
                  <div className="mt-2 mb-3 p-3.5 rounded border border-[#E5E4E1] bg-[#F4F3F1]/60 space-y-3 max-w-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <FieldInput
                        label="project title"
                        value={project.title}
                        onChange={(title) =>
                          onChange({
                            ...data,
                            projects: updateItem(data.projects, idx, { title }),
                          })
                        }
                      />
                      <FieldInput
                        label="category"
                        value={project.category || ''}
                        placeholder="Short Film / Music Video"
                        onChange={(category) =>
                          onChange({
                            ...data,
                            projects: updateItem(data.projects, idx, { category }),
                          })
                        }
                      />
                    </div>
                    <FieldInput
                      label="video link"
                      isUrl
                      value={project.link || ''}
                      placeholder="https://..."
                      onChange={(link) =>
                        onChange({
                          ...data,
                          projects: updateItem(data.projects, idx, { link }),
                        })
                      }
                    />
                    <CreditsEditor
                      credits={credits}
                      onChange={(nextCredits) =>
                        onChange({
                          ...data,
                          projects: updateItem(data.projects, idx, { credits: nextCredits }),
                        })
                      }
                    />
                    <div className="pt-2 border-t border-[#E5E4E1] space-y-2">
                      <FieldInput
                        label="footnote (optional, shown inside credits)"
                        value={project.note || ''}
                        onChange={(note) =>
                          onChange({
                            ...data,
                            projects: updateItem(data.projects, idx, { note }),
                          })
                        }
                      />
                      {project.note && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <FieldInput
                            label="footnote link label"
                            value={project.externalLinkText || ''}
                            onChange={(externalLinkText) =>
                              onChange({
                                ...data,
                                projects: updateItem(data.projects, idx, { externalLinkText }),
                              })
                            }
                          />
                          <FieldInput
                            label="footnote link url"
                            isUrl
                            value={project.externalLinkUrl || ''}
                            onChange={(externalLinkUrl) =>
                              onChange({
                                ...data,
                                projects: updateItem(data.projects, idx, { externalLinkUrl }),
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <AddButton
          label="add project"
          onClick={() => {
            const next = [{ title: '', category: '', link: '', credits: [] }, ...data.projects];
            onChange({ ...data, projects: next });
            setEditingIdx(0);
          }}
        />
      </section>
    </PageWrapper>
  );
};
