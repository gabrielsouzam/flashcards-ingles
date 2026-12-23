import { z } from 'zod';

export const ApiErrorSchema = z.object({ message: z.string() });
export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;

export const SessionSchema = z.object({ name: z.string().min(1) });
export type Session = z.infer<typeof SessionSchema>;
