import Link from 'next/link';
import styles from './page.module.css';
import { mockUser, mockSprints, mockActivities } from '@/lib/mockData';

export default function Home() {
  const activeSprint = mockSprints.find(s => s.status === 'in_progress');
  const upcomingActivitiesCount = mockActivities.length; // Summary statistic
  
  // Format dates securely for server-side render
  const today = new Date('2026-03-15T12:00:00Z');
  const todayDate = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.greeting}>
            Ready to crush it, <span className="text-gradient">{mockUser.firstname}</span>?
          </h1>
          <p className={styles.subtitle}>Here is an overview of your current progress.</p>
        </div>
        <div className={styles.date}>{todayDate}</div>
      </header>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Active Sprint</div>
          <div className={styles.statValue}>{activeSprint ? "1" : "0"}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Activities Configured</div>
          <div className={styles.statValue}>{upcomingActivitiesCount}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Current Streak</div>
          <div className={styles.statValue}>12 Days</div>
        </div>
      </div>

      <section>
        <h2 className={styles.sectionTitle}>Active Sprint</h2>
        <div className={styles.sprintGrid}>
          {activeSprint ? (
            <Link href={`/sprints/${activeSprint.sprint_id}`} className={styles.sprintCard}>
              <div className={styles.sprintHeader}>
                <h3 className={styles.sprintTitle}>{activeSprint.sprint_name}</h3>
                <span className={styles.statusBadge}>{activeSprint.status.replace('_', ' ')}</span>
              </div>
              <p className={styles.sprintGoal}>{activeSprint.sprint_goal}</p>
              
              <div className={styles.sprintMeta}>
                <span>Starts: {new Date(activeSprint.sprint_start_date).toLocaleDateString('en-US')}</span>
                <span>Ends: {new Date(activeSprint.sprint_end_date).toLocaleDateString('en-US')}</span>
              </div>
            </Link>
          ) : (
             <div className={styles.statCard}>No active sprint found. Enjoy your break!</div>
          )}
        </div>
      </section>
    </main>
  );
}
