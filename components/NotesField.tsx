"use client";

import { useState } from "react";

export function NotesField({ name = "notes", initial = "", label = "Notes", max = 500, required = false, rows = 4 }: {
  name?: string; initial?: string; label?: string; max?: number; required?: boolean; rows?: number;
}) {
  const [text, setText] = useState(initial);
  const left = max - [...text].length;
  return (
    <label>
      {label}
      <textarea name={name} rows={rows} maxLength={max} required={required} value={text} onChange={(e) => setText(e.target.value)} />
      <span className={`hint${left < 0 ? " error-text" : ""}`}>{left} characters left</span>
    </label>
  );
}
