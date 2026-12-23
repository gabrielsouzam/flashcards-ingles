export type AppEnv = {
  /** `DEV_EMAIL` vem do .dev.vars e só existe em desenvolvimento. */
  Bindings: Env & { DEV_EMAIL?: string };
  Variables: { userId: number };
};
