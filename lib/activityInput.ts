// Validation for an activity's planned details, shared by the planner and
// the edit form. Runs on the server; the browser forms mirror the rules.

export type ActivityInput = {
  name: string;
  typeId: number;
  customType: string | null;
  measure: "distance" | "time";
  value: number;
  unit: "mi" | "km" | "min";
};

export type RawActivity = {
  name?: unknown;
  typeId?: unknown;
  customType?: unknown;
  measure?: unknown;
  value?: unknown;
  unit?: unknown;
};

export function parseActivity(raw: RawActivity, types: { activity_type_id: number; activity_type_name: string }[]): ActivityInput | string {
  const name = String(raw.name ?? "").trim();
  if (!name) return "Give the activity a name.";
  if (name.length > 100) return "Activity names can be at most 100 characters.";

  const typeId = Number(raw.typeId);
  const type = types.find((t) => t.activity_type_id === typeId);
  if (!type) return "Choose an activity type.";

  let customType: string | null = null;
  if (type.activity_type_name === "Other") {
    customType = String(raw.customType ?? "").trim() || null;
    if (customType && customType.length > 50) return "Your own type label can be at most 50 characters.";
  }

  const measure = raw.measure;
  if (measure !== "distance" && measure !== "time") return "Choose Distance or Time.";

  const unit = measure === "time" ? "min" : raw.unit;
  if (unit !== "mi" && unit !== "km" && unit !== "min") return "Choose miles or km.";

  const value = Number(raw.value);
  if (!Number.isFinite(value) || value <= 0) return "Enter a target greater than zero.";
  if (value >= 100000) return "That target is too large.";

  return { name, typeId, customType, measure, value: Math.round(value * 100) / 100, unit };
}

export function fromForm(fd: FormData): RawActivity {
  return {
    name: fd.get("name"),
    typeId: fd.get("typeId"),
    customType: fd.get("customType"),
    measure: fd.get("measure"),
    value: fd.get("value"),
    unit: fd.get("unit"),
  };
}
