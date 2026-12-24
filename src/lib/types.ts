export type Difficulty = "Easy" | "Medium" | "Hard";
export type Grade = 1 | 2 | 3 | 4;
export type ReviewMode = "mental" | "full_code";
export type CardStatus = "active" | "suspended" | "archived";
export type StudySettings = {
  desiredRetention: number;
  reviewOnlyThreshold: number;
  curriculum: "sprint" | "standard";
};
export type SettingsChange = StudySettings | { reviewOnly: boolean; today: string };
export type Problem = { slug: string; title: string; topic: string; difficulty: Difficulty };
export type Summary = Problem & {
  imported: boolean;
  status: CardStatus;
  lapses: number;
  lastMode: ReviewMode | null;
  solved: boolean;
  due: string | null; // YYYY-MM-DD, New York
  lastAttempt: string | null; // ISO timestamp
  firstAttempt?: string | null; // First rating, independent of subsequent reviews
  firstSavedAt: string | null; // ISO timestamp of the first saved solution
  bestId: string | null;
  versions: number;
  attempts: number;
};
export type Dashboard = {
  coldMediums: { total: number; passed: number };
  settings: StudySettings;
  reviewOnly: boolean;
  problems: Summary[]; // only tracked problems
  activity: Record<string, number>; // day -> rating count
  today: string;
};
export type Solution = {
  id: string; createdAt: string; code: string; language: string; notes: string;
  durationSeconds: number | null;
};
export type Detail = Summary & {
  history: {
    revision: number; createdAt: string; grade: Grade; solutionId: string | null;
    mode: ReviewMode | null; durationSeconds: number | null;
  }[];
  solutions: Solution[]; // newest first
  previews: Record<Grade, string>; // YYYY-MM-DD
  revision: number;
};
export type Update = {
  revision: number;
  status?: CardStatus;
  mode?: "full_code";
  durationSeconds?: number;
  isUnseen?: boolean;
  optimal?: boolean;
  solutionId?: string;
  /** Update this saved solution in place, preserving its date, pin and attempt links. */
  editSolutionId?: string;
  solution?: Pick<Solution, "code" | "language" | "notes">;
  grade?: Grade;
  bestId?: string | null;
  /** Attempt PK revision to remove; FSRS card/due are rebuilt from what remains. */
  deleteAttemptRevision?: number;
  deleteSolutionId?: string;
};
