"use client";

import { useActionState, useMemo, useState } from "react";
import { createSprintAction } from "@/app/actions";
import { ActivityFields, ActivityValues, EMPTY_ACTIVITY } from "@/components/ActivityFields";
import { CopyDialog } from "@/components/CopyDialog";
import { FormError } from "@/components/FormError";
import { Copy, CopyItem, CopySource, MAX_PER_DAY } from "@/lib/copy";
import type { ActivityType } from "@/lib/data";
import { addDays, fmt, fmtLong, sprintDays } from "@/lib/dates";

type Planned = ActivityValues & { key: number; date: string };

function validate(v: ActivityValues, types: ActivityType[]): string | null {
  if (!v.name.trim()) return "Give the activity a name.";
  if (!types.some((t) => String(t.activity_type_id) === v.typeId)) return "Choose an activity type.";
  const n = Number(v.value);
  if (!Number.isFinite(n) || n <= 0) return "Enter a target greater than zero.";
  return null;
}

function targetText(a: ActivityValues) {
  return `${Number(a.value)} ${a.measure === "time" ? "min" : a.unit}`;
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 3v-.5a1 1 0 0 0-1-1h-7a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1H3" />
    </svg>
  );
}

export function PlanForm({ types, mondays }: { types: ActivityType[]; mondays: string[] }) {
  const [state, action, pending] = useActionState(createSprintAction, null);
  const [name, setName] = useState("");
  const [start, setStart] = useState(mondays[0]);
  const [goals, setGoals] = useState<string[]>([]);
  const [goalDraft, setGoalDraft] = useState("");
  const [activities, setActivities] = useState<Planned[]>([]);
  const [adding, setAdding] = useState<string | null>(null); // date being added to
  const [draft, setDraft] = useState<ActivityValues>(EMPTY_ACTIVITY);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copying, setCopying] = useState<CopySource | null>(null);
  const [nextKey, setNextKey] = useState(1);
  const [clientError, setClientError] = useState<string | null>(null);

  const days = useMemo(() => sprintDays(start), [start]);
  const end = addDays(start, 13);

  function changeStart(s: string) {
    // Keep activities on the same day of the sprint when the start moves.
    const offset = (Date.parse(s) - Date.parse(start)) / 86_400_000;
    setActivities((list) => list.map((a) => ({ ...a, date: addDays(a.date, offset) })));
    setStart(s);
  }

  function addGoal() {
    const g = goalDraft.trim();
    if (!g) return;
    setGoals([...goals, g]);
    setGoalDraft("");
  }

  function saveActivity() {
    const err = validate(draft, types);
    if (err) return setDraftError(err);
    if (!adding) return;
    setActivities([...activities, { ...draft, key: nextKey, date: adding }]);
    setNextKey(nextKey + 1);
    setAdding(null);
  }

  const copyItems: CopyItem[] = activities.map((a) => ({ id: String(a.key), date: a.date, label: `${a.name.trim()} ${targetText(a)}` }));

  function saveCopies(copies: Copy[]) {
    const added = copies.flatMap((c, i) => {
      const from = activities.find((a) => String(a.key) === c.id);
      return from ? [{ ...from, key: nextKey + i, date: c.date }] : [];
    });
    setActivities([...activities, ...added]);
    setNextKey(nextKey + copies.length);
    setCopying(null);
  }

  const payload = JSON.stringify({
    name,
    startDate: start,
    goals,
    activities: activities.map((a) => ({ date: a.date, name: a.name, typeId: a.typeId, customType: a.customType, measure: a.measure, value: a.value, unit: a.unit })),
  });

  return (
    <form
      action={action}
      className="stack"
      onSubmit={(e) => {
        const err = !name.trim() ? "Give your sprint a name." : goals.length === 0 ? "Add at least one sprint goal." : null;
        setClientError(err);
        if (err) e.preventDefault();
      }}
    >
      <input type="hidden" name="payload" value={payload} />

      <section className="card stack">
        <label>
          Sprint name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="e.g. Base building, block 1" />
        </label>
        <div className="row">
          <label>
            Start date (Mondays only)
            <select value={start} onChange={(e) => changeStart(e.target.value)}>
              {mondays.map((m) => (
                <option key={m} value={m}>{fmtLong(m)}</option>
              ))}
            </select>
          </label>
          <label>
            End date
            <input value={fmtLong(end)} readOnly disabled />
          </label>
        </div>
      </section>

      <section className="card stack">
        <h2>Sprint goals</h2>
        {goals.length > 0 && (
          <ul className="goal-list">
            {goals.map((g, i) => (
              <li key={i}>
                <span>{g}</span>
                <button type="button" className="btn small" onClick={() => setGoals(goals.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <div className="row add-goal">
          <input
            value={goalDraft}
            maxLength={200}
            placeholder='e.g. "Run 20 miles total"'
            onChange={(e) => setGoalDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addGoal();
              }
            }}
            aria-label="New goal"
          />
          <button type="button" className="btn" onClick={addGoal} disabled={goals.length >= 10}>Add goal</button>
        </div>
      </section>

      <section className="stack">
        <h2>Activities</h2>
        <p className="muted small">Add up to two activities to any day. Leave a day empty for rest.</p>
        {activities.length > 0 && (
          <div className="row">
            {activities.some((a) => a.date < days[7]) && <button type="button" className="btn small" onClick={() => setCopying({ kind: "week", week: 1 })}>Copy week 1 to week 2</button>}
            {activities.some((a) => a.date >= days[7]) && <button type="button" className="btn small" onClick={() => setCopying({ kind: "week", week: 2 })}>Copy week 2 to week 1</button>}
          </div>
        )}
        <div className="calendar">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="cal-head">{d}</div>)}
          {days.map((d) => {
            const list = activities.filter((a) => a.date === d);
            return (
              <div key={d} className="cal-day plan-day">
                <div className="cal-date">
                  <span className="phone-only">{fmt(d, { weekday: "short" })}</span>
                  {fmt(d, { month: "short", day: "numeric" })}
                </div>
                {list.map((a) => (
                  <div key={a.key} className="chip r-none plan-chip">
                    <span>{a.name} <span className="chip-target">{targetText(a)}</span></span>
                    <span className="chip-buttons">
                      <button type="button" aria-label={`Copy ${a.name}`} title="Copy" onClick={() => setCopying({ kind: "activity", id: String(a.key) })}><CopyIcon /></button>
                      <button type="button" aria-label={`Remove ${a.name}`} title="Remove" onClick={() => setActivities(activities.filter((x) => x.key !== a.key))}>×</button>
                    </span>
                  </div>
                ))}
                <div className="day-buttons">
                  {list.length < MAX_PER_DAY && (
                    <button type="button" className="btn small ghost" onClick={() => { setAdding(d); setDraft(EMPTY_ACTIVITY); setDraftError(null); }}>
                      + Add
                    </button>
                  )}
                  {list.length > 0 && (
                    <button type="button" className="btn small ghost" aria-label={`Copy ${fmt(d)}`} onClick={() => setCopying({ kind: "day", date: d })}>Copy day</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {adding && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add activity">
          <div
            className="card modal stack"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !(e.target instanceof HTMLTextAreaElement)) {
                e.preventDefault();
                saveActivity();
              }
            }}
          >
            <h2>Add activity · {fmtLong(adding)}</h2>
            {draftError && <p className="error">{draftError}</p>}
            <ActivityFields key={adding} types={types} onChange={setDraft} />
            <div className="row end">
              <button type="button" className="btn" onClick={() => setAdding(null)}>Cancel</button>
              <button type="button" className="btn primary" onClick={saveActivity}>Add to plan</button>
            </div>
          </div>
        </div>
      )}

      {copying && <CopyDialog source={copying} items={copyItems} start={start} onCopy={saveCopies} onClose={() => setCopying(null)} />}

      <FormError error={clientError ?? state?.error} />
      <div>
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save sprint"}</button>
      </div>
    </form>
  );
}
