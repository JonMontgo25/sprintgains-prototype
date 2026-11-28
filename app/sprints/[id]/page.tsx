import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from './page.module.css';
import { 
  mockSprints, 
  mockSprintWeeks, 
  mockWeeks, 
  mockWeekDays, 
  mockDays, 
  mockDayActivities 
} from '@/lib/mockData';

export default async function SprintDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const sprint = mockSprints.find(s => s.sprint_id === id);
  if (!sprint) {
    notFound();
  }

  // Get weeks for this sprint
  const sprintWeeks = mockSprintWeeks
    .filter(sw => sw.sprint_id === id)
    .sort((a, b) => a.week_order - b.week_order);

  // Map out the hierarchy
  const hierarchy = sprintWeeks.map(sw => {
    const week = mockWeeks.find(w => w.week_id === sw.week_id);
    const wDays = mockWeekDays
      .filter(wd => wd.week_id === sw.week_id)
      .sort((a, b) => a.day_order - b.day_order);

    const mappedDays = wDays.map(wd => {
      const day = mockDays.find(d => d.day_id === wd.day_id);
      const activitiesCount = mockDayActivities.filter(da => da.day_id === wd.day_id).length;
      return { ...wd, day, activitiesCount };
    });

    return { ...sw, week, days: mappedDays };
  });

  return (
    <main className={styles.container}>
      <Link href="/" className={styles.backLink}>
        &larr; Back to Dashboard
      </Link>

      <header className={styles.header}>
        <h1 className={styles.title}>{sprint.sprint_name}</h1>
        <p className={styles.goal}><strong>Goal:</strong> {sprint.sprint_goal}</p>
      </header>

      {hierarchy.map((hw) => (
        <section key={hw.week_id} className={styles.weekSection}>
          <div className={styles.weekHeader}>
            <div className={styles.weekNumber}>{hw.week_order}</div>
            <h2 className={styles.weekTitle}>Week {hw.week_order}</h2>
          </div>

          <div className={styles.daysGrid}>
             {hw.days.map((hd) => (
                <Link key={hd.day_id} href={`/days/${hd.day_id}`} className={styles.dayCard}>
                  <div className={styles.dayDate}>
                    Day {hd.day_order} · {hd.day ? new Date(hd.day.scheduled_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Unknown'}
                  </div>
                  <div className={styles.dayMeta}>
                    {hd.activitiesCount} Activities Scheduled
                  </div>
                  {hd.activitiesCount > 0 && (
                     <span className={styles.activityBadge}>Actions Logged</span>
                  )}
                </Link>
             ))}
          </div>
        </section>
      ))}

    </main>
  );
}
