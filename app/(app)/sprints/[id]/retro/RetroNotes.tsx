"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addRetroNoteAction, deleteRetroNoteAction, updateRetroNoteAction } from "@/app/actions";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { FormError } from "@/components/FormError";
import { NotesField } from "@/components/NotesField";
import type { RetroCategory, RetroNote } from "@/lib/data";

export function AddNoteForm({ sprintId, category }: { sprintId: string; category: RetroCategory }) {
  const [state, action, pending] = useActionState(addRetroNoteAction, null);
  const [round, setRound] = useState(0);
  const wasPending = useRef(false);
  useEffect(() => {
    // Clear the box after a successful save.
    if (wasPending.current && !pending && !state?.error) setRound((r) => r + 1);
    wasPending.current = pending;
  }, [pending, state]);
  return (
    <form action={action} className="stack add-note">
      <input type="hidden" name="sprintId" value={sprintId} />
      <input type="hidden" name="category" value={category} />
      <FormError error={state?.error} />
      <NotesField key={round} name="text" label="Add a note" rows={2} required />
      <div><button className="btn small" disabled={pending}>{pending ? "Adding…" : "Add note"}</button></div>
    </form>
  );
}

export function NoteItem({ note, editable }: { note: RetroNote; editable: boolean }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateRetroNoteAction, null);
  if (editing) {
    return (
      <li>
        <form action={action} className="stack">
          <input type="hidden" name="noteId" value={note.retro_note_id} />
          <FormError error={state?.error} />
          <NotesField name="text" label="Edit note" initial={note.note_text} rows={2} required />
          <div className="row">
            <button className="btn small primary" disabled={pending}>Save</button>
            <button type="button" className="btn small" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }
  return (
    <li className="note">
      <span>{note.note_text}</span>
      {editable && (
        <span className="row">
          <button type="button" className="btn small" onClick={() => setEditing(true)}>Edit</button>
          <form action={deleteRetroNoteAction}>
            <input type="hidden" name="noteId" value={note.retro_note_id} />
            <ConfirmSubmit message="Delete this note?">Delete</ConfirmSubmit>
          </form>
        </span>
      )}
    </li>
  );
}
