import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from './page.module.css';
import { 
  mockDays, 
  mockDayActivities, 
  mockActivities,
  mockActivityTypes
} from '@/lib/mockData';

export default async function DayDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const day = mockDays.find(d => d.day_id === id);
  if (!day) {
    notFound();
  }

  // Get activities ordered
  const dayAcitvities = mockDayActivities
    .filter(da => da.day_id === id)
    .sort((a, b) => a.activity_order - b.activity_order);

  const activitiesList = dayAcitvities.map(da => {
    const activity = mockActivities.find(a => a.activity_id === da.activity_id);
    const activityType = activity ? mockActivityTypes.find(at => at.activity_type_id === activity.activity_type_id) : null;
    return { ...da, activity, activityType };
  });

  return (
    <main className={styles.container}>
      {/* We don't have Sprint ID in this simple route, so link back to Dashboard */}
      <Link href="/" className={styles.backLink}>
        &larr; Back to Dashboard
      </Link>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Day Details</h1>
          <p className={styles.subtitle}>{new Date(day.scheduled_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        
        {activitiesList.length > 0 && (
           <Link href={`/retro/day/${id}`} className={styles.retroButton}>
             Log Results
           </Link>
        )}
      </header>

      <div className={styles.activitiesList}>
        {activitiesList.map((item) => (
           <div key={`${item.day_id}-${item.activity_id}`} className={styles.activityCard}>
             <div className={styles.activityInfo}>
               <div className={styles.activityName}>{item.activity?.activity_name || 'Unknown Activity'}</div>
               <div className={styles.activityType}>{item.activityType?.activity_type_name || 'Generic'}</div>
             </div>
             <div className={styles.effortBadge}>
               <span className={styles.effortLabel}>Effort</span>
               {item.activity?.activity_effort}/10
             </div>
           </div>
        ))}

        {activitiesList.length === 0 && (
          <div className={styles.subtitle}>No activities scheduled for this day.</div>
        )}
      </div>

    </main>
  );
}
