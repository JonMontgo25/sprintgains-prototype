-- SprintGains schema v2 (v0.02)
--
-- Changes from schema v1:
--   * Users sign in with Neon Auth. Credentials live in neon_auth."user";
--     app_user keeps the profile (first and last name) and shares its id.
--     Birthdate and phone are dropped for v0.02 (Requirements, open question 2).
--   * Weeks and days are no longer separate tables. A sprint is always
--     14 days from a Monday, so each activity just carries its scheduled date.
--   * Sprints have any number of goals (sprint_goal).
--   * Activities have a measure (distance or time), a target and a unit.
--   * Results (outcome + notes, max 500 chars) are stored on the activity.
--   * Retro notes are stored one row per note, in three categories.
--   * Effort rating is dropped (out of scope for v0.02).
--
-- Rules enforced by the database:
--   * a sprint starts on a Monday and ends on the Sunday 13 days later
--   * a user has at most one sprint whose retro isn't finished
--   * a day has at most two activities (slot 1 or 2, unique per date)
--   * an activity's date falls inside its sprint
--   * notes are at most 500 characters

CREATE SCHEMA IF NOT EXISTS sprintgains;
SET search_path TO sprintgains;

CREATE TYPE result_status AS ENUM ('success', 'partial_success', 'failure');
CREATE TYPE measure_kind  AS ENUM ('distance', 'time');
CREATE TYPE target_unit   AS ENUM ('mi', 'km', 'min');
CREATE TYPE retro_category AS ENUM ('went_well', 'didnt_go_well', 'do_differently');

CREATE TABLE app_user (
  user_id      uuid PRIMARY KEY,           -- same id as neon_auth."user".id
  email        text NOT NULL UNIQUE,
  firstname    text NOT NULL CHECK (length(trim(firstname)) > 0),
  lastname     text NOT NULL CHECK (length(trim(lastname)) > 0),
  created_date timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activity_type (
  activity_type_id   serial PRIMARY KEY,
  activity_type_name text NOT NULL UNIQUE,
  sort_order         int  NOT NULL
);

INSERT INTO activity_type (activity_type_name, sort_order) VALUES
  ('Running', 1), ('Walking', 2), ('Cycling', 3), ('Swimming', 4),
  ('Strength', 5), ('Stretching/Mobility', 6), ('Other', 7);

CREATE TABLE sprint (
  sprint_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
  sprint_name       text NOT NULL CHECK (length(trim(sprint_name)) > 0),
  start_date        date NOT NULL CHECK (extract(isodow FROM start_date) = 1),
  end_date          date GENERATED ALWAYS AS (start_date + 13) STORED,
  retro_started_at  timestamptz,
  completed_at      timestamptz,             -- set when the retro is finished
  created_date      timestamptz NOT NULL DEFAULT now(),
  last_updated      timestamptz
);
CREATE INDEX idx_sprint_user ON sprint (user_id, start_date DESC);
-- At most one sprint per user whose retro isn't finished.
CREATE UNIQUE INDEX uq_sprint_one_open ON sprint (user_id) WHERE completed_at IS NULL;

CREATE TABLE sprint_goal (
  sprint_goal_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sprint_id      uuid NOT NULL REFERENCES sprint(sprint_id) ON DELETE CASCADE,
  goal_text      text NOT NULL CHECK (length(trim(goal_text)) BETWEEN 1 AND 200),
  goal_order     int  NOT NULL CHECK (goal_order > 0),
  UNIQUE (sprint_id, goal_order)
);

CREATE TABLE activity (
  activity_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sprint_id         uuid NOT NULL REFERENCES sprint(sprint_id) ON DELETE CASCADE,
  scheduled_date    date NOT NULL,
  slot              smallint NOT NULL CHECK (slot IN (1, 2)),   -- max two per day
  activity_name     text NOT NULL CHECK (length(trim(activity_name)) BETWEEN 1 AND 100),
  activity_type_id  int  NOT NULL REFERENCES activity_type(activity_type_id),
  custom_type_label text CHECK (custom_type_label IS NULL OR length(custom_type_label) <= 50),
  measure           measure_kind NOT NULL,
  target_value      numeric(7,2) NOT NULL CHECK (target_value > 0),
  target_unit       target_unit  NOT NULL,
  result            result_status,
  notes             text CHECK (notes IS NULL OR char_length(notes) <= 500),
  result_logged_at  timestamptz,
  created_date      timestamptz NOT NULL DEFAULT clock_timestamp(),
  last_updated      timestamptz,
  UNIQUE (sprint_id, scheduled_date, slot),
  CHECK ((measure = 'time') = (target_unit = 'min'))
);
CREATE INDEX idx_activity_sprint_date ON activity (sprint_id, scheduled_date);

-- An activity's date must fall inside its sprint.
CREATE FUNCTION activity_date_in_sprint() RETURNS trigger AS $$
DECLARE s date;
BEGIN
  SELECT start_date INTO s FROM sprintgains.sprint WHERE sprint_id = NEW.sprint_id;
  IF NEW.scheduled_date < s OR NEW.scheduled_date > s + 13 THEN
    RAISE EXCEPTION 'Activity date % is outside its sprint', NEW.scheduled_date;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_activity_date_in_sprint
  BEFORE INSERT OR UPDATE OF scheduled_date, sprint_id ON activity
  FOR EACH ROW EXECUTE FUNCTION activity_date_in_sprint();

CREATE TABLE retro_note (
  retro_note_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sprint_id     uuid NOT NULL REFERENCES sprint(sprint_id) ON DELETE CASCADE,
  category      retro_category NOT NULL,
  note_text     text NOT NULL CHECK (length(trim(note_text)) BETWEEN 1 AND 500),
  created_date  timestamptz NOT NULL DEFAULT clock_timestamp(),
  last_updated  timestamptz
);
CREATE INDEX idx_retro_note_sprint ON retro_note (sprint_id, category, created_date);

-- Neon only (neon_auth exists once Neon Auth is enabled on the branch):
-- ALTER TABLE sprintgains.app_user ADD CONSTRAINT app_user_auth_fk
--   FOREIGN KEY (user_id) REFERENCES neon_auth."user"(id) ON DELETE CASCADE;
