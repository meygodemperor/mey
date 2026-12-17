/**
 * Board view types — client-safe shapes shared by this app's server
 * data fetchers and its client components. No server imports live
 * here: importing a server-data module from a client component drags
 * next/headers into the browser bundle (the mey-new-app convention).
 */

export interface Profile {
  id: string;
  display_name: string;
  role: "trainee" | "coach";
  coach_id: string | null;
}

export interface Programme {
  id: string;
  slug: string;
  title: string;
  blurb: string;
  level: "foundation" | "intermediate" | "advanced";
  sort: number;
  is_starter: boolean;
}

export interface Stage {
  id: string;
  programme_id: string;
  title: string;
  objective: string;
  scenario_slug: string;
  target_score: number;
  sort: number;
}

export interface Skill {
  id: string;
  slug: string;
  title: string;
  blurb: string;
  sort: number;
}

export interface Scenario {
  id: string;
  slug: string;
  title: string;
  kind: "regulation" | "range" | "navigation" | "rescue" | "assessment";
  difficulty: "beginner" | "intermediate" | "advanced";
  blurb: string;
  sort: number;
}

export interface Equipment {
  id: string;
  slug: string;
  name: string;
  kind: "headset" | "controller" | "haptics" | "biometric" | "accessory";
  notes: string;
  sort: number;
}

export interface SessionRow {
  id: string;
  client_session_id: string | null;
  scenario_slug: string;
  skill_id: string | null;
  duration_sec: number | null;
  score: number | null;
  heart_rate_avg: number | null;
  heart_rate_max: number | null;
  attempts: number;
  source: "import" | "manual" | "seed";
  played_at: string;
}

export interface ImportRow {
  id: string;
  file_name: string;
  format: string;
  status: "queued" | "parsing" | "done" | "failed";
  rows_total: number;
  rows_ok: number;
  rows_skipped: number;
  error: string | null;
  created_at: string;
  parsed_at: string | null;
}

export interface AssessmentRow {
  id: string;
  trainee_id: string;
  assessor_id: string | null;
  skill_id: string;
  level: number;
  note: string;
  created_at: string;
}

export interface EnrolmentRow {
  id: string;
  user_id: string;
  programme_id: string;
  current_stage_id: string | null;
}

export interface Catalogue {
  programmes: Programme[];
  stages: Stage[];
  skills: Skill[];
  scenarios: Scenario[];
  scenarioSkills: { scenario_id: string; skill_id: string }[];
  equipment: Equipment[];
}
