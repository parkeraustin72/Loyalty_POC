// @ts-check
/*
 * Fidelity Loyalty 2.0 demo: behaviour.
 *
 * The page content is static HTML. This file only does four things:
 *   1. Switches between role views and their pages, driven by the URL hash (so every view has a link).
 *   2. Draws the line and bar charts from the JSON embedded next to each chart.
 *   3. Shows a "demo only" message when an action button is pressed. Nothing is saved anywhere.
 *   4. Validates the demo forms inline.
 */
'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SITE_TITLE = 'Fidelity Loyalty 2.0 demo';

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
 * Draw every chart from its embedded JSON, and draw it again whenever its container changes width
 * (the window is resized, or its view is shown for the first time).
 */
function drawCharts() {
  /** @type {Map<Element, { cfg: ChartConfig, width: number }>} */
  const charts = new Map();

  const observer = new ResizeObserver((entries) => {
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

  for (const figure of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-chart]'))) {
    const source = figure.querySelector('script[type="application/json"]');
    if (!source) {
      continue;
    }
    charts.set(figure, { cfg: JSON.parse(source.textContent || '{}'), width: 0 });
    observer.observe(figure);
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

/* ---------- Start ---------- */

drawCharts();
showView(false);
window.addEventListener('hashchange', () => showView(true));
