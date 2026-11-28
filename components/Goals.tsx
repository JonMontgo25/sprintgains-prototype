import { Goal } from "@/lib/data";

export function Goals({ goals, compact = false }: { goals: Goal[]; compact?: boolean }) {
  return (
    <section className={`goals${compact ? " compact" : ""}`}>
      <h2>Sprint goals</h2>
      <ul>
        {goals.map((g) => (
          <li key={g.sprint_goal_id}>{g.goal_text}</li>
        ))}
      </ul>
    </section>
  );
}
