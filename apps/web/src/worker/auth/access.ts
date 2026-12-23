import { jwtVerify } from 'jose';
import type { JWTVerifyGetKey } from 'jose';

export type AccessConfig = { issuer: string; keysUrl: string; audience: string };

/**
 * Devolve null se a configuração estiver incompleta: o jose não confere `aud` nem `iss` quando
 * recebe undefined, então sem configuração nenhum token pode ser aceito.
 */
export function buildAccessConfig(
  teamDomain: string | undefined,
  audience: string | undefined,
): AccessConfig | null {
  const host = teamDomain
    ?.trim()
    .toLowerCase()
    .replace(/^https:\/\//, '')
    .replace(/\/+$/, '');
  const trimmedAudience = audience?.trim();
  if (!host || !trimmedAudience || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(host)) return null;
  const issuer = `https://${host}`;
  return { issuer, keysUrl: `${issuer}/cdn-cgi/access/certs`, audience: trimmedAudience };
}

/** Valida o JWT do Cloudflare Access e devolve o e-mail. Lança erro se algo não conferir. */
export async function getEmailFromToken(
  token: string,
  config: AccessConfig,
  keys: JWTVerifyGetKey,
): Promise<string> {
  const { payload } = await jwtVerify(token, keys, {
    issuer: config.issuer,
    audience: config.audience,
    algorithms: ['RS256'],
    requiredClaims: ['exp'],
  });
  // Token de serviço é válido, mas não tem e-mail.
  if (typeof payload.email !== 'string' || !payload.email.trim()) {
    throw new Error('token sem e-mail');
  }
  return payload.email.trim();
}
