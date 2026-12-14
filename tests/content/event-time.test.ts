import { describe, expect, it } from 'vitest';

import { eventDateFormat } from '../../src/i18n/ui';

/**
 * An event is announced on Geneva's clock, whatever clock the machine that
 * builds the site keeps.
 *
 * The release is built on a server in UTC. Until 2026-12-14 the pages took the
 * machine's zone, and an evening entered for 18:30 was published as 17:30 —
 * a valid page, an hour early, on the one line people act on.
 */
describe('when an event is', () => {
  const time = { hour: '2-digit', minute: '2-digit' } as const;

  it('is given in Geneva time in winter', () => {
    // 27 October 2026, after the clocks went back: UTC+1.
    const start = new Date('2026-10-27T17:30:00.000Z');
    expect(eventDateFormat('fr', time).format(start)).toBe('18:30');
    expect(eventDateFormat('en', time).format(start)).toBe('18:30');
  });

  it('is given in Geneva time in summer', () => {
    // 20 June 2027: UTC+2.
    const start = new Date('2027-06-20T17:30:00.000Z');
    expect(eventDateFormat('fr', time).format(start)).toBe('19:30');
  });

  it('falls on the Geneva day, not the day it is in UTC', () => {
    // Half past midnight in Geneva on the 1st is still the 31st in UTC.
    const start = new Date('2026-12-31T23:30:00.000Z');
    const day = { day: 'numeric', month: 'long', year: 'numeric' } as const;
    expect(eventDateFormat('fr', day).format(start)).toBe('1 janvier 2027');
  });
});
