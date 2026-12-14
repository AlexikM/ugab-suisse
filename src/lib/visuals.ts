/**
 * The poster and the two Instagram pictures of an event, drawn from its fiche.
 *
 * The Comité fills in an event once, in the Studio. This module turns that
 * fiche into pictures (three designs, each as an A4 poster, a post and a
 * story) so that the date on the poster cannot differ from the date on the
 * site: there is one place where it is written, and everything else is drawn
 * from it. The Comité downloads the design it prefers.
 *
 * It draws on a canvas, in the visitor's browser, on the page
 * `/evenements/<event>/visuels/`. No image service and no server: the picture
 * is made on the editor's own machine and saved from there, which is why
 * nothing here appears in the privacy policy.
 *
 * Kept free of the DOM apart from the drawing context it is handed, so that
 * the decisions worth testing (where a line breaks, how large a title may be,
 * where a title is cut in two) are tested without a browser. See
 * `tests/content/visuals.test.ts`.
 */

export const visualFormats = {
  affiche: { width: 2480, height: 3508, safeTop: 0, safeBottom: 0, titleLines: 4 },
  // The post is the shortest of the three: a title on four lines would leave
  // the photograph a sliver, so it is held to three and set smaller instead.
  post: { width: 1080, height: 1350, safeTop: 0, safeBottom: 0, titleLines: 3 },
  // Instagram lays its own controls over the top and bottom of a story, so
  // nothing that has to be read goes there.
  story: { width: 1080, height: 1920, safeTop: 180, safeBottom: 240, titleLines: 4 },
} as const;

export type VisualFormat = keyof typeof visualFormats;

export const isVisualFormat = (value: string | null): value is VisualFormat =>
  value !== null && value in visualFormats;

/**
 * The three designs the Comité chooses between. They say the same five things
 * in the same order (title, what it is, day and hour, place, the code to the
 * event's page) and differ in what the photograph does.
 *
 * - `deux-tons`: the photograph fills the picture, in two blues.
 * - `rond`: a light ground, the photograph in a disc, the day very large.
 * - `bandeau`: a light ground, the whole photograph in colour across the top.
 */
export const visualDesigns = ['deux-tons', 'rond', 'bandeau'] as const;

export type VisualDesign = (typeof visualDesigns)[number];

/** What a picture says. Every string arrives already written for the reader. */
export interface VisualContent {
  /** « UGAB » and « Comité Suisse »: the second is set beside the logo. */
  organisation: [string, string];
  /** « Mardi 27 octobre 2026 · 18:30 », for whoever cannot see the picture. */
  when: string;
  /** The date in the pieces the picture sets apart. `time` is « 18:30 – 20:00 ». */
  calendar: { weekday: string; day: string; month: string; time: string };
  title: string;
  /** One line under the title saying what the occasion is; null leaves it out. */
  byline: string | null;
  location: string;
  address: string | null;
  pricing: string | null;
  /** Where the code leads: the site's address, without the scheme. */
  site: string;
}

export interface VisualPalette {
  /** The light ground, and the tab the logo stands on over a photograph. */
  paper: string;
  /** The darkest blue: text on the light ground, the ground of `deux-tons`. */
  ink: string;
  /** The shadows of the two-tone photograph. */
  navy: string;
  /** The light blue: the hour, and the highlights of the two-tone photograph. */
  light: string;
  /** Text that steps back, on the light ground. */
  soft: string;
  /** The hairline between the logo and the committee's name. */
  line: string;
  white: string;
}

export interface VisualFonts {
  display: string;
  body: string;
}

/** Anything a canvas can draw; only its size is read here. */
export interface VisualImage {
  width: number;
  height: number;
}

export interface VisualAssets<Image extends VisualImage> {
  logo: Image | null;
  photograph: Image | null;
  /** The QR code as rows of modules, true where a module is dark. */
  code: boolean[][] | null;
}

type Measure = (text: string) => number;

/**
 * Breaks a text into lines no wider than `maxWidth`. A single word wider than
 * the line is left whole on its own line: cutting « Bienfaisance » in two is
 * worse than letting the caller choose a smaller size, which `fitTitle` does.
 */
export function wrapLines(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];
  let line = '';
  // French sets a space before « ? », « ! », « : » and « ; » and after « « ».
  // Those spaces never break: a line that begins with a question mark is the
  // first thing anybody notices on a poster.
  const words = text
    .trim()
    .replace(/\s+([?!:;»])/g, '\u00a0$1')
    .replace(/(«)\s+/g, '$1\u00a0')
    .split(/[ \t\n\r]+/)
    .filter(Boolean);
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (line !== '' && measure(candidate) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** At most `maxLines` lines; the last one says that something was left out. */
export function clampLines(lines: string[], maxLines: number): string[] {
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[\s,;:.]+$/, '')}…`;
  return kept;
}

/**
 * The largest size, from `sizes` in the order given, at which the title holds
 * in `maxLines` lines with no word overflowing. A title too long for the
 * smallest size is set at the smallest and cut, rather than shrunk until
 * nobody can read it from across a room.
 */
export function fitTitle(
  title: string,
  maxWidth: number,
  maxLines: number,
  sizes: readonly number[],
  measureAt: (size: number) => Measure,
): { size: number; lines: string[] } {
  for (const size of sizes) {
    const measure = measureAt(size);
    const lines = wrapLines(title, maxWidth, measure);
    if (lines.length <= maxLines && lines.every((line) => measure(line) <= maxWidth)) {
      return { size, lines };
    }
  }
  const size = sizes[sizes.length - 1];
  return { size, lines: clampLines(wrapLines(title, maxWidth, measureAt(size)), maxLines) };
}

/**
 * The largest size, from `sizes`, at which one line holds in `maxWidth`; the
 * smallest when none does. For the short lines that are never broken.
 */
export function fitLine(
  text: string,
  maxWidth: number,
  sizes: readonly number[],
  measureAt: (size: number) => Measure,
): number {
  return sizes.find((size) => measureAt(size)(text) <= maxWidth) ?? sizes[sizes.length - 1];
}

/** The slice of an image that fills a box without distorting it. */
export function coverCrop(image: VisualImage, boxWidth: number, boxHeight: number) {
  const scale = Math.max(boxWidth / image.width, boxHeight / image.height);
  const width = boxWidth / scale;
  const height = boxHeight / scale;
  return { x: (image.width - width) / 2, y: (image.height - height) / 2, width, height };
}

/**
 * A title in two voices: « Qui sommes-nous ? Escales d'une identité en
 * mouvement » reads as a question and what answers it, and is set that way,
 * the first part large. Cut after the first « ? » or « ! », or at the first
 * « : » or dash between words. A title with none of these stays whole.
 */
export function splitTitle(title: string): { head: string; tail: string | null } {
  const text = title.trim().replace(/\s+/g, ' ');
  const sentence = text.match(/^(.+?[?!])\s+(\S.*)$/);
  if (sentence) return { head: sentence[1], tail: sentence[2] };
  const aside = text.match(/^(.+?)\s*(?::|\s[–—-])\s+(\S.*)$/);
  if (aside) return { head: aside[1], tail: aside[2] };
  return { head: text, tail: null };
}

/**
 * The first clause of a sentence, when it is short enough to be one line of a
 * poster: « Rencontre littéraire avec Tigran Yégavian » out of the summary the
 * fiche carries. Null when the clause is too long: a line cut short says less
 * than no line.
 */
export function firstClause(text: string, maxLength: number): string | null {
  const clause = text
    .trim()
    .split(/[,.;:!?\n]/)[0]
    .trim();
  return clause !== '' && clause.length <= maxLength ? clause : null;
}

/** A stretch of text in one weight. A run that begins with punctuation hugs the one before. */
export interface Run {
  text: string;
  bold: boolean;
}

/**
 * Breaks runs of mixed weight into lines no wider than `maxWidth`. A line is a
 * list of words, and a word a list of runs drawn with no space between them:
 * the comma after a bold name belongs to the name's word.
 */
export function wrapRuns(
  runs: readonly Run[],
  maxWidth: number,
  measure: (text: string, bold: boolean) => number,
): Run[][][] {
  const words: Run[][] = [];
  for (const run of runs) {
    const pieces = run.text.split(/\s+/).filter(Boolean);
    pieces.forEach((piece, index) => {
      const hugs =
        index === 0 && words.length > 0 && !/^\s/.test(run.text) && /^[,.;:!?]/.test(piece);
      if (hugs) words[words.length - 1].push({ text: piece, bold: run.bold });
      else words.push([{ text: piece, bold: run.bold }]);
    });
  }
  const space = measure(' ', false);
  const widthOf = (word: Run[]) =>
    word.reduce((sum, part) => sum + measure(part.text, part.bold), 0);
  const lines: Run[][][] = [];
  let line: Run[][] = [];
  let lineWidth = 0;
  for (const word of words) {
    const width = widthOf(word);
    if (line.length > 0 && lineWidth + space + width > maxWidth) {
      lines.push(line);
      line = [];
      lineWidth = 0;
    }
    lineWidth += (line.length > 0 ? space : 0) + width;
    line.push(word);
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

/** The place, the address and the price as one sentence, the place in bold. */
export function placeRuns(content: Pick<VisualContent, 'location' | 'address' | 'pricing'>): Run[] {
  const bare = (text: string) => text.trim().replace(/[.\s]+$/, '');
  const place: Run = { text: bare(content.location), bold: true };
  // A place alone is a name, not a sentence: it takes no full stop.
  if (!content.address && !content.pricing) return [place];
  const rest = [content.address ? `, ${bare(content.address)}.` : '.'];
  if (content.pricing) rest.push(` ${bare(content.pricing)}.`);
  return [place, { text: rest.join(''), bold: false }];
}

/** A colour written `#rrggbb`, at an opacity; any other notation is returned as it is. */
const faded = (colour: string, alpha: number): string => {
  const hex = colour.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!hex) return colour;
  const [r, g, b] = hex.slice(1).map((pair) => Number.parseInt(pair, 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Draws one picture. Everything is measured in units of a 1080-wide picture, so
 * the poster is the post's design at print size rather than a second design.
 *
 * The three designs share one reading order and one rule of colour: the light
 * blue only ever meets the dark blue or the light ground, never the blue of the
 * logo beside it. Each is laid out from the bottom up: the code and the place
 * stand on the bottom margin, the title above them, and the photograph is
 * given the room that is left, never the other way round.
 */
export function drawVisual<Image extends VisualImage & CanvasImageSource>(
  ctx: CanvasRenderingContext2D,
  design: VisualDesign,
  format: VisualFormat,
  content: VisualContent,
  assets: VisualAssets<Image>,
  palette: VisualPalette,
  fonts: VisualFonts,
): void {
  const { width, height, safeTop, safeBottom, titleLines } = visualFormats[format];
  const u = width / 1080;
  const pad = 72 * u;
  const inner = width - 2 * pad;
  const top = safeTop * u;
  const bottom = height - pad - safeBottom * u;
  const dark = design === 'deux-tons';
  const text = dark ? palette.white : palette.ink;

  const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`;
  const measureWith = (weight: number, size: number, family: string): Measure => {
    return (line) => {
      ctx.font = font(weight, size, family);
      return ctx.measureText(line).width;
    };
  };
  const sizes = (...values: number[]) => values.map((size) => size * u);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = dark ? palette.ink : palette.paper;
  ctx.fillRect(0, 0, width, height);

  // --- What is said, measured before anything is placed. -------------------

  const { head, tail } = splitTitle(content.title);
  // The first part of a title in two voices holds on one line when it can do
  // so without shrinking far: « Qui sommes-nous ? » broken in two reads as a
  // stammer. Only when it cannot is it given a second line.
  const headMeasure = (size: number) => measureWith(700, size, fonts.display);
  const oneLine = sizes(92, 88, 84, 80, 76).find((size) => headMeasure(size)(head) <= inner);
  const headFit =
    tail && oneLine
      ? { size: oneLine, lines: [head] }
      : fitTitle(
          head,
          inner,
          tail ? 2 : titleLines,
          sizes(92, 84, 76, 68, 60, 54, 48, 44),
          headMeasure,
        );
  // The second part likewise: one line a little smaller rather than two
  // lines with a single word on the second.
  const tailMeasure = (size: number) => measureWith(600, size, fonts.display);
  const tailOneLine = tail
    ? sizes(48, 46, 44, 42, 40).find((size) => tailMeasure(size)(tail) <= inner)
    : undefined;
  const tailFit = !tail
    ? null
    : tailOneLine
      ? { size: tailOneLine, lines: [tail] }
      : fitTitle(tail, inner, 2, sizes(48, 42, 36), tailMeasure);
  const bylineSize = 34 * u;
  const bylineLines = content.byline
    ? clampLines(wrapLines(content.byline, inner, measureWith(400, bylineSize, fonts.body)), 1)
    : [];

  const stack = [
    {
      lines: headFit.lines,
      size: headFit.size,
      leading: 1.04,
      weight: 700,
      family: fonts.display,
      colour: text,
      gapAfter: 12 * u,
    },
    {
      lines: tailFit?.lines ?? [],
      size: tailFit?.size ?? 0,
      leading: 1.15,
      weight: 600,
      family: fonts.display,
      colour: text,
      gapAfter: 16 * u,
    },
    {
      lines: bylineLines,
      size: bylineSize,
      leading: 1.3,
      weight: 400,
      family: fonts.body,
      colour: dark ? palette.white : palette.soft,
      gapAfter: 0,
    },
  ].filter((block) => block.lines.length > 0);
  const stackHeight = stack.reduce(
    (sum, block, index) =>
      sum +
      block.lines.length * block.size * block.leading +
      (index < stack.length - 1 ? block.gapAfter : 0),
    0,
  );
  const drawStack = (yTop: number) => {
    let y = yTop;
    for (const block of stack) {
      ctx.font = font(block.weight, block.size, block.family);
      ctx.fillStyle = block.colour;
      for (const line of block.lines) {
        // The baseline sits a cap-height below the top of the line box.
        ctx.fillText(line, pad, y + block.size * 0.86);
        y += block.size * block.leading;
      }
      y += block.gapAfter;
    }
  };

  // The code, bottom right, with the white margin a telephone needs around it
  // to find it. On the light ground that margin hardly shows, so it is let
  // into the picture's own margin and the code itself stands on the edge the
  // text stands on.
  const codeSize = assets.code ? 140 * u : 0;
  const codeFrame = assets.code ? 16 * u : 0;
  const codeBox = dark ? codeSize + 2 * codeFrame : codeSize;
  const codeShift = dark ? 0 : codeFrame;
  const drawCode = () => {
    const code = assets.code;
    if (!code) return;
    const outer = codeSize + 2 * codeFrame;
    const left = width - pad - outer + codeShift;
    const boxTop = bottom - outer + codeShift;
    ctx.fillStyle = palette.white;
    ctx.fillRect(left, boxTop, outer, outer);
    ctx.fillStyle = palette.ink;
    const cell = codeSize / code.length;
    code.forEach((row, r) => {
      row.forEach((isDark, c) => {
        if (!isDark) return;
        // Whole pixels, so that two neighbouring modules leave no seam.
        const x = Math.floor(left + codeFrame + c * cell);
        const y = Math.floor(boxTop + codeFrame + r * cell);
        const x2 = Math.ceil(left + codeFrame + (c + 1) * cell);
        const y2 = Math.ceil(boxTop + codeFrame + (r + 1) * cell);
        ctx.fillRect(x, y, x2 - x, y2 - y);
      });
    });
  };

  // The place, the address and the price: one sentence beside the code.
  const placeWidth = inner - (assets.code ? codeBox + 40 * u : 0);
  const runs = placeRuns(content);
  const measureRun = (size: number) => (part: string, bold: boolean) =>
    measureWith(bold ? 700 : 400, size, fonts.body)(part);
  // Two lines at a size read from across a room; a long address and a list of
  // prices get a third, a little smaller, and past that the sentence is cut
  // and says so.
  const placeSize =
    sizes(30, 27).find((size) => wrapRuns(runs, placeWidth, measureRun(size)).length <= 2) ??
    26 * u;
  const placeWrapped = wrapRuns(runs, placeWidth, measureRun(placeSize));
  const placeLines = placeWrapped.slice(0, 3);
  if (placeWrapped.length > 3) {
    const last = placeLines[2][placeLines[2].length - 1];
    const end = last[last.length - 1];
    last[last.length - 1] = { ...end, text: `${end.text.replace(/[\s,;:.]+$/, '')}…` };
  }
  const placeHeight = placeLines.length * placeSize * 1.3;
  const drawPlace = (yBottom: number) => {
    const space = measureRun(placeSize)(' ', false);
    ctx.fillStyle = text;
    placeLines.forEach((line, index) => {
      const baseline =
        yBottom - (placeLines.length - 1 - index) * placeSize * 1.3 - placeSize * 0.3;
      let x = pad;
      for (const word of line) {
        for (const part of word) {
          ctx.font = font(part.bold ? 700 : 400, placeSize, fonts.body);
          ctx.fillText(part.text, x, baseline);
          x += ctx.measureText(part.text).width;
        }
        x += space;
      }
    });
  };

  // The day and the hour as two blocks set edge to edge, as the site sets its
  // two buttons. The hour is the light blue one.
  const date = `${content.calendar.weekday} ${content.calendar.day} ${content.calendar.month}`;
  const time = content.calendar.time;
  const blockPad = 28 * u;
  const blocksAt = (maxWidth: number, candidates: number[]) => {
    const fits = (size: number) => {
      const measure = measureWith(700, size, fonts.display);
      return measure(date) + measure(time) + 4 * blockPad <= maxWidth;
    };
    const size = candidates.find(fits) ?? candidates[candidates.length - 1];
    return { size, height: size * 1.2 + 48 * u };
  };
  const drawBlocks = (x: number, y: number, size: number, dateGround: string, dateText: string) => {
    const measure = measureWith(700, size, fonts.display);
    const blockHeight = size * 1.2 + 48 * u;
    const dateWidth = measure(date) + 2 * blockPad;
    const timeWidth = measure(time) + 2 * blockPad;
    const baseline = y + 24 * u + size * 0.96;
    ctx.fillStyle = dateGround;
    ctx.fillRect(x, y, dateWidth, blockHeight);
    ctx.fillStyle = palette.light;
    ctx.fillRect(x + dateWidth, y, timeWidth, blockHeight);
    ctx.font = font(700, size, fonts.display);
    ctx.fillStyle = dateText;
    ctx.fillText(date, x + blockPad, baseline);
    ctx.fillStyle = palette.ink;
    ctx.fillText(time, x + dateWidth + blockPad, baseline);
  };

  // The logo, a hairline, and the committee's name: the site's own header.
  const lockup = (x: number, yTop: number, markHeight: number): number => {
    let cursor = x;
    const middle = yTop + markHeight / 2;
    if (assets.logo) {
      const markWidth = (markHeight * assets.logo.width) / assets.logo.height;
      ctx.drawImage(assets.logo, cursor, yTop, markWidth, markHeight);
      cursor += markWidth;
    } else {
      ctx.fillStyle = palette.ink;
      ctx.font = font(700, markHeight * 0.8, fonts.display);
      ctx.fillText(content.organisation[0], cursor, yTop + markHeight * 0.8);
      cursor += ctx.measureText(content.organisation[0]).width;
    }
    cursor += 28 * u;
    ctx.fillStyle = palette.line;
    ctx.fillRect(cursor, middle - markHeight * 0.41, Math.max(1, u), markHeight * 0.82);
    cursor += 28 * u;
    const committee = content.organisation[1].toUpperCase();
    const committeeSize = markHeight * 0.35;
    ctx.fillStyle = palette.ink;
    ctx.font = font(600, committeeSize, fonts.display);
    // Capitals set apart, as the header sets them; older browsers set them tight.
    const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in spaced) spaced.letterSpacing = `${committeeSize * 0.14}px`;
    ctx.fillText(committee, cursor, middle + committeeSize * 0.36);
    cursor += ctx.measureText(committee).width;
    if ('letterSpacing' in spaced) spaced.letterSpacing = '0px';
    return cursor - x;
  };

  const drawPhotograph = (x: number, y: number, boxWidth: number, boxHeight: number) => {
    if (!assets.photograph) {
      ctx.fillStyle = palette.light;
      ctx.fillRect(x, y, boxWidth, boxHeight);
      return;
    }
    const crop = coverCrop(assets.photograph, boxWidth, boxHeight);
    ctx.drawImage(
      assets.photograph,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      x,
      y,
      boxWidth,
      boxHeight,
    );
  };

  // --- The three designs. --------------------------------------------------

  if (design === 'deux-tons') {
    const blocks = blocksAt(inner - codeBox - (assets.code ? 30 * u : 0), sizes(32, 28, 24));
    const leftHeight = blocks.height + 26 * u + placeHeight;
    const rowTop = bottom - Math.max(leftHeight, codeBox);
    const stackTop = rowTop - 44 * u - stackHeight;

    if (assets.photograph) {
      drawPhotograph(0, 0, width, height);
      // Two blues: the colour is taken out, the shadows are lifted to the dark
      // blue and the lights are brought down to the light one. Whatever the
      // photograph, the picture is in the network's colours.
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = palette.white;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = palette.navy;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = palette.light;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      // The lower part deepens to the ground, so the words stand on something.
      const fadeTop = Math.max(0, stackTop - 240 * u);
      const fade = ctx.createLinearGradient(0, height, 0, fadeTop);
      fade.addColorStop(0, palette.ink);
      fade.addColorStop(0.5, faded(palette.ink, 0.88));
      fade.addColorStop(1, faded(palette.ink, 0));
      ctx.fillStyle = fade;
      ctx.fillRect(0, fadeTop, width, height - fadeTop);
    }

    // The logo on a tab of the light ground, flush with the left edge.
    const markHeight = 80 * u;
    const tabHeight = markHeight + 88 * u;
    // Drawn twice: the tab is as wide as what it holds, known once drawn.
    const tabWidth = pad + lockup(pad, top + 46 * u, markHeight) + 52 * u;
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, top, tabWidth, tabHeight);
    lockup(pad, top + 46 * u, markHeight);

    drawStack(stackTop);
    drawBlocks(pad, bottom - leftHeight, blocks.size, palette.paper, palette.ink);
    drawPlace(bottom);
    drawCode();
    return;
  }

  if (design === 'rond') {
    const markHeight = 80 * u;
    const lockupTop = top + 60 * u;
    lockup(pad, lockupTop, markHeight);

    const rowHeight = Math.max(placeHeight, codeBox);
    const stackTop = bottom - rowHeight - 36 * u - stackHeight;

    // The disc takes the room between the logo and the title, and leaves the
    // picture by its right edge; the day stands in the column it leaves free.
    const zoneTop = lockupTop + markHeight + 20 * u;
    const zoneBottom = stackTop - 50 * u;
    const diameter = Math.max(0, Math.min(zoneBottom - zoneTop, 733 * u));
    const radius = diameter / 2;
    const centreX = width + 0.1 * diameter - radius;
    const centreY = (zoneTop + zoneBottom) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, 0, 2 * Math.PI);
    ctx.clip();
    drawPhotograph(centreX - radius, centreY - radius, diameter, diameter);
    ctx.restore();

    const column = centreX - radius - pad - 30 * u;
    const smallSize = 36 * u;
    const daySize = fitLine(content.calendar.day, column, sizes(230, 200, 170), (size) =>
      measureWith(700, size, fonts.display),
    );
    const timeSize = fitLine(time, column - 52 * u, sizes(40, 36, 32, 28), (size) =>
      measureWith(700, size, fonts.display),
    );
    const timeHeight = timeSize * 1.2 + 40 * u;
    const columnHeight =
      smallSize * 1.2 + 8 * u + daySize * 0.86 + 14 * u + smallSize * 1.2 + 36 * u + timeHeight;
    let y = centreY - columnHeight / 2;
    ctx.fillStyle = palette.ink;
    ctx.font = font(600, smallSize, fonts.display);
    ctx.fillText(content.calendar.weekday, pad, y + smallSize * 0.9);
    y += smallSize * 1.2 + 8 * u;
    ctx.font = font(700, daySize, fonts.display);
    // Figures carry a side bearing: pulled left by a hair so the numeral's
    // edge sits on the same line as the words above and below it.
    ctx.fillText(content.calendar.day, pad - daySize * 0.04, y + daySize * 0.79);
    y += daySize * 0.86 + 14 * u;
    ctx.font = font(600, smallSize, fonts.display);
    ctx.fillText(content.calendar.month, pad, y + smallSize * 0.9);
    y += smallSize * 1.2 + 36 * u;
    ctx.font = font(700, timeSize, fonts.display);
    const timeWidth = ctx.measureText(time).width + 52 * u;
    ctx.fillStyle = palette.light;
    ctx.fillRect(pad, y, timeWidth, timeHeight);
    ctx.fillStyle = palette.ink;
    ctx.fillText(time, pad + 26 * u, y + 20 * u + timeSize * 0.96);

    drawStack(stackTop);
    drawPlace(bottom);
    drawCode();
    return;
  }

  // `bandeau`: the site's own page. The header, the whole photograph across
  // the picture, the day and the hour astride its lower edge, the title below.
  const header = 170 * u;
  const markHeight = 84 * u;
  lockup(pad, top + (header - markHeight) / 2, markHeight);

  const rowHeight = Math.max(placeHeight, codeBox);
  const blocks = blocksAt(inner, sizes(34, 30, 26));
  const photographTop = top + header;
  const photographBottom = Math.max(
    photographTop + blocks.height,
    bottom - rowHeight - 40 * u - stackHeight - 104 * u,
  );
  drawPhotograph(0, photographTop, width, photographBottom - photographTop);
  drawBlocks(pad, photographBottom - blocks.height / 2, blocks.size, palette.ink, palette.white);
  drawStack(photographBottom + 104 * u);
  drawPlace(bottom);
  drawCode();
}
