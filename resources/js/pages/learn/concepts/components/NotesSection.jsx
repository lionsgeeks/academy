import { router } from '@inertiajs/react';
import { NotebookPen, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';

import EmptyState from './EmptyState';

const emptyForm = {
    title: '',
    body: '',
};

function formatNoteDate(value) {
    if (!value) return null;

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export default function NotesSection({ lesson }) {
    const notes = lesson?.notes || [];
    const [form, setForm] = useState(emptyForm);
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState({});

    const hasLesson = Boolean(lesson?.id);
    const isEditing = editingNoteId !== null;

    const resetForm = () => {
        setForm(emptyForm);
        setEditingNoteId(null);
        setErrors({});
    };

    const submitNote = (event) => {
        event.preventDefault();

        if (!hasLesson) return;

        const options = {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onError: setErrors,
            onSuccess: resetForm,
            onFinish: () => setProcessing(false),
        };

        if (isEditing) {
            router.put(`/lesson-notes/${editingNoteId}`, form, options);
            return;
        }

        router.post(`/lessons/${lesson.id}/notes`, form, options);
    };

    const editNote = (note) => {
        setEditingNoteId(note.id);
        setForm({
            title: note.title || '',
            body: note.body || '',
        });
        setErrors({});
    };

    const deleteNote = (note) => {
        if (!window.confirm('Delete this note?')) return;

        router.delete(`/lesson-notes/${note.id}`, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    if (!hasLesson) {
        return (
            <EmptyState
                icon={NotebookPen}
                title="Notes unavailable"
                description="Notes can be added after this topic has a saved lesson."
            />
        );
    }

    return (
        <section aria-labelledby="lesson-notes-title" className="space-y-5">
            <div>
                <h3 id="lesson-notes-title" className="text-lg font-semibold text-foreground">
                    Notes
                </h3>
                <p className="text-sm text-muted-foreground">
                    Keep private notes for this lesson. Only you can see them.
                </p>
            </div>

            <form onSubmit={submitNote} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="space-y-3">
                    <div>
                        <label htmlFor="lesson-note-title" className="text-sm font-medium text-foreground">
                            Title
                        </label>
                        <input
                            id="lesson-note-title"
                            type="text"
                            value={form.title}
                            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                            placeholder="Optional note title"
                            className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-alpha"
                            maxLength={120}
                        />
                        {errors.title && (
                            <p className="mt-1 text-xs text-error">{errors.title}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="lesson-note-body" className="text-sm font-medium text-foreground">
                            Note
                        </label>
                        <textarea
                            id="lesson-note-body"
                            value={form.body}
                            onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))}
                            placeholder="Write what you want to remember..."
                            className="mt-1 min-h-32 w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-alpha"
                            required
                        />
                        {errors.body && (
                            <p className="mt-1 text-xs text-error">{errors.body}</p>
                        )}
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 rounded-md bg-alpha px-4 py-2 text-sm font-semibold text-beta transition hover:bg-dark_gray hover:text-alpha disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isEditing ? <Save className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                        {isEditing ? 'Save note' : 'Add note'}
                    </button>

                    {isEditing && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
                        >
                            <X className="size-4" aria-hidden="true" />
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            {notes.length === 0 ? (
                <EmptyState
                    icon={NotebookPen}
                    title="No notes yet"
                    description="Create your first note for this lesson."
                />
            ) : (
                <div className="grid gap-3">
                    {notes.map((note) => (
                        <article
                            key={note.id}
                            className="rounded-lg border border-border bg-card shadow-sm"
                        >
                            {/* Note Header - Always visible */}
                            <div className="flex items-start justify-between gap-3 border-b border-border p-4">
                                <div className="flex-1 min-w-0">
                                    <h4 className="truncate text-sm font-semibold text-foreground">
                                        {note.title || 'Untitled note'}
                                    </h4>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Updated {formatNoteDate(note.updated_at) || 'recently'}
                                    </p>
                                </div>

                                {/* Note Actions - Never affected by content */}
                                <div className="flex flex-none items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => editNote(note)}
                                        title="Edit note"
                                        aria-label="Edit note"
                                        className="inline-flex items-center justify-center rounded-md border border-border bg-background p-1.5 text-foreground transition hover:bg-muted"
                                    >
                                        <Pencil className="size-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteNote(note)}
                                        title="Delete note"
                                        aria-label="Delete note"
                                        className="inline-flex items-center justify-center rounded-md border border-border bg-background p-1.5 text-error transition hover:bg-muted"
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            {/* Note Content - Grows independently */}
                            <div className="p-4">
                                <p className="whitespace-pre-wrap break-all text-sm leading-6 text-foreground">
                                    {note.body}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}
