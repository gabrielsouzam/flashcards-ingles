export const HABIT_KINDS = ['video', 'podcast'] as const;
export type HabitKind = (typeof HABIT_KINDS)[number];
