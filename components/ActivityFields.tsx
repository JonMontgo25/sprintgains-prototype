"use client";

import { useState } from "react";
import type { ActivityType } from "@/lib/data";

export type ActivityValues = {
  name: string;
  typeId: string;
  customType: string;
  measure: "distance" | "time";
  value: string;
  unit: "mi" | "km" | "min";
};

export const EMPTY_ACTIVITY: ActivityValues = { name: "", typeId: "", customType: "", measure: "distance", value: "", unit: "mi" };

/**
 * The fields that describe a planned activity. Works either as plain form
 * fields (uncontrolled, posted by a server action form) or controlled via
 * `onChange` (used by the sprint planner).
 */
export function ActivityFields({
  types,
  initial = EMPTY_ACTIVITY,
  onChange,
}: {
  types: ActivityType[];
  initial?: ActivityValues;
  onChange?: (v: ActivityValues) => void;
}) {
  const [v, setV] = useState<ActivityValues>(initial);
  const set = (patch: Partial<ActivityValues>) => {
    const next = { ...v, ...patch };
    if (patch.measure === "time") next.unit = "min";
    if (patch.measure === "distance" && next.unit === "min") next.unit = "mi";
    setV(next);
    onChange?.(next);
  };
  const isOther = types.find((t) => String(t.activity_type_id) === v.typeId)?.activity_type_name === "Other";

  return (
    <div className="activity-fields">
      <label>
        Name
        <input name="name" required maxLength={100} placeholder="e.g. Tempo Run" value={v.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label>
        Type
        <select name="typeId" required value={v.typeId} onChange={(e) => set({ typeId: e.target.value })}>
          <option value="" disabled>
            Choose a type
          </option>
          {types.map((t) => (
            <option key={t.activity_type_id} value={t.activity_type_id}>
              {t.activity_type_name}
            </option>
          ))}
        </select>
      </label>
      {isOther && (
        <label>
          Your type
          <input name="customType" maxLength={50} placeholder="e.g. Rowing" value={v.customType} onChange={(e) => set({ customType: e.target.value })} />
        </label>
      )}
      <fieldset className="inline">
        <legend>Measure</legend>
        <label className="radio">
          <input type="radio" name="measure" value="distance" checked={v.measure === "distance"} onChange={() => set({ measure: "distance" })} /> Distance
        </label>
        <label className="radio">
          <input type="radio" name="measure" value="time" checked={v.measure === "time"} onChange={() => set({ measure: "time" })} /> Time
        </label>
      </fieldset>
      <div className="row target">
        <label>
          Target
          <input name="value" type="number" required min="0.01" step="0.01" inputMode="decimal" value={v.value} onChange={(e) => set({ value: e.target.value })} />
        </label>
        {v.measure === "distance" ? (
          <label>
            Unit
            <select name="unit" value={v.unit} onChange={(e) => set({ unit: e.target.value as ActivityValues["unit"] })}>
              <option value="mi">miles</option>
              <option value="km">km</option>
            </select>
          </label>
        ) : (
          <label>
            Unit
            <input type="hidden" name="unit" value="min" />
            <span className="unit-fixed">minutes</span>
          </label>
        )}
      </div>
    </div>
  );
}
