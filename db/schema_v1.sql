-- DROP SCHEMA "Sprint Gains";

CREATE SCHEMA "Sprint Gains" AUTHORIZATION neondb_owner;

-- DROP TYPE "Sprint Gains"."result_status_enum";

CREATE TYPE "Sprint Gains"."result_status_enum" AS ENUM (
	'success',
	'partial_success',
	'failure');

-- DROP SEQUENCE "Sprint Gains".activity_type_activity_type_id_seq;

CREATE SEQUENCE "Sprint Gains".activity_type_activity_type_id_seq
	INCREMENT BY 1
	MINVALUE 1
	MAXVALUE 2147483647
	START 1
	CACHE 1
	NO CYCLE;-- "Sprint Gains".activity_type definition

-- Drop table

-- DROP TABLE "Sprint Gains".activity_type;

CREATE TABLE "Sprint Gains".activity_type (
	activity_type_id serial4 NOT NULL,
	activity_type_name text NOT NULL,
	is_user_defined bool DEFAULT false NULL,
	CONSTRAINT activity_type_activity_type_name_key UNIQUE (activity_type_name),
	CONSTRAINT activity_type_pkey PRIMARY KEY (activity_type_id)
);


-- "Sprint Gains".app_user definition

-- Drop table

-- DROP TABLE "Sprint Gains".app_user;

CREATE TABLE "Sprint Gains".app_user (
	user_id uuid DEFAULT gen_random_uuid() NOT NULL,
	email text NOT NULL,
	firstname text NOT NULL,
	lastname text NOT NULL,
	birthdate date NOT NULL,
	"password" text NOT NULL,
	phone text NOT NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NULL,
	last_login timestamptz NULL,
	CONSTRAINT app_user_birthdate_check CHECK ((birthdate < CURRENT_DATE)),
	CONSTRAINT app_user_email_key UNIQUE (email),
	CONSTRAINT app_user_pkey PRIMARY KEY (user_id)
);


-- "Sprint Gains".activity definition

-- Drop table

-- DROP TABLE "Sprint Gains".activity;

CREATE TABLE "Sprint Gains".activity (
	activity_id uuid DEFAULT gen_random_uuid() NOT NULL,
	activity_name text NOT NULL,
	activity_effort int4 NULL,
	created_by uuid NOT NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	is_deleted bool DEFAULT false NULL,
	activity_type_id int4 NULL,
	custom_type_label text NULL,
	CONSTRAINT activity_activity_effort_check CHECK (((activity_effort >= 1) AND (activity_effort <= 10))),
	CONSTRAINT activity_pkey PRIMARY KEY (activity_id),
	CONSTRAINT activity_activity_type_id_fkey FOREIGN KEY (activity_type_id) REFERENCES "Sprint Gains".activity_type(activity_type_id),
	CONSTRAINT activity_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT activity_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);
CREATE INDEX idx_activity_created_by ON "Sprint Gains".activity USING btree (created_by);


-- "Sprint Gains"."day" definition

-- Drop table

-- DROP TABLE "Sprint Gains"."day";

CREATE TABLE "Sprint Gains"."day" (
	day_id uuid DEFAULT gen_random_uuid() NOT NULL,
	scheduled_date date NULL,
	created_by uuid NOT NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	is_deleted bool DEFAULT false NULL,
	CONSTRAINT day_pkey PRIMARY KEY (day_id),
	CONSTRAINT day_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT day_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);
CREATE INDEX idx_day_created_by ON "Sprint Gains".day USING btree (created_by);


-- "Sprint Gains".day_activity definition

-- Drop table

-- DROP TABLE "Sprint Gains".day_activity;

CREATE TABLE "Sprint Gains".day_activity (
	day_activity_id uuid DEFAULT gen_random_uuid() NOT NULL,
	day_id uuid NOT NULL,
	activity_id uuid NOT NULL,
	activity_order int4 NOT NULL,
	CONSTRAINT day_activity_activity_order_check CHECK ((activity_order > 0)),
	CONSTRAINT day_activity_day_id_activity_id_key UNIQUE (day_id, activity_id),
	CONSTRAINT day_activity_day_id_activity_order_key UNIQUE (day_id, activity_order),
	CONSTRAINT day_activity_pkey PRIMARY KEY (day_activity_id),
	CONSTRAINT day_activity_activity_id_fkey FOREIGN KEY (activity_id) REFERENCES "Sprint Gains".activity(activity_id),
	CONSTRAINT day_activity_day_id_fkey FOREIGN KEY (day_id) REFERENCES "Sprint Gains"."day"(day_id)
);
CREATE INDEX idx_day_activity_activity ON "Sprint Gains".day_activity USING btree (activity_id);
CREATE INDEX idx_day_activity_day ON "Sprint Gains".day_activity USING btree (day_id);


-- "Sprint Gains".day_results definition

-- Drop table

-- DROP TABLE "Sprint Gains".day_results;

CREATE TABLE "Sprint Gains".day_results (
	day_results_id uuid DEFAULT gen_random_uuid() NOT NULL,
	day_id uuid NOT NULL,
	day_notes text NULL,
	day_result_status "Sprint Gains"."result_status_enum" NULL,
	created_by uuid NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	CONSTRAINT day_results_pkey PRIMARY KEY (day_results_id),
	CONSTRAINT day_results_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT day_results_day_id_fkey FOREIGN KEY (day_id) REFERENCES "Sprint Gains"."day"(day_id),
	CONSTRAINT day_results_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);


-- "Sprint Gains".sprint definition

-- Drop table

-- DROP TABLE "Sprint Gains".sprint;

CREATE TABLE "Sprint Gains".sprint (
	sprint_id uuid DEFAULT gen_random_uuid() NOT NULL,
	sprint_name text NOT NULL,
	sprint_goal text NOT NULL,
	sprint_start_date timestamptz NOT NULL,
	sprint_end_date timestamptz NOT NULL,
	created_by uuid NOT NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	is_deleted bool DEFAULT false NULL,
	status text DEFAULT 'not_started'::text NULL,
	CONSTRAINT sprint_check CHECK ((sprint_end_date > sprint_start_date)),
	CONSTRAINT sprint_pkey PRIMARY KEY (sprint_id),
	CONSTRAINT sprint_status_check CHECK ((status = ANY (ARRAY['not_started'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text, 'archived'::text]))),
	CONSTRAINT sprint_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT sprint_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);
CREATE INDEX idx_sprint_created_by ON "Sprint Gains".sprint USING btree (created_by);


-- "Sprint Gains".sprint_results definition

-- Drop table

-- DROP TABLE "Sprint Gains".sprint_results;

CREATE TABLE "Sprint Gains".sprint_results (
	sprint_results_id uuid DEFAULT gen_random_uuid() NOT NULL,
	sprint_id uuid NOT NULL,
	notes_good text NULL,
	notes_bad text NULL,
	notes_next text NULL,
	created_by uuid NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	CONSTRAINT sprint_results_pkey PRIMARY KEY (sprint_results_id),
	CONSTRAINT sprint_results_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT sprint_results_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT sprint_results_sprint_id_fkey FOREIGN KEY (sprint_id) REFERENCES "Sprint Gains".sprint(sprint_id)
);


-- "Sprint Gains".week definition

-- Drop table

-- DROP TABLE "Sprint Gains".week;

CREATE TABLE "Sprint Gains".week (
	week_id uuid DEFAULT gen_random_uuid() NOT NULL,
	created_by uuid NOT NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	is_deleted bool DEFAULT false NULL,
	CONSTRAINT week_pkey PRIMARY KEY (week_id),
	CONSTRAINT week_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT week_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);
CREATE INDEX idx_week_created_by ON "Sprint Gains".week USING btree (created_by);


-- "Sprint Gains".week_day definition

-- Drop table

-- DROP TABLE "Sprint Gains".week_day;

CREATE TABLE "Sprint Gains".week_day (
	week_day_id uuid DEFAULT gen_random_uuid() NOT NULL,
	week_id uuid NOT NULL,
	day_id uuid NOT NULL,
	day_order int4 NOT NULL,
	CONSTRAINT week_day_day_order_check CHECK ((day_order > 0)),
	CONSTRAINT week_day_pkey PRIMARY KEY (week_day_id),
	CONSTRAINT week_day_week_id_day_id_key UNIQUE (week_id, day_id),
	CONSTRAINT week_day_week_id_day_order_key UNIQUE (week_id, day_order),
	CONSTRAINT week_day_day_id_fkey FOREIGN KEY (day_id) REFERENCES "Sprint Gains"."day"(day_id),
	CONSTRAINT week_day_week_id_fkey FOREIGN KEY (week_id) REFERENCES "Sprint Gains".week(week_id)
);
CREATE INDEX idx_week_day_day ON "Sprint Gains".week_day USING btree (day_id);
CREATE INDEX idx_week_day_week ON "Sprint Gains".week_day USING btree (week_id);


-- "Sprint Gains".activity_results definition

-- Drop table

-- DROP TABLE "Sprint Gains".activity_results;

CREATE TABLE "Sprint Gains".activity_results (
	activity_result_id uuid DEFAULT gen_random_uuid() NOT NULL,
	activity_id uuid NOT NULL,
	day_results_id uuid NOT NULL,
	activity_notes text NULL,
	result_status "Sprint Gains"."result_status_enum" NOT NULL,
	created_by uuid NULL,
	created_date timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	last_updated timestamptz NULL,
	last_updated_by uuid NULL,
	CONSTRAINT activity_results_pkey PRIMARY KEY (activity_result_id),
	CONSTRAINT activity_results_activity_id_fkey FOREIGN KEY (activity_id) REFERENCES "Sprint Gains".activity(activity_id),
	CONSTRAINT activity_results_created_by_fkey FOREIGN KEY (created_by) REFERENCES "Sprint Gains".app_user(user_id),
	CONSTRAINT activity_results_day_results_id_fkey FOREIGN KEY (day_results_id) REFERENCES "Sprint Gains".day_results(day_results_id),
	CONSTRAINT activity_results_last_updated_by_fkey FOREIGN KEY (last_updated_by) REFERENCES "Sprint Gains".app_user(user_id)
);


-- "Sprint Gains".sprint_week definition

-- Drop table

-- DROP TABLE "Sprint Gains".sprint_week;

CREATE TABLE "Sprint Gains".sprint_week (
	sprint_week_id uuid DEFAULT gen_random_uuid() NOT NULL,
	sprint_id uuid NOT NULL,
	week_id uuid NOT NULL,
	week_order int4 NOT NULL,
	CONSTRAINT sprint_week_pkey PRIMARY KEY (sprint_week_id),
	CONSTRAINT sprint_week_sprint_id_week_id_key UNIQUE (sprint_id, week_id),
	CONSTRAINT sprint_week_sprint_id_week_order_key UNIQUE (sprint_id, week_order),
	CONSTRAINT sprint_week_week_order_check CHECK ((week_order > 0)),
	CONSTRAINT sprint_week_sprint_id_fkey FOREIGN KEY (sprint_id) REFERENCES "Sprint Gains".sprint(sprint_id),
	CONSTRAINT sprint_week_week_id_fkey FOREIGN KEY (week_id) REFERENCES "Sprint Gains".week(week_id)
);
CREATE INDEX idx_sprint_week_sprint ON "Sprint Gains".sprint_week USING btree (sprint_id);
CREATE INDEX idx_sprint_week_week ON "Sprint Gains".sprint_week USING btree (week_id);