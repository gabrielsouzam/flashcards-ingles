import { describe, expect, it } from 'vitest';

import { buildAccessConfig } from './access';

describe('buildAccessConfig', () => {
  it.each(['time.cloudflareaccess.com', ' https://Time.CloudflareAccess.com/ '])(
    'aceita %j',
    (domain) => {
      expect(buildAccessConfig(domain, ' aud ')).toEqual({
        issuer: 'https://time.cloudflareaccess.com',
        keysUrl: 'https://time.cloudflareaccess.com/cdn-cgi/access/certs',
        audience: 'aud',
      });
    },
  );

  it.each([
    [undefined, 'aud'],
    ['time.cloudflareaccess.com', undefined],
    ['time.cloudflareaccess.com', ' '],
    ['PREENCHER_COM_O_DOMINIO_DO_TIME', 'aud'],
    ['http://time.cloudflareaccess.com', 'aud'],
    ['time.cloudflareaccess.com.exemplo.com', 'aud'],
  ])('recusa domínio %j com aud %j', (domain, audience) => {
    expect(buildAccessConfig(domain, audience)).toBeNull();
  });
});
