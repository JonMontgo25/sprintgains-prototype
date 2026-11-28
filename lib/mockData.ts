export type ResultStatus = 'success' | 'partial_success' | 'failure';

export interface AppUser {
  user_id: string;
  email: string;
  firstname: string;
  lastname: string;
}

export interface ActivityType {
  activity_type_id: number;
  activity_type_name: string;
  is_user_defined: boolean;
}

export interface Activity {
  activity_id: string;
  activity_name: string;
  activity_effort: number; // 1-10
  activity_type_id: number;
}

export interface Sprint {
  sprint_id: string;
  sprint_name: string;
  sprint_goal: string;
  sprint_start_date: string;
  sprint_end_date: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'cancelled';
}

export interface Week {
  week_id: string;
}

export interface SprintWeek {
  sprint_id: string;
  week_id: string;
  week_order: number;
}

export interface Day {
  day_id: string;
  scheduled_date: string;
}

export interface WeekDay {
  week_id: string;
  day_id: string;
  day_order: number;
}

export interface DayActivity {
  day_id: string;
  activity_id: string;
  activity_order: number;
}

export interface SprintResult {
  sprint_id: string;
  notes_good: string;
  notes_bad: string;
  notes_next: string;
}

export interface DayResult {
  day_id: string;
  day_notes: string;
  day_result_status: ResultStatus | null;
}

export interface ActivityResult {
  activity_id: string;
  day_id: string;
  activity_notes: string;
  result_status: ResultStatus;
}

// Mock Database State
export const mockUser: AppUser = {
  user_id: "user-1",
  email: "jon@sprintgains.com",
  firstname: "Jon",
  lastname: "Montgomery"
};

export const mockActivityTypes: ActivityType[] = [
  { activity_type_id: 1, activity_type_name: "Strength Training", is_user_defined: false },
  { activity_type_id: 2, activity_type_name: "Cardio", is_user_defined: false },
  { activity_type_id: 3, activity_type_name: "Focus Work", is_user_defined: false },
  { activity_type_id: 4, activity_type_name: "Recovery", is_user_defined: false }
];

export const mockActivities: Activity[] = [
  { activity_id: "act-1", activity_name: "Deadlifts 5x5", activity_effort: 8, activity_type_id: 1 },
  { activity_id: "act-2", activity_name: "10k Run", activity_effort: 9, activity_type_id: 2 },
  { activity_id: "act-3", activity_name: "Deep Work Block (2h)", activity_effort: 6, activity_type_id: 3 },
  { activity_id: "act-4", activity_name: "Stretching/Yoga", activity_effort: 3, activity_type_id: 4 },
  { activity_id: "act-5", activity_name: "Read 20 pages", activity_effort: 2, activity_type_id: 3 },
];

export const mockSprints: Sprint[] = [
  {
    sprint_id: "sprint-1",
    sprint_name: "Q1 Fitness Blitz",
    sprint_goal: "Increase deadlift PR and run sub-50min 10k",
    sprint_start_date: "2026-03-01T00:00:00Z",
    sprint_end_date: "2026-03-28T00:00:00Z",
    status: "in_progress"
  }
];

export const mockWeeks: Week[] = [
  { week_id: "week-1" },
  { week_id: "week-2" }
];

export const mockSprintWeeks: SprintWeek[] = [
  { sprint_id: "sprint-1", week_id: "week-1", week_order: 1 },
  { sprint_id: "sprint-1", week_id: "week-2", week_order: 2 }
];

export const mockDays: Day[] = [
  { day_id: "day-1", scheduled_date: "2026-03-01" },
  { day_id: "day-2", scheduled_date: "2026-03-02" },
  { day_id: "day-3", scheduled_date: "2026-03-03" },
  { day_id: "day-4", scheduled_date: "2026-03-04" },
  { day_id: "day-5", scheduled_date: "2026-03-05" },
];

export const mockWeekDays: WeekDay[] = [
  { week_id: "week-1", day_id: "day-1", day_order: 1 },
  { week_id: "week-1", day_id: "day-2", day_order: 2 },
  { week_id: "week-1", day_id: "day-3", day_order: 3 },
  { week_id: "week-1", day_id: "day-4", day_order: 4 },
  { week_id: "week-1", day_id: "day-5", day_order: 5 },
];

export const mockDayActivities: DayActivity[] = [
  { day_id: "day-1", activity_id: "act-1", activity_order: 1 },
  { day_id: "day-1", activity_id: "act-3", activity_order: 2 },
  { day_id: "day-2", activity_id: "act-2", activity_order: 1 },
  { day_id: "day-2", activity_id: "act-5", activity_order: 2 },
];

export const mockDayResults: DayResult[] = [
  { day_id: "day-1", day_notes: "Felt great on the deadlifts. Deep work was solid.", day_result_status: "success" }
];

export const mockActivityResults: ActivityResult[] = [
  { activity_id: "act-1", day_id: "day-1", activity_notes: "Hit 315lbs easily.", result_status: "success" },
  { activity_id: "act-3", day_id: "day-1", activity_notes: "Got distracted during the last 30 minutes.", result_status: "partial_success" },
];
