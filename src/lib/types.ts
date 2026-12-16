export type Difficulty = "Easy" | "Medium" | "Hard";
export type Grade = 1 | 2 | 3 | 4;
export type Problem = { slug: string; title: string; topic: string; difficulty: Difficulty };
export type Summary = Problem & {
  solved: boolean;
  due: string | null; // YYYY-MM-DD, New York
  lastAttempt: string | null; // ISO timestamp
  firstSavedAt: string | null; // ISO timestamp of the first saved solution
  bestId: string | null;
  versions: number;
  attempts: number;
};
export type Dashboard = {
  problems: Summary[]; // only tracked problems
  activity: Record<string, number>; // day -> rating count
  today: string;
};
export type Solution = {
  id: string; createdAt: string; code: string; language: string; notes: string;
};
export type Detail = Summary & {
  history: { revision: number; createdAt: string; grade: Grade; solutionId: string | null }[];
  solutions: Solution[]; // newest first
  previews: Record<Grade, string>; // YYYY-MM-DD
  revision: number;
};
export type Update = {
  revision: number;
  solutionId?: string;
  solution?: Pick<Solution, "code" | "language" | "notes">;
  grade?: Grade;
  bestId?: string | null;
  /** Attempt PK revision to remove; FSRS card/due are rebuilt from what remains. */
  deleteAttemptRevision?: number;
};
