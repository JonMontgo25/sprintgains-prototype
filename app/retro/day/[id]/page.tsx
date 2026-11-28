import { notFound } from 'next/navigation';
import { mockDays, mockDayActivities, mockActivities } from '@/lib/mockData';
import RetroFormClient from './RetroFormClient';

export default async function RetroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const day = mockDays.find(d => d.day_id === id);
  
  if (!day) {
    notFound();
  }
  
  const activities = mockDayActivities
    .filter(da => da.day_id === id)
    .sort((a, b) => a.activity_order - b.activity_order)
    .map(da => {
      const activity = mockActivities.find(a => a.activity_id === da.activity_id);
      return { ...da, activity };
    });

  return (
    <RetroFormClient 
      dayId={id} 
      dayDate={day.scheduled_date} 
      activities={activities} 
    />
  );
}
