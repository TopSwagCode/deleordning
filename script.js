(function () {
  'use strict';

  // -------------------------------------------------------------------------
  // CONFIG — edit here to change labels, years, or school holiday patterns
  // -------------------------------------------------------------------------
  const CONFIG = {
    child: 'Storm',
    parents: { ina: 'Ina', joshua: 'Joshua' },
    yearRange: [2027],
    defaultYear: 2027,
    vacationDays: 30,
    carriedVacationDays: 5,
    weekdayLabels: ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'],
    monthLabels: [
      'Januar', 'Februar', 'Marts', 'April', 'Maj', 'Juni',
      'Juli', 'August', 'September', 'Oktober', 'November', 'December',
    ],
    weekdayLabelsLong: [
      'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag',
      'Fredag', 'Lørdag', 'Søndag',
    ],
  };

  // -------------------------------------------------------------------------
  // Per-year school holiday & SFO data — Horsens Kommune
  // Format: [name, startMonth, startDay, endMonth, endDay]
  // SFO format: [startMonth, startDay, endMonth, endDay]
  // -------------------------------------------------------------------------
  const YEAR_DATA = {
    2027: {
      school: [
        ['Juleferie', 1, 1, 1, 4],
        ['Vinterferie', 2, 13, 2, 21],
        ['Påskeferie', 3, 20, 3, 29],
        ['Kristi Himmelfart', 5, 6, 5, 9],
        ['Pinseferie', 5, 15, 5, 17],
        ['Sommerferie', 6, 26, 8, 8],
        ['Efterårsferie', 10, 16, 10, 24],
        ['Juleferie', 12, 18, 12, 31],
      ],
      sfo: [
        [1, 1, 1, 4],       // Juleferie (fra 2026)
        [2, 13, 2, 21],     // Vinterferie
        [3, 20, 3, 29],     // Påskeferie (undtagen helligdage)
        [5, 6, 5, 6],       // Kristi Himmelfart (torsdag, fri ofte lukket)
        [6, 26, 7, 11],     // Sommerferie del 1
        [7, 31, 8, 8],      // Sommerferie del 2
        [10, 16, 10, 24],   // Efterårsferie
        [12, 18, 12, 31],   // Juleferie (undtagen helligdage)
      ],
    },
  };

  // -------------------------------------------------------------------------
  // Date utilities — all calculations done in UTC to avoid DST drift
  // -------------------------------------------------------------------------

  /**
   * ISO 8601 week number. Uses the Thursday-shift algorithm:
   * the week containing the Thursday of the current week is the week
   * that determines the ISO year and week number.
   */
  function getISOWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    // ISO weekday: Mon=1..Sun=7
    const dayNum = d.getUTCDay() || 7;
    // Shift to the Thursday of the current ISO week
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    // First day of the ISO year
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  }

  /** ISO weekday: Mon=1 .. Sun=7 */
  function getISODay(date) {
    const js = date.getDay(); // Sun=0..Sat=6
    return js === 0 ? 7 : js;
  }

  /** YYYY-MM-DD key for map lookups */
  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function addDays(date, days) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  /**
   * Anonymous Gregorian algorithm (Gauss / Meeus-Jones-Butcher variant)
   * to compute Easter Sunday for a given year.
   */
  function computeEaster(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  // -------------------------------------------------------------------------
  // Holidays — memoized per year
  // -------------------------------------------------------------------------
  const holidayCache = new Map();

  /**
   * Returns Map<YYYY-MM-DD, {name, type}> of Danish public holidays
   * and observances for a given calendar year.
   * type: 'holiday' (red) or 'observance' (brown, e.g. Grundlovsdag)
   */
  function getPublicHolidays(year) {
    if (holidayCache.has(year)) return holidayCache.get(year);

    const map = new Map();
    const add = (date, name, type) => {
      map.set(dateKey(date), { name, type });
    };

    const easter = computeEaster(year);

    // Fixed date holidays
    add(new Date(year, 0, 1), 'Nytårsdag', 'holiday');
    add(new Date(year, 11, 25), 'Juledag', 'holiday');
    add(new Date(year, 11, 26), '2. juledag', 'holiday');

    // Easter-relative holidays
    add(addDays(easter, -3), 'Skærtorsdag', 'holiday');
    add(addDays(easter, -2), 'Langfredag', 'holiday');
    add(easter, 'Påskedag', 'holiday');
    add(addDays(easter, 1), '2. påskedag', 'holiday');
    add(addDays(easter, 39), 'Kristi himmelfartsdag', 'holiday');
    add(addDays(easter, 49), 'Pinsedag', 'holiday');
    add(addDays(easter, 50), '2. pinsedag', 'holiday');

    // Observances (brown, not public holidays but marked)
    add(new Date(year, 5, 5), 'Grundlovsdag', 'observance');
    add(new Date(year, 11, 24), 'Juleaften', 'observance');
    add(new Date(year, 11, 31), 'Nytårsaften', 'observance');

    holidayCache.set(year, map);
    return map;
  }

  function getJoshuaPaidDaysOff(year) {
    const easter = computeEaster(year);
    return new Set([
      dateKey(addDays(easter, 40)),
      dateKey(new Date(year, 5, 5)),
      dateKey(new Date(year, 11, 24)),
      dateKey(new Date(year, 11, 31)),
    ]);
  }

  function isVacationWorkday(date) {
    const year = date.getFullYear();
    return getISODay(date) <= 5
      && getPublicHolidays(year).get(dateKey(date))?.type !== 'holiday'
      && !getJoshuaPaidDaysOff(year).has(dateKey(date));
  }

  function loadVacationDays(year) {
    try {
      const saved = JSON.parse(localStorage.getItem(`deleordning-vacation-${year}`) || '[]');
      if (!Array.isArray(saved)) return new Set();
      return new Set(saved.filter(key => {
        if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
        const [savedYear, month, day] = key.split('-').map(Number);
        const date = new Date(savedYear, month - 1, day);
        return savedYear === year && dateKey(date) === key && isVacationWorkday(date);
      }));
    } catch (error) {
      return new Set();
    }
  }

  function saveVacationDays() {
    const status = document.getElementById('vacation-storage-status');
    try {
      localStorage.setItem(`deleordning-vacation-${state.year}`, JSON.stringify([...state.vacationDays]));
      status.textContent = '';
    } catch (error) {
      status.textContent = 'Feriedagene kunne ikke gemmes i browseren.';
    }
  }

  function renderVacationBalance() {
    const total = CONFIG.vacationDays + CONFIG.carriedVacationDays;
    const used = state.vacationDays.size;
    document.getElementById('vacation-balance').textContent =
      `${used} brugt · ${total - used} tilbage · ${total} i alt`;
  }

  // -------------------------------------------------------------------------
  // School holidays — explicit per-year date ranges
  // -------------------------------------------------------------------------
  const schoolCache = new Map();

  function getSchoolHolidays(year) {
    if (schoolCache.has(year)) return schoolCache.get(year);
    const data = YEAR_DATA[year];
    if (!data) return [];
    const ranges = data.school.map(([name, sm, sd, em, ed]) => ({
      name,
      start: new Date(year, sm - 1, sd),
      end: new Date(year, em - 1, ed),
    }));
    schoolCache.set(year, ranges);
    return ranges;
  }

  /** Is the date inside any school holiday range? Returns name or null. */
  function getSchoolHolidayName(date, ranges) {
    const t = date.getTime();
    for (const r of ranges) {
      if (t >= r.start.getTime() && t <= r.end.getTime()) {
        return r.name;
      }
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // SFO — explicit per-year open ranges
  // -------------------------------------------------------------------------
  const sfoCache = new Map();

  function getSFORanges(year) {
    if (sfoCache.has(year)) return sfoCache.get(year);
    const data = YEAR_DATA[year];
    if (!data) return [];
    const ranges = data.sfo.map(([sm, sd, em, ed]) => ({
      start: new Date(year, sm - 1, sd),
      end: new Date(year, em - 1, ed),
    }));
    sfoCache.set(year, ranges);
    return ranges;
  }

  /** Is SFO open on this date? Checks against year's SFO open ranges. */
  function isSFOOpen(date, year) {
    if (getPublicHolidays(year).get(dateKey(date))?.type === 'holiday') return false;
    const ranges = getSFORanges(year);
    const t = date.getTime();
    for (const r of ranges) {
      if (t >= r.start.getTime() && t <= r.end.getTime()) return true;
    }
    return false;
  }

  // -------------------------------------------------------------------------
  // Parent assignment: 2,2,5,5 rotation
  // -------------------------------------------------------------------------

  /**
   * Mon/Tue → Ina, Wed/Thu → Joshua,
   * Fri/Sat/Sun → even ISO week → Ina, odd ISO week → Joshua.
   */
  function getParent(date) {
    const isoDay = getISODay(date); // 1..7
    if (isoDay === 1 || isoDay === 2) return 'ina';
    if (isoDay === 3 || isoDay === 4) return 'joshua';
    // Fri/Sat/Sun: depends on ISO week parity
    const week = getISOWeek(date);
    return week % 2 === 0 ? 'ina' : 'joshua';
  }

  // -------------------------------------------------------------------------
  // Stats — vacation days needed per parent
  // -------------------------------------------------------------------------

  function computeStats(year) {
    const holidays = getPublicHolidays(year);
    const paidDaysOff = getJoshuaPaidDaysOff(year);
    const schoolRanges = getSchoolHolidays(year);
    const ina = { withSfo: 0, withoutSfo: 0 };
    const joshua = { withSfo: 0, withoutSfo: 0 };

    const daysInYear = ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0) ? 366 : 365;
    for (let d = 0; d < daysInYear; d++) {
      const date = new Date(year, 0, 1 + d);
      const isoDay = getISODay(date);
      if (isoDay >= 6) continue; // weekends

      const parent = getParent(date);
      const isHoliday = holidays.get(dateKey(date))?.type === 'holiday';
      if (isHoliday) continue; // public holiday — already off work
      if (parent === 'joshua' && paidDaysOff.has(dateKey(date))) continue;

      const schoolName = getSchoolHolidayName(date, schoolRanges);
      if (!schoolName) continue; // school in session — no issue

      const bucket = parent === 'ina' ? ina : joshua;
      if (isSFOOpen(date, year)) {
        bucket.withSfo++;
      } else {
        bucket.withoutSfo++;
      }
    }
    return { ina, joshua };
  }

  function renderStats(year) {
    const container = document.getElementById('stats-section');
    if (!container) return;

    const stats = computeStats(year);
    const card = (name, cls, data) => `
      <div class="stats__card stats__card--${cls}">
        <h3 class="stats__name">${name}</h3>
        <div class="stats__row">
          <div class="stats__item">
            <div class="stats__number">${data.withoutSfo}</div>
            <div class="stats__label">uden SFO</div>
          </div>
          <div class="stats__divider">+</div>
          <div class="stats__item">
            <div class="stats__number stats__number--sfo">${data.withSfo}</div>
            <div class="stats__label">med SFO</div>
          </div>
          <div class="stats__divider">=</div>
          <div class="stats__item">
            <div class="stats__number stats__number--total">${data.withoutSfo + data.withSfo}</div>
            <div class="stats__label">i alt</div>
          </div>
        </div>
      </div>`;
    container.innerHTML = card('Ina', 'ina', stats.ina) + card('Joshua', 'joshua', stats.joshua);
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  function renderMonth(year, monthIdx, holidays, paidDaysOff, schoolRanges, today) {
    const article = document.createElement('article');
    article.className = 'month';
    article.setAttribute('aria-label', `${CONFIG.monthLabels[monthIdx]} ${year}`);

    const title = document.createElement('h3');
    title.className = 'month__title';
    title.textContent = `${CONFIG.monthLabels[monthIdx]} ${year}`;
    article.appendChild(title);

    // Header row: week-number corner + 7 weekday labels
    const head = document.createElement('div');
    head.className = 'month__head';
    head.setAttribute('aria-hidden', 'true');

    const corner = document.createElement('div');
    corner.className = 'month__head-cell month__weeknum-label';
    corner.textContent = '';
    head.appendChild(corner);

    for (const label of CONFIG.weekdayLabels) {
      const cell = document.createElement('div');
      cell.className = 'month__head-cell';
      cell.textContent = label;
      head.appendChild(cell);
    }
    article.appendChild(head);

    // Main grid: week numbers + day cells, row by row
    const grid = document.createElement('div');
    grid.className = 'month__grid';

    const firstOfMonth = new Date(year, monthIdx, 1);
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const firstDayISO = getISODay(firstOfMonth); // 1..7
    const leadingEmpty = firstDayISO - 1;

    // Total rows needed
    const totalCellsNeeded = leadingEmpty + daysInMonth;
    const rows = Math.ceil(totalCellsNeeded / 7);

    for (let row = 0; row < rows; row++) {
      // Week number cell (based on first real day of this row)
      // Find the first actual day in this row
      let weekRefDay = null;
      for (let col = 0; col < 7; col++) {
        const cellIndex = row * 7 + col;
        const dayNum = cellIndex - leadingEmpty + 1;
        if (dayNum >= 1 && dayNum <= daysInMonth) {
          weekRefDay = new Date(year, monthIdx, dayNum);
          break;
        }
      }

      const weekCell = document.createElement('div');
      weekCell.className = 'cell cell--weeknum';
      if (weekRefDay) {
        const wk = getISOWeek(weekRefDay);
        weekCell.textContent = String(wk);
        weekCell.setAttribute('aria-label', `Uge ${wk}`);
      }
      grid.appendChild(weekCell);

      // 7 day cells
      for (let col = 0; col < 7; col++) {
        const cellIndex = row * 7 + col;
        const dayNum = cellIndex - leadingEmpty + 1;

        if (dayNum < 1 || dayNum > daysInMonth) {
          const empty = document.createElement('div');
          empty.className = 'cell cell--empty';
          empty.setAttribute('aria-hidden', 'true');
          grid.appendChild(empty);
          continue;
        }

        const date = new Date(year, monthIdx, dayNum);
        const canTakeVacation = isVacationWorkday(date);
        const cell = document.createElement(canTakeVacation ? 'button' : 'div');
        if (canTakeVacation) cell.type = 'button';

        const parent = getParent(date);
        const isoDay = getISODay(date);
        const classes = ['cell', `cell--${parent}`];

        if (isoDay >= 6) {
          classes.push('cell--weekend');
        }

        const holidayInfo = holidays.get(dateKey(date));
        if (holidayInfo) {
          classes.push(holidayInfo.type === 'holiday' ? 'cell--holiday' : 'cell--observance');
        }
        const isPaidDayOff = paidDaysOff.has(dateKey(date));
        if (isPaidDayOff) classes.push('cell--paid-day-off');
        const key = dateKey(date);
        if (state.vacationDays.has(key)) classes.push('cell--vacation');

        const schoolName = getSchoolHolidayName(date, schoolRanges);
        if (schoolName) {
          classes.push('cell--school');
          if (isoDay <= 5 && isSFOOpen(date, year)) {
            classes.push('cell--sfo-open');
          }
        }

        if (sameDay(date, today)) {
          classes.push('cell--today');
        }

        cell.className = classes.join(' ');
        cell.textContent = String(dayNum);

        // Build aria-label
        const weekdayName = CONFIG.weekdayLabelsLong[getISODay(date) - 1];
        const parentName = CONFIG.parents[parent];
        const parts = [
          `${weekdayName} ${dayNum}. ${CONFIG.monthLabels[monthIdx].toLowerCase()} ${year}`,
          `hos ${parentName}`,
        ];
        if (holidayInfo) parts.push(holidayInfo.name);
        if (isPaidDayOff) parts.push('Joshua har fri med løn');
        if (schoolName) parts.push(schoolName);
        if (sameDay(date, today)) parts.push('i dag');
        cell.setAttribute('aria-label', parts.join(', '));
        cell.setAttribute('title', parts.slice(1).join(' · '));
        if (canTakeVacation) {
          cell.setAttribute('aria-pressed', state.vacationDays.has(key) ? 'true' : 'false');
          cell.setAttribute('aria-label', `${parts.join(', ')}, feriedag`);
          cell.addEventListener('click', () => {
            if (state.vacationDays.has(key)) state.vacationDays.delete(key);
            else state.vacationDays.add(key);
            const selected = state.vacationDays.has(key);
            cell.classList.toggle('cell--vacation', selected);
            cell.setAttribute('aria-pressed', selected ? 'true' : 'false');
            saveVacationDays();
            renderVacationBalance();
          });
        }

        grid.appendChild(cell);
      }
    }

    article.appendChild(grid);
    return article;
  }

  function renderYear(year) {
    const container = document.getElementById('year-grid');
    if (!container) return;

    container.textContent = '';
    const holidays = getPublicHolidays(year);
    const paidDaysOff = getJoshuaPaidDaysOff(year);
    const schoolRanges = getSchoolHolidays(year);
    const today = new Date();

    const frag = document.createDocumentFragment();
    for (let m = 0; m < 12; m++) {
      frag.appendChild(renderMonth(year, m, holidays, paidDaysOff, schoolRanges, today));
    }
    container.appendChild(frag);
    renderStats(year);
    renderVacationBalance();
  }

  // -------------------------------------------------------------------------
  // State & events
  // -------------------------------------------------------------------------

  function pickInitialYear() {
    const currentYear = new Date().getFullYear();
    if (CONFIG.yearRange.includes(currentYear)) return currentYear;
    return CONFIG.defaultYear;
  }

  const state = { year: pickInitialYear() };
  state.vacationDays = loadVacationDays(state.year);

  function setActiveButton(year) {
    const buttons = document.querySelectorAll('.year-nav button');
    buttons.forEach((btn) => {
      const isActive = Number(btn.dataset.year) === year;
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function handleYearNavClick(event) {
    const btn = event.target.closest('button[data-year]');
    if (!btn) return;
    const year = Number(btn.dataset.year);
    if (!CONFIG.yearRange.includes(year)) return;
    state.year = year;
    state.vacationDays = loadVacationDays(year);
    setActiveButton(year);
    renderYear(year);
  }

  function initLegendToggle() {
    const items = document.querySelectorAll('.legend__item[data-toggle]');
    const grid = document.getElementById('year-grid');
    items.forEach(item => {
      item.style.cursor = 'pointer';
      item.addEventListener('click', () => {
        const key = item.dataset.toggle;
        item.classList.toggle('legend__item--inactive');
        grid.classList.toggle(`hide-${key}`);
      });
    });
  }

  function init() {
    const nav = document.querySelector('.year-nav');
    if (nav) nav.addEventListener('click', handleYearNavClick);
    setActiveButton(state.year);
    renderYear(state.year);
    initLegendToggle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose a small testing surface for console spot-checks
  window.__deleordning = {
    getISOWeek,
    getISODay,
    computeEaster,
    getParent,
    getPublicHolidays,
    getSchoolHolidays,
    CONFIG,
  };
})();
