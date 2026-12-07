// @ts-check
/*
 * Fidelity Loyalty 2.0 demo: behaviour.
 *
 * The page content is static HTML. This file only does seven things:
 *   1. Switches between role views and their pages, driven by the URL hash (so every view has a link).
 *   2. Draws the line and bar charts from the JSON embedded next to each chart.
 *   3. Shows a "demo only" message when an action button is pressed. Nothing is saved anywhere.
 *   4. Validates the demo forms inline.
 *   5. Counts the headline figures up when a view opens, and draws the points dial.
 *   6. Runs the daily spin on the customer page.
 *   7. Answers Loyalty IQ questions from the prepared answers embedded in the page. No model is called.
 *
 * All motion is skipped when the visitor has asked their system for reduced motion.
 */
'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SITE_TITLE = 'Fidelity Loyalty 2.0 demo';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 1. Views ---------- */

/** Every page section. Each has data-view="role/page". */
const views = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('[data-view]')));

/**
 * Read the view id from the URL hash, falling back to the first view.
 * @returns {string} A view id such as "admin/exceptions".
 */
function currentViewId() {
  const id = location.hash.replace(/^#\//, '');
  const known = views.some((view) => view.dataset.view === id);
  return known ? id : String(views[0].dataset.view);
}

/**
 * Show the view named by the URL and mark the matching links as current.
 * @param {boolean} moveFocus Move focus to the new view's heading (true after navigation, false on first load).
 */
function showView(moveFocus) {
  const id = currentViewId();
  const role = id.split('/')[0];

  for (const view of views) {
    view.hidden = view.dataset.view !== id;
  }

  // The left navigation and the persona in its footer both depend on the role.
  for (const part of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-role]'))) {
    part.hidden = part.dataset.role !== role;
  }

  for (const link of /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('.nav a'))) {
    if (link.getAttribute('href') === `#/${id}`) {
      link.setAttribute('aria-current', 'page');
      // On a phone the pages are one row that scrolls sideways, so bring the current one into sight.
      link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else {
      link.removeAttribute('aria-current');
    }
  }

  for (const link of /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('.roles a'))) {
    if ((link.getAttribute('href') || '').startsWith(`#/${role}/`)) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  const active = views.find((view) => !view.hidden);
  if (active) {
    runCounts(active);
  }
  const heading = active ? active.querySelector('h1') : null;
  if (heading) {
    document.title = `${heading.textContent} | ${SITE_TITLE}`;
    if (moveFocus) {
      window.scrollTo(0, 0);
      heading.focus();
    }
  }
}

/* ---------- 2. Charts ---------- */

/**
 * @typedef {Object} Series
 * @property {string} name   Label drawn next to the series.
 * @property {number[]} values
 * @property {string} color  Name of a brand colour token, for example "lime".
 * @property {boolean} [dash] Draw a dashed line (used for targets and comparisons, so colour is not the only cue).
 *
 * @typedef {Object} ChartConfig
 * @property {string} label  Text alternative for the whole chart.
 * @property {string[]} labels X-axis labels.
 * @property {Series[]} series
 * @property {number} min
 * @property {number} max
 * @property {number} step
 * @property {string} [unit] Appended to values, for example "%".
 * @property {"dark"|"light"} [theme]
 */

/**
 * Create an SVG element.
 * @param {string} name
 * @param {Record<string, string | number>} attrs
 * @param {string} [text]
 * @returns {SVGElement}
 */
function svg(name, attrs, text) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

/**
 * Draw the frame shared by both chart types: horizontal grid lines, y-axis labels and x-axis labels.
 * @param {ChartConfig} cfg
 * @param {{ width: number, height: number, left: number, right: number, top: number, bottom: number }} box
 * @returns {{ root: SVGElement, y: (value: number) => number, ink: string }}
 */
function chartFrame(cfg, box) {
  const dark = cfg.theme === 'dark';
  const ink = dark ? 'var(--white)' : 'var(--black)';
  const rule = dark ? 'var(--green)' : 'var(--sand)';
  const unit = cfg.unit || '';
  const plotHeight = box.height - box.top - box.bottom;
  /** @param {number} value */
  const y = (value) => box.top + plotHeight * (1 - (value - cfg.min) / (cfg.max - cfg.min));

  const root = svg('svg', { viewBox: `0 0 ${box.width} ${box.height}`, role: 'img', 'aria-label': cfg.label });

  for (let tick = cfg.min; tick <= cfg.max + 1e-9; tick += cfg.step) {
    root.append(
      svg('line', { x1: box.left, x2: box.width - box.right, y1: y(tick), y2: y(tick), style: `stroke:${rule}` }),
      svg(
        'text',
        { x: box.left - 10, y: y(tick) + 4, 'text-anchor': 'end', 'font-size': 13, style: `fill:${ink}` },
        `${tick}${unit}`,
      ),
    );
  }

  return { root, y, ink };
}

/**
 * Line chart with the series name and latest value written at the end of each line.
 * @param {HTMLElement} figure
 * @param {ChartConfig} cfg
 * @param {number} width Width to draw at, in CSS pixels, so the text is never scaled down.
 */
function drawLineChart(figure, cfg, width) {
  // The right margin holds the label at the end of each line. A narrow chart gives it a little less room.
  const box = { width, height: 320, left: 52, right: width < 520 ? 128 : 150, top: 20, bottom: 36 };
  const { root, y, ink } = chartFrame(cfg, box);
  const stepX = (box.width - box.left - box.right) / (cfg.labels.length - 1);
  /** @param {number} index */
  const x = (index) => box.left + stepX * index;
  // When the chart is narrow, label every second or third point so the labels do not collide.
  const labelEvery = Math.ceil(36 / stepX);

  cfg.labels.forEach((label, index) => {
    if (index % labelEvery !== 0) {
      return;
    }
    root.append(
      svg(
        'text',
        { x: x(index), y: box.height - 10, 'text-anchor': 'middle', 'font-size': 13, style: `fill:${ink}` },
        label,
      ),
    );
  });

  for (const series of cfg.series) {
    const color = `var(--${series.color})`;
    const last = series.values.length - 1;
    const points = series.values.map((value, index) => `${x(index)},${y(value)}`).join(' ');
    root.append(
      svg('polyline', {
        points,
        fill: 'none',
        'stroke-width': 3.5,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
        'stroke-dasharray': series.dash ? '2 9' : 'none',
        style: `stroke:${color}`,
      }),
      svg('circle', { cx: x(last), cy: y(series.values[last]), r: 6, style: `fill:${color}` }),
      svg(
        'text',
        { x: x(last) + 14, y: y(series.values[last]) - 2, 'font-size': 14, 'font-weight': 600, style: `fill:${ink}` },
        series.name,
      ),
      svg(
        'text',
        { x: x(last) + 14, y: y(series.values[last]) + 16, 'font-size': 14, style: `fill:${ink}` },
        `${series.values[last]}${cfg.unit || ''}`,
      ),
    );
  }

  figure.prepend(root);
}

/**
 * Grouped bar chart with each value written above its bar.
 * @param {HTMLElement} figure
 * @param {ChartConfig} cfg
 * @param {number} width Width to draw at, in CSS pixels, so the text is never scaled down.
 */
function drawBarChart(figure, cfg, width) {
  const box = { width, height: 320, left: 52, right: 12, top: 24, bottom: 36 };
  const { root, y, ink } = chartFrame(cfg, box);
  const groupWidth = (box.width - box.left - box.right) / cfg.labels.length;
  const barWidth = Math.max(6, Math.min(40, (groupWidth - 24) / cfg.series.length));
  const gap = 4;
  // Values are written above the bars only when the bars are wide enough to hold them.
  const showValues = barWidth >= 20;
  const clusterWidth = cfg.series.length * barWidth + (cfg.series.length - 1) * gap;

  cfg.labels.forEach((label, groupIndex) => {
    const groupLeft = box.left + groupWidth * groupIndex + (groupWidth - clusterWidth) / 2;
    root.append(
      svg(
        'text',
        {
          x: box.left + groupWidth * (groupIndex + 0.5),
          y: box.height - 10,
          'text-anchor': 'middle',
          'font-size': 13,
          style: `fill:${ink}`,
        },
        label,
      ),
    );

    cfg.series.forEach((series, seriesIndex) => {
      const value = series.values[groupIndex];
      const left = groupLeft + seriesIndex * (barWidth + gap);
      root.append(
        svg('rect', {
          x: left,
          y: y(value),
          width: barWidth,
          height: y(cfg.min) - y(value),
          rx: 4,
          style: `fill:var(--${series.color})`,
        }),
      );
      if (showValues) {
        root.append(
          svg(
            'text',
            { x: left + barWidth / 2, y: y(value) - 6, 'text-anchor': 'middle', 'font-size': 12, style: `fill:${ink}` },
            String(value),
          ),
        );
      }
    });
  });

  figure.prepend(root);
}

/**
 * Every chart on the page, with the width it was last drawn at.
 * @type {Map<Element, { cfg: ChartConfig, width: number }>}
 */
const charts = new Map();

/** Draws a chart again whenever its container changes width (the window is resized, or its view is first shown). */
const chartObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const figure = /** @type {HTMLElement} */ (entry.target);
    const chart = charts.get(figure);
    const width = Math.round(entry.contentRect.width);
    // A hidden view has no width. Skip it until it is shown.
    if (!chart || width === 0 || width === chart.width) {
      continue;
    }
    chart.width = width;
    const previous = figure.querySelector('svg');
    if (previous) {
      previous.remove();
    }
    if (figure.dataset.chart === 'bar') {
      drawBarChart(figure, chart.cfg, width);
    } else {
      drawLineChart(figure, chart.cfg, width);
    }
  }
});

/**
 * Draw a chart in a figure, and keep it drawn at the figure's width.
 * @param {HTMLElement} figure
 * @param {ChartConfig} cfg
 */
function registerChart(figure, cfg) {
  charts.set(figure, { cfg, width: 0 });
  chartObserver.observe(figure);
}

/**
 * Stop tracking a chart that is about to be removed from the page.
 * @param {Element} figure
 */
function forgetChart(figure) {
  charts.delete(figure);
  chartObserver.unobserve(figure);
}

/** Draw every chart that is in the page from the start, from the JSON embedded in it. */
function drawCharts() {
  for (const figure of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-chart]'))) {
    const source = figure.querySelector('script[type="application/json"]');
    if (source) {
      registerChart(figure, JSON.parse(source.textContent || '{}'));
    }
  }
}

/* ---------- 3. Demo actions ---------- */

const toast = /** @type {HTMLElement} */ (document.getElementById('toast'));
/** @type {number | undefined} */
let toastTimer;

/**
 * Announce the result of an action. The toast is a polite live region, so screen readers read it too.
 * @param {string} message
 */
function announce(message) {
  toast.textContent = `${message} Demo only: nothing was saved.`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.textContent = '';
  }, 6000);
}

document.addEventListener('click', (event) => {
  const target = /** @type {HTMLElement} */ (event.target);
  const button = /** @type {HTMLElement | null} */ (target.closest('button[data-demo]'));
  if (button && button.dataset.demo) {
    announce(button.dataset.demo);
  }
});

/* ---------- 4. Demo forms ---------- */

/**
 * Show or clear the inline message for one field.
 * @param {HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement} field
 * @returns {boolean} True when the field is valid.
 */
function checkField(field) {
  const message = /** @type {HTMLElement | null} */ (document.getElementById(`${field.id}-error`));
  const valid = field.value.trim() !== '' && field.checkValidity();
  field.setAttribute('aria-invalid', String(!valid));
  if (message) {
    message.hidden = valid;
  }
  return valid;
}

for (const form of /** @type {NodeListOf<HTMLFormElement>} */ (document.querySelectorAll('form[data-demo]'))) {
  form.noValidate = true; // Messages are shown inline next to each field instead of in browser bubbles.

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const required = /** @type {(HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[]} */ (
      Array.from(form.querySelectorAll('[required]'))
    );
    const invalid = required.filter((field) => !checkField(field));
    if (invalid.length > 0) {
      invalid[0].focus();
      return;
    }
    announce(form.dataset.demo || 'Sent.');
  });
}

/* ---------- 5. Headline figures and the points dial ---------- */

/**
 * Prepare one figure marked data-count. The real value stays in the page for screen readers,
 * and a second copy, hidden from them, is the one that counts up.
 * @param {HTMLElement} figure
 */
function prepareCount(figure) {
  const text = (figure.textContent || '').trim();
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  spoken.textContent = text;
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.textContent = text;
  figure.replaceChildren(spoken, shown);
  figure.dataset.count = text;
}

/** Prepare every figure that is in the page from the start. */
function setUpCounts() {
  for (const figure of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-count]'))) {
    prepareCount(figure);
  }
}

/**
 * Count the figures in one view, or one part of a view, up from zero to their value.
 * Works for values such as "58%", "1.24M", "$3.1B" and "48,250".
 * @param {HTMLElement} view
 */
function runCounts(view) {
  if (reducedMotion.matches) {
    return;
  }
  for (const figure of /** @type {NodeListOf<HTMLElement>} */ (view.querySelectorAll('[data-count]'))) {
    const text = figure.dataset.count || '';
    const shown = figure.lastElementChild;
    const parts = text.match(/^(\D*)([\d,]*\.?\d+)(.*)$/);
    if (!shown || !parts) {
      continue;
    }
    const [, before, number, after] = parts;
    const target = Number(number.replace(/,/g, ''));
    const decimals = (number.split('.')[1] || '').length;
    const format = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: number.includes(','),
    });
    const duration = 1100;
    const started = performance.now();

    /** @param {number} now */
    const step = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      if (progress === 1 || view.hidden) {
        shown.textContent = text;
        return;
      }
      const eased = 1 - (1 - progress) ** 3; // Fast at first, settling at the end.
      shown.textContent = `${before}${format.format(target * eased)}${after}`;
      window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }
}

/**
 * Draw one dial: a ring of segments, lit in proportion to data-value out of data-max.
 * The segments light one after another when the dial appears (the timing is in the stylesheet).
 * @param {HTMLElement} dial
 */
function drawDial(dial) {
  const segments = 40;
  const lit = Math.round((segments * Number(dial.dataset.value)) / Number(dial.dataset.max));
  const root = svg('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': dial.dataset.label || '' });
  for (let index = 0; index < segments; index += 1) {
    const shape = { x: 96, y: 4, width: 8, height: 24, rx: 4, transform: `rotate(${(index * 360) / segments} 100 100)` };
    root.append(svg('rect', { ...shape, class: 'ring__seg' }));
    if (index < lit) {
      root.append(svg('rect', { ...shape, class: 'ring__seg ring__seg--on', style: `animation-delay:${200 + index * 25}ms` }));
    }
  }
  dial.prepend(root);
}

/** Draw every dial that is in the page from the start. */
function drawDials() {
  for (const dial of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-dial]'))) {
    drawDial(dial);
  }
}

/* ---------- 6. Daily spin ---------- */

/**
 * @typedef {Object} Slice
 * @property {string} label Points written on the slice.
 * @property {string} color Name of a brand colour token for the slice.
 * @property {string} ink   Name of a brand colour token for the label, chosen to contrast with the slice.
 */

/**
 * Draw the prize wheel from the slices listed in data-wheel. Slice 0 is centred at the top.
 * @param {HTMLElement} wheel
 * @returns {{ disc: SVGElement, slices: Slice[] }}
 */
function drawWheel(wheel) {
  /** @type {Slice[]} */
  const slices = JSON.parse(wheel.dataset.wheel || '[]');
  const centre = 120;
  const radius = 118;
  const sweep = 360 / slices.length;
  /**
   * A point on the wheel, measured clockwise from the top.
   * @param {number} degrees
   * @param {number} distance
   */
  const point = (degrees, distance) => {
    const radians = ((degrees - 90) * Math.PI) / 180;
    return [centre + distance * Math.cos(radians), centre + distance * Math.sin(radians)].map((n) => n.toFixed(2));
  };

  // The wheel is decoration: the text beside it says what can be won, and the result is written out.
  const disc = svg('svg', { viewBox: '0 0 240 240', 'aria-hidden': 'true' });
  slices.forEach((slice, index) => {
    const [x0, y0] = point(index * sweep - sweep / 2, radius);
    const [x1, y1] = point(index * sweep + sweep / 2, radius);
    const [textX, textY] = point(index * sweep, radius * 0.68);
    disc.append(
      svg('path', {
        d: `M${centre} ${centre} L${x0} ${y0} A${radius} ${radius} 0 0 1 ${x1} ${y1} Z`,
        style: `fill:var(--${slice.color});stroke:var(--white);stroke-width:2`,
      }),
      svg(
        'text',
        {
          x: textX,
          y: textY,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          'font-size': 19,
          'font-weight': 700,
          transform: `rotate(${index * sweep} ${textX} ${textY})`,
          style: `fill:var(--${slice.ink})`,
        },
        slice.label,
      ),
    );
  });
  disc.append(svg('circle', { cx: centre, cy: centre, r: 16, style: 'fill:var(--white)' }));
  wheel.append(disc);
  return { disc, slices };
}

/**
 * Throw a short burst of confetti over an element, in brand colours.
 * @param {HTMLElement} host An element with position: relative.
 */
function celebrate(host) {
  if (reducedMotion.matches) {
    return;
  }
  const colors = ['lime', 'gold', 'aqua', 'green', 'evergreen'];
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 40; index += 1) {
    const piece = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const distance = 80 + Math.random() * 180;
    piece.style.setProperty('--dx', `${Math.round(Math.cos(angle) * distance)}px`);
    piece.style.setProperty('--dy', `${Math.round(Math.sin(angle) * distance + 60)}px`); // Drifts down as it flies.
    piece.style.setProperty('--turn', `${Math.round(Math.random() * 720 - 360)}deg`);
    piece.style.background = `var(--${colors[index % colors.length]})`;
    layer.append(piece);
  }
  host.append(layer);
  window.setTimeout(() => layer.remove(), 1700);
}

/** Wire up the daily spin. The winning slice is fixed (data-win), so the demo always ends the same way. */
function setUpSpin() {
  const card = /** @type {HTMLElement | null} */ (document.querySelector('[data-spin]'));
  if (!card) {
    return;
  }
  const wheel = /** @type {HTMLElement} */ (card.querySelector('[data-wheel]'));
  const button = /** @type {HTMLButtonElement} */ (card.querySelector('button'));
  const result = /** @type {HTMLElement} */ (card.querySelector('.spin__result'));
  const { disc, slices } = drawWheel(wheel);
  const winner = Number(wheel.dataset.win);

  button.addEventListener('click', () => {
    // aria-disabled, not disabled, so the button keeps keyboard focus after the spin.
    if (button.getAttribute('aria-disabled') === 'true') {
      return;
    }
    button.setAttribute('aria-disabled', 'true');
    const finish = () => {
      result.textContent = `You won ${slices[winner].label} points.`;
      button.textContent = 'Come back tomorrow';
      celebrate(card);
      announce(`${slices[winner].label} points won on the daily spin.`);
    };
    // Five full turns, then stop with the winning slice under the pointer.
    disc.style.transform = `rotate(${360 * 5 - winner * (360 / slices.length)}deg)`;
    if (reducedMotion.matches) {
      finish();
    } else {
      disc.addEventListener('transitionend', finish, { once: true });
    }
  });
}

/* ---------- 7. Loyalty IQ ---------- */

/**
 * One prepared answer. All of it is invented for the demo.
 * @typedef {Object} IqAnswer
 * @property {string} q        The question, as written on its button.
 * @property {string} verdict  A few words that sum up the tone.
 * @property {number} score    Sentiment score, from 0 (all negative) to 100 (all positive).
 * @property {string} basis    What the answer is based on.
 * @property {number[]} mix    Percent of comments that are positive, neutral and negative.
 * @property {string} summary  The answer in a sentence or two.
 * @property {number[]} trend  The score in each of the last six months, oldest first.
 * @property {[string, number, number][]} themes  Topic, number of comments, percent of them positive.
 * @property {[string, string, string][]} quotes  Comment, its tone, where it came from.
 * @property {[string, string]} action  Suggested initiative, then the reason for it.
 */

/** The six months the score is charted over. */
const IQ_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Chip style for each tone. The chip always carries the word as well as the colour. */
const TONE_CHIPS = /** @type {Record<string, string>} */ ({
  Positive: 'chip--good',
  Neutral: 'chip--wait',
  Negative: 'chip--urgent',
});

/** Words too common in the prepared questions to tell one from another. */
const IQ_COMMON_WORDS = new Set(['what', 'which', 'about', 'does', 'feel', 'from', 'some', 'most', 'would', 'member', 'saying', 'loyalty', 'this', 'that', 'their', 'they', 'with']);

/**
 * The words in a question that say what it is about.
 * @param {string} text
 * @returns {Set<string>}
 */
function keyWords(text) {
  const words = text
    .toLowerCase()
    .split(/[^a-z]+/)
    .map((word) => word.replace(/s$/, '')) // "rewards" and "reward" count as the same word.
    .filter((word) => word.length >= 4 && !IQ_COMMON_WORDS.has(word));
  return new Set(words);
}

/**
 * Find the prepared answer closest to a typed question, by the key words it shares with the answer's question and topics.
 * This is plain word matching. No model is involved.
 * @param {string} typed
 * @param {IqAnswer[]} answers
 * @returns {IqAnswer | undefined} Undefined when nothing is close enough.
 */
function closestAnswer(typed, answers) {
  const asked = keyWords(typed);
  let best;
  let bestShared = 0;
  for (const answer of answers) {
    // An answer is about its question and the topics it reports on.
    const about = keyWords([answer.q, ...answer.themes.map((theme) => theme[0])].join(' '));
    const shared = Array.from(about).filter((word) => asked.has(word)).length;
    if (shared > bestShared) {
      best = answer;
      bestShared = shared;
    }
  }
  // Two shared words is a match. One is enough only when the question was a word or two long.
  return bestShared >= 2 || (bestShared === 1 && asked.size <= 2) ? best : undefined;
}

/**
 * Build the visual answer from the template in the page.
 * @param {IqAnswer} answer
 * @returns {HTMLElement}
 */
function buildIqAnswer(answer) {
  const template = /** @type {HTMLTemplateElement} */ (document.getElementById('iq-answer'));
  const result = /** @type {HTMLElement} */ (/** @type {Element} */ (template.content.firstElementChild).cloneNode(true));
  /** @param {string} name */
  const slot = (name) => /** @type {HTMLElement} */ (result.querySelector(`[data-slot="${name}"]`));
  const [positive, neutral, negative] = answer.mix;

  slot('verdict').textContent = answer.verdict;
  slot('question').textContent = answer.q;
  slot('summary').textContent = answer.summary;
  slot('basis').textContent = `Based on ${answer.basis}.`;

  // The score, as a dial and as a number that counts up.
  const dial = slot('dial');
  dial.dataset.value = String(answer.score);
  dial.dataset.max = '100';
  dial.dataset.label = `Sentiment score dial: ${answer.score} of 100 lit`;
  drawDial(dial);
  const score = slot('score');
  score.textContent = String(answer.score);
  prepareCount(score);

  // How the comments split.
  const mix = slot('mix');
  mix.setAttribute('aria-label', `${positive}% positive, ${neutral}% neutral, ${negative}% negative`);
  answer.mix.forEach((share, index) => {
    /** @type {HTMLElement} */ (mix.children[index]).style.setProperty('--v', String(share));
  });
  ['positive', 'neutral', 'negative'].forEach((tone, index) => {
    slot(tone).textContent = `${answer.mix[index]}%`;
    prepareCount(slot(tone));
  });

  // The score over time. The chart is drawn once the answer is in the page and has a width.
  registerChart(slot('trend'), {
    label: `Sentiment score by month, July to December: ${answer.trend.join(', ')}`,
    labels: IQ_MONTHS,
    series: [{ name: 'Score', values: answer.trend, color: 'green' }],
    min: 0,
    max: 100,
    step: 25,
  });

  // Topics, each with a bar for the share of its comments that are positive.
  const number = new Intl.NumberFormat('en-US');
  for (const [topic, comments, share] of answer.themes) {
    const row = document.createElement('li');
    row.className = 'bars__row';
    const name = document.createElement('span');
    name.textContent = topic;
    const figure = document.createElement('span');
    figure.className = 'num';
    figure.textContent = `${share}% positive of ${number.format(comments)}`;
    const bar = document.createElement('div');
    // A topic that is mostly negative is drawn in Sunrise. The percentage beside it says the same.
    bar.className = share < 50 ? 'bar bar--sunrise' : 'bar';
    const fill = document.createElement('span');
    fill.style.setProperty('--v', String(share));
    bar.append(fill);
    row.append(name, figure, bar);
    slot('themes').append(row);
  }

  for (const [comment, tone, source] of answer.quotes) {
    const item = document.createElement('li');
    const quote = document.createElement('blockquote');
    quote.textContent = `“${comment}”`;
    const meta = document.createElement('p');
    const chip = document.createElement('span');
    chip.className = `chip ${TONE_CHIPS[tone] || 'chip--plain'}`;
    chip.textContent = tone;
    meta.append(chip, source);
    item.append(quote, meta);
    slot('quotes').append(item);
  }

  slot('action-title').textContent = answer.action[0];
  slot('action-detail').textContent = answer.action[1];
  return result;
}

/** Wire up each Loyalty IQ page: the suggested questions, the question box and the answer area. */
function setUpIq() {
  const source = document.getElementById('iq-data');
  if (!source) {
    return;
  }
  /** @type {Record<string, IqAnswer[]>} */
  const prepared = JSON.parse(source.textContent || '{}');

  for (const page of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-iq]'))) {
    const answers = prepared[page.dataset.iq || ''] || [];
    const form = /** @type {HTMLFormElement} */ (page.querySelector('form'));
    const input = /** @type {HTMLInputElement} */ (page.querySelector('input'));
    const status = /** @type {HTMLElement} */ (page.querySelector('.iq__status'));
    const chips = /** @type {HTMLElement} */ (page.querySelector('.iq__chips'));
    const host = /** @type {HTMLElement} */ (page.querySelector('.iq__answer'));
    /** @type {number | undefined} */
    let pending;

    /**
     * Show one prepared answer, after a short pause that stands in for the reading a real model would do.
     * @param {IqAnswer} answer
     */
    const ask = (answer) => {
      input.value = answer.q;
      status.textContent = 'Reading customer comments…';
      window.clearTimeout(pending);
      pending = window.setTimeout(
        () => {
          for (const old of host.querySelectorAll('.chart')) {
            forgetChart(old);
          }
          const result = buildIqAnswer(answer);
          host.replaceChildren(result);
          runCounts(result);
          for (const button of chips.querySelectorAll('button')) {
            button.setAttribute('aria-pressed', String(button.textContent === answer.q));
          }
          status.textContent = '';
          // Focus moves to the answer so that keyboard and screen reader users land on it.
          /** @type {HTMLElement} */ (result.querySelector('h2')).focus();
        },
        reducedMotion.matches ? 0 : 700,
      );
    };

    for (const answer of answers) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn--secondary';
      button.textContent = answer.q;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => ask(answer));
      item.append(button);
      chips.append(item);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const typed = input.value.trim();
      if (typed === '') {
        status.textContent = 'Type a question, or pick one below.';
        input.focus();
        return;
      }
      const answer = closestAnswer(typed, answers);
      if (answer) {
        ask(answer);
      } else {
        status.textContent = 'This demo has prepared answers only. Pick one of the questions below to see how Loyalty IQ responds.';
      }
    });
  }
}

/* ---------- Start ---------- */

setUpCounts();
drawDials();
setUpSpin();
drawCharts();
setUpIq();
showView(false);
window.addEventListener('hashchange', () => showView(true));
