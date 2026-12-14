import { describe, expect, it } from 'vitest';

import {
  clampLines,
  coverCrop,
  firstClause,
  fitLine,
  fitTitle,
  isVisualFormat,
  placeRuns,
  splitTitle,
  visualDesigns,
  visualFormats,
  wrapLines,
  wrapRuns,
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

describe('a line that is never broken', () => {
  it('is set at the largest size that holds in the width', () => {
    const measureAt = (size: number) => (text: string) => text.length * size;
    expect(fitLine('septembre 2026', 300, [30, 24, 18], measureAt)).toBe(18);
    expect(fitLine('mai 2026', 300, [30, 24, 18], measureAt)).toBe(30);
  });

  it('is set at the smallest size when none holds', () => {
    const measureAt = (size: number) => (text: string) => text.length * size;
    expect(fitLine('septembre 2026', 100, [30, 24, 18], measureAt)).toBe(18);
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

describe('the designs', () => {
  it('are the three the Comité chooses between', () => {
    expect(visualDesigns).toEqual(['deux-tons', 'rond', 'bandeau']);
  });
});

describe('a title in two voices', () => {
  it('is cut after the question it opens with', () => {
    expect(splitTitle('Qui sommes-nous ? Escales d’une identité en mouvement')).toEqual({
      head: 'Qui sommes-nous ?',
      tail: 'Escales d’une identité en mouvement',
    });
  });

  it('is cut at a colon or a dash between words, which is not kept', () => {
    expect(splitTitle('Gala annuel : une soirée pour l’Arménie')).toEqual({
      head: 'Gala annuel',
      tail: 'une soirée pour l’Arménie',
    });
    expect(splitTitle('Concert — Komitas et ses héritiers').head).toBe('Concert');
  });

  it('stays whole when nothing divides it, a hyphen inside a word included', () => {
    expect(splitTitle('Gala de bienfaisance')).toEqual({
      head: 'Gala de bienfaisance',
      tail: null,
    });
    expect(splitTitle('Rendez-vous de 18:30').tail).toBeNull();
  });
});

describe('the line under the title', () => {
  it('is the first clause of the summary', () => {
    expect(
      firstClause('Rencontre littéraire avec Tigran Yégavian, enseignant et essayiste.', 60),
    ).toBe('Rencontre littéraire avec Tigran Yégavian');
  });

  it('is left out when that clause is too long to be one line', () => {
    expect(
      firstClause('Une très longue phrase sans la moindre virgule pour la couper', 30),
    ).toBeNull();
    expect(firstClause('', 30)).toBeNull();
  });
});

describe('the place, the address and the price', () => {
  it('are one sentence, the place in bold, with no doubled full stop', () => {
    expect(
      placeRuns({
        location: 'Société de Lecture',
        address: 'Grand-Rue 11, Genève.',
        pricing: 'Entrée libre',
      }),
    ).toEqual([
      { text: 'Société de Lecture', bold: true },
      { text: ', Grand-Rue 11, Genève. Entrée libre.', bold: false },
    ]);
    // A place alone is a name, not a sentence.
    expect(placeRuns({ location: 'Victoria Hall', address: null, pricing: null })).toEqual([
      { text: 'Victoria Hall', bold: true },
    ]);
  });

  it('break between words, the comma staying with the name it follows', () => {
    const lines = wrapRuns(
      placeRuns({ location: 'Société de Lecture', address: 'Grand-Rue 11', pricing: null }),
      190,
      (text) => text.length * 10,
    );
    const words = (line: (typeof lines)[number]) =>
      line.map((word) => word.map((part) => part.text).join(''));
    expect(lines.map(words)).toEqual([
      ['Société', 'de', 'Lecture,'],
      ['Grand-Rue', '11.'],
    ]);
    expect(lines[0][2]).toEqual([
      { text: 'Lecture', bold: true },
      { text: ',', bold: false },
    ]);
  });
});
