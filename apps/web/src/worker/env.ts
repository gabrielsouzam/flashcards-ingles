export type AppEnv = {
  /**
   * `DEV_EMAIL` vem do .dev.vars e só existe em desenvolvimento. O `Omit` é porque o
   * `wrangler types` o declara como obrigatório quando o arquivo existe.
   */
  Bindings: Omit<Env, 'DEV_EMAIL'> & { DEV_EMAIL?: string };
  Variables: { userId: number };
};
