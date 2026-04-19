import './App.css';
import React, { useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'memo-app.notes.v1';

function safeParseNotes(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n) => n && typeof n === 'object')
      .map((n) => ({
        id: String(n.id ?? ''),
        text: typeof n.text === 'string' ? n.text : '',
        createdAt: Number(n.createdAt ?? Date.now()),
        updatedAt: Number(n.updatedAt ?? Date.now()),
      }))
      .filter((n) => n.id);
  } catch {
    return [];
  }
}

function newId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getPreviewTitle(text) {
  const firstLine = (text ?? '').split('\n')[0].trim();
  return firstLine.length ? firstLine : '(제목 없음)';
}

function getPreviewBody(text) {
  const lines = (text ?? '').split('\n');
  const body = lines.slice(1).join('\n').trim();
  return body.length ? body : (lines[0] ?? '').trim();
}

function App() {
  const [notes, setNotes] = useState(() => safeParseNotes(localStorage.getItem(STORAGE_KEY)));
  const [editingId, setEditingId] = useState(null);
  const [draftById, setDraftById] = useState({});
  const [query, setQuery] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    if (!editingId) return;
    const t = setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange?.(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }, 0);
    return () => clearTimeout(t);
  }, [editingId]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [...notes].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
    if (!q) return base;
    return base.filter((n) => (n.text ?? '').toLowerCase().includes(q));
  }, [notes, query]);

  function startNewNote() {
    const id = newId();
    const now = Date.now();
    const note = { id, text: '', createdAt: now, updatedAt: now };
    setNotes((prev) => [note, ...prev]);
    setDraftById((prev) => ({ ...prev, [id]: '' }));
    setEditingId(id);
  }

  function startEdit(note) {
    setDraftById((prev) => ({ ...prev, [note.id]: prev[note.id] ?? note.text ?? '' }));
    setEditingId(note.id);
  }

  function saveEdit(noteId) {
    const draft = draftById[noteId] ?? '';
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, text: draft, updatedAt: Date.now() } : n))
    );
    setEditingId(null);
  }

  function deleteNote(noteId) {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    setDraftById((prev) => {
      const next = { ...prev };
      delete next[noteId];
      return next;
    });
    setEditingId((cur) => (cur === noteId ? null : cur));
  }

  return (
    <div className="App app-bg">
      <div className="container py-4 py-lg-5">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2">
              <span className="app-mark" aria-hidden="true" />
              <h1 className="h3 mb-0 fw-bold text-white">메모</h1>
            </div>
            <div className="text-white-50 small mt-1">새 메모 · 수정 · 저장 · 삭제 · 검색</div>
          </div>

          <div className="d-flex gap-2">
            <button className="btn btn-primary fw-semibold" onClick={startNewNote} type="button">
              새 메모
            </button>
          </div>
        </div>

        <div className="card shadow-sm border-0 mb-4 app-glass">
          <div className="card-body">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md">
                <input
                  className="form-control form-control-lg app-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="메모 검색 (내용 기준)"
                  aria-label="메모 검색"
                />
              </div>
              <div className="col-12 col-md-auto d-grid d-md-block">
                {query.trim().length > 0 ? (
                  <button
                    className="btn btn-outline-light btn-lg fw-semibold"
                    type="button"
                    onClick={() => setQuery('')}
                  >
                    초기화
                  </button>
                ) : (
                  <button className="btn btn-outline-light btn-lg fw-semibold" type="button" disabled>
                    초기화
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="card border-0 shadow-sm app-glass">
            <div className="card-body text-center py-5">
              <div className="fw-bold text-white mb-1">표시할 메모가 없어요.</div>
              <div className="text-white-50 small">상단의 “새 메모”를 눌러 메모를 만들어 보세요.</div>
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {filteredNotes.map((note) => {
              const isEditing = editingId === note.id;
              const draft = draftById[note.id] ?? note.text ?? '';
              const timestamp = new Date(note.updatedAt ?? note.createdAt).toLocaleString();

              return (
                <div className="col-12 col-md-6 col-xl-4" key={note.id}>
                  <div className="card h-100 border-0 shadow-sm app-glass">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex align-items-start justify-content-between gap-3 mb-2">
                        <div className="min-w-0">
                          <div className="fw-bold text-white text-truncate">
                            {getPreviewTitle(isEditing ? draft : note.text)}
                          </div>
                          <div className="text-white-50 small">{timestamp}</div>
                        </div>
                        <span className={`badge ${isEditing ? 'text-bg-primary' : 'text-bg-secondary'}`}>
                          {isEditing ? '수정 중' : '보기'}
                        </span>
                      </div>

                      <div className="flex-grow-1">
                        {isEditing ? (
                          <textarea
                            ref={textareaRef}
                            className="form-control app-textarea"
                            value={draft}
                            onChange={(e) =>
                              setDraftById((prev) => ({ ...prev, [note.id]: e.target.value }))
                            }
                            placeholder="메모를 입력하세요..."
                            rows={8}
                          />
                        ) : (
                          <pre className="app-pre mb-0">{getPreviewBody(note.text)}</pre>
                        )}
                      </div>

                      <div className="d-flex gap-2 justify-content-end mt-3">
                        {isEditing ? (
                          <button
                            className="btn btn-primary fw-semibold"
                            onClick={() => saveEdit(note.id)}
                            type="button"
                          >
                            저장
                          </button>
                        ) : (
                          <button className="btn btn-outline-light fw-semibold" onClick={() => startEdit(note)} type="button">
                            수정
                          </button>
                        )}
                        <button className="btn btn-danger fw-semibold" onClick={() => deleteNote(note.id)} type="button">
                          삭제
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
