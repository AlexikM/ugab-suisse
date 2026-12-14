import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

/**
 * The rules the web server applies to a release: HTTPS only, the site's own
 * page for an address that does not exist, and a password where one is asked
 * for. They are written at publish time by `scripts/server-rules.sh`; what the
 * server then does with them is asserted by the smoke check in `publish.yml`,
 * which is the only place that can.
 */

const SCRIPT = fileURLToPath(new URL('../../scripts/server-rules.sh', import.meta.url));
const ACCOUNTS = '/home/clients/example/sites/example.ch.htpasswd';

const made: string[] = [];
function build({ with404 = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ugab-rules-'));
  made.push(dir);
  if (with404) writeFileSync(join(dir, '404.html'), '<html lang="fr"></html>');
  return dir;
}
const rulesIn = (dir: string) => readFileSync(join(dir, '.htaccess'), 'utf8');

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('the rules a release carries to the server', () => {
  it('send plain HTTP to HTTPS, permanently', () => {
    const dir = build();
    execFileSync(SCRIPT, [dir]);
    const rules = rulesIn(dir);
    expect(rules).toContain('RewriteEngine On');
    expect(rules).toContain('RewriteCond %{HTTP:X-Forwarded-Proto} !https');
    expect(rules).toContain('RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]');
  });

  it("answer a missing address with the site's own page", () => {
    const dir = build();
    execFileSync(SCRIPT, [dir]);
    expect(rulesIn(dir)).toContain('ErrorDocument 404 /404.html');
  });

  it('ask a public release for no password', () => {
    const dir = build();
    execFileSync(SCRIPT, [dir]);
    expect(rulesIn(dir)).not.toMatch(/Auth|Require/);
  });

  it('ask for a password when given the accounts file, and only over HTTPS', () => {
    const dir = build();
    execFileSync(SCRIPT, [dir, ACCOUNTS]);
    const rules = rulesIn(dir);
    expect(rules).toContain(`AuthUserFile ${ACCOUNTS}`);
    expect(rules).toContain('Require valid-user');
    // The password check lets through exactly the requests the redirect
    // catches. If the two conditions ever differ, a page is served to nobody
    // in particular, so they are held against each other here.
    expect(rules).toContain('RewriteCond %{HTTP:X-Forwarded-Proto} !https');
    expect(rules).toContain(`Require expr "%{HTTP:X-Forwarded-Proto} != 'https'"`);
  });

  it('refuse a build that has no 404 page to point the server at', () => {
    const dir = build({ with404: false });
    expect(() => execFileSync(SCRIPT, [dir], { stdio: 'pipe' })).toThrow();
  });
});
