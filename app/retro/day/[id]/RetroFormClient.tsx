"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import { ResultStatus } from "@/lib/mockData";

type RetroFormClientProps = {
  dayId: string;
  dayDate: string;
  activities: Array<any>;
};

export default function RetroFormClient({ dayId, dayDate, activities }: RetroFormClientProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Day Form State
  const [dayStatus, setDayStatus] = useState<ResultStatus | null>(null);
  const [dayNotes, setDayNotes] = useState("");

  // Activities Form State
  const [activityResults, setActivityResults] = useState<Record<string, { status: ResultStatus | null, notes: string }>>({});

  const handleActivityChange = (activityId: string, field: "status" | "notes", value: any) => {
    setActivityResults(prev => ({
      ...prev,
      [activityId]: {
        ...prev[activityId],
        [field]: value
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API delay
    setTimeout(() => {
      // Typically we'd POST this to a server action
      setIsSubmitting(false);
      router.push(`/days/${dayId}`);
    }, 800);
  };

  const getVariant = (status: string) => {
    if (status === 'success') return 'success';
    if (status === 'partial_success') return 'partial_success';
    return 'failure';
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Day Retro</h1>
        <p className={styles.subtitle}>{new Date(dayDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </header>

      <form onSubmit={handleSubmit}>
        
        {/* Day Overall Result */}
        <section className={styles.formSection}>
          <h2 className={styles.sectionTitle}>Overall Day Summary</h2>
          
          <div className={styles.fieldGroup}>
            <label className={styles.label}>How did today go overall?</label>
            <div className={styles.radioGroup}>
              {['success', 'partial_success', 'failure'].map(status => (
                <label 
                  key={status} 
                  className={styles.radioLabel}
                  data-selected={dayStatus === status}
                  data-variant={getVariant(status)}
                >
                  <input
                    type="radio"
                    name="dayStatus"
                    value={status}
                    className={styles.radioInput}
                    checked={dayStatus === status}
                    onChange={(e) => setDayStatus(e.target.value as ResultStatus)}
                  />
                  {status.replace('_', ' ')}
                </label>
              ))}
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Notes</label>
            <textarea
              className={styles.textarea}
              placeholder="Reflect on your day... what went well, what could be better?"
              value={dayNotes}
              onChange={(e) => setDayNotes(e.target.value)}
            />
          </div>
        </section>

        {/* Activity Level Results */}
        {activities.map((a) => {
          const actId = a.activity_id;
          const currentRes = activityResults[actId] || { status: null, notes: "" };

          return (
            <section key={actId} className={styles.formSection}>
              <h2 className={styles.sectionTitle}>{a.activity?.activity_name}</h2>
              
              <div className={styles.fieldGroup}>
                <label className={styles.label}>Result</label>
                <div className={styles.radioGroup}>
                  {['success', 'partial_success', 'failure'].map(status => (
                    <label 
                      key={status} 
                      className={styles.radioLabel}
                      data-selected={currentRes.status === status}
                      data-variant={getVariant(status)}
                    >
                       <input
                          type="radio"
                          name={`act-${actId}-status`}
                          value={status}
                          className={styles.radioInput}
                          checked={currentRes.status === status}
                          onChange={(e) => handleActivityChange(actId, 'status', e.target.value)}
                        />
                        {status.replace('_', ' ')}
                    </label>
                  ))}
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label}>Effort Notes</label>
                <textarea
                  className={styles.textarea}
                  placeholder={`How did ${a.activity?.activity_name} go?`}
                  value={currentRes.notes}
                  onChange={(e) => handleActivityChange(actId, 'notes', e.target.value)}
                />
              </div>
            </section>
          );
        })}

        <button 
          type="submit" 
          className={styles.submitButton}
          disabled={isSubmitting || !dayStatus}
        >
          {isSubmitting ? "Saving Results..." : "Complete Retro"}
        </button>
      </form>
    </main>
  );
}
