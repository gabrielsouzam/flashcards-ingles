import { BackupSchema } from './schemas/backup';
import type { Backup } from './schemas/backup';

/** Lê o arquivo de backup; `null` se ele não for um. */
export function parseBackup(text: string): Backup | null {
  try {
    return BackupSchema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}
