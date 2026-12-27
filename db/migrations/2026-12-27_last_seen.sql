-- When each user last opened the app, for the admin dashboard's "active"
-- counts. Run once, after db/schema_v2.sql and before deploying the code
-- that reads it. The app refreshes it at most every 15 minutes per user.

BEGIN;

ALTER TABLE sprintgains.app_user ADD COLUMN last_seen_at timestamptz;

-- Start existing users from the latest thing we know they did.
UPDATE sprintgains.app_user u SET last_seen_at = greatest(
  u.created_date,
  (SELECT max(greatest(s.created_date, s.completed_at)) FROM sprintgains.sprint s WHERE s.user_id = u.user_id),
  (SELECT max(a.result_logged_at) FROM sprintgains.activity a JOIN sprintgains.sprint s USING (sprint_id) WHERE s.user_id = u.user_id)
);

ALTER TABLE sprintgains.app_user ALTER COLUMN last_seen_at SET DEFAULT now();
ALTER TABLE sprintgains.app_user ALTER COLUMN last_seen_at SET NOT NULL;

COMMIT;
