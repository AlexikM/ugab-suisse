import { describe, expect, it } from 'vitest';

import {
  clampLines,
  coverCrop,
  fitTitle,
  isVisualFormat,
  visualFormats,
  wrapLines,
} from '../../src/lib/visuals';

/**
 * The two decisions a poster cannot get wrong without anybody noticing until it
 * is printed: where a line breaks, and how large the title is. The drawing
 * itself needs a browser; these do not. Every character is ten units wide here,
 * so a width is a number of characters and the expectations can be read.
 */
const measure = (text: string) => text.length * 10;

describe('the lines of a poster', () => {
  it('break between words, at the width given', () => {
    expect(wrapLines('Gala de bienfaisance du Comité', 200, measure)).toEqual([
      'Gala de bienfaisance',
      'du Comité',
    ]);
  });

  it('never begin with the punctuation French sets after a space', () => {
    const lines = wrapLines('Qui sommes-nous ? Escales d’une identité', 170, measure);
    expect(lines[0]).toBe('Qui sommes-nous ?');
    for (const line of lines) expect(line).not.toMatch(/^[?!:;»]/);
  });

  it('leave a word wider than the line whole', () => {
    expect(wrapLines('Anticonstitutionnellement', 100, measure)).toEqual([
      'Anticonstitutionnellement',
    ]);
  });

  it('say so when something is left out', () => {
    expect(clampLines(['un', 'deux,', 'trois'], 2)).toEqual(['un', 'deux…']);
    expect(clampLines(['un', 'deux'], 2)).toEqual(['un', 'deux']);
  });
});

describe('the size of a title', () => {
  const measureAt = (size: number) => (text: string) => text.length * size;
  const sizes = [10, 8, 6];

  it('is the largest at which it holds in the lines allowed', () => {
    expect(fitTitle('Gala', 100, 2, sizes, measureAt).size).toBe(10);
    // Twenty characters and a space: two lines of ten at size 8 would be
    // 80 wide, but at size 10 each word alone is already 100.
    expect(fitTitle('aaaaaaaaaaa bbbbbbbbbbb', 100, 2, sizes, measureAt).size).toBe(8);
  });

  it('stops shrinking at the smallest and cuts instead', () => {
    const fitted = fitTitle('un deux trois quatre cinq six sept huit', 60, 2, sizes, measureAt);
    expect(fitted.size).toBe(6);
    expect(fitted.lines).toHaveLength(2);
    expect(fitted.lines[1].endsWith('…')).toBe(true);
  });
});

describe('the photograph', () => {
  it('fills its box without being stretched', () => {
    // A landscape picture in a square box: the sides are cut, evenly.
    expect(coverCrop({ width: 400, height: 200 }, 100, 100)).toEqual({
      x: 100,
      y: 0,
      width: 200,
      height: 200,
    });
  });
});

describe('the formats', () => {
  it('are the three the Comité asked for, at the sizes they are used at', () => {
    expect(visualFormats.affiche).toMatchObject({ width: 2480, height: 3508 }); // A4 at 300 dpi
    expect(visualFormats.post).toMatchObject({ width: 1080, height: 1350 });
    expect(visualFormats.story).toMatchObject({ width: 1080, height: 1920 });
  });

  it('are what `?format=` accepts, and nothing else', () => {
    expect(isVisualFormat('post')).toBe(true);
    expect(isVisualFormat('banner')).toBe(false);
    expect(isVisualFormat(null)).toBe(false);
  });
});
