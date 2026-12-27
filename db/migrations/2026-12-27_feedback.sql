-- User feedback, one row per submission. Run once, after db/schema_v2.sql.
--
-- Users only ever insert rows (status 'new'). The owner works through them
-- by changing status; status_changed_at records when that last happened.

BEGIN;

CREATE TYPE sprintgains.feedback_status AS ENUM ('new', 'in_progress', 'complete', 'cancelled');

CREATE TABLE sprintgains.feedback (
  feedback_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES sprintgains.app_user(user_id) ON DELETE CASCADE,
  message           text NOT NULL CHECK (length(trim(message)) > 0 AND char_length(message) <= 2000),
  status            sprintgains.feedback_status NOT NULL DEFAULT 'new',
  status_changed_at timestamptz,               -- null until the status is first changed
  created_date      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_feedback_created ON sprintgains.feedback (created_date DESC);
CREATE INDEX idx_feedback_user ON sprintgains.feedback (user_id, created_date DESC);

COMMIT;
