// ScrapScrap Lead Studio client.
// Every value from the API is written with textContent or a DOM property, never as HTML:
// business names, emails and log lines are scraped from third-party sites.
'use strict';

const PAGE_SIZE = 25;
const POLL_MS = 3000;
const ROUTE_LIMIT = 12;
const SAVED_FORM_KEY = 'scrapscrap.crawl';
const STATUSES = {
  new: 'New',
  verified: 'Email checked',
  needs_review: 'Needs review',
  wa_manual: 'Phone only',
  contacted: 'Contacted',
  do_not_contact: 'Do not contact'
};
// "Gym" [kw 1/3] × "Menteng, Jakarta" [district 2/14]: ...
const PROGRESS_LINE = /"([^"]+)" \[kw \d+\/\d+\] × "([^"]+)" \[district (\d+)\/(\d+)\]/;

const $ = id => document.getElementById(id);

const state = {
  meta: { countries: [], niches: [] },
  running: false,
  run: null,
  stored: 0,
  leads: [],
  page: 1,
  totalPages: 1,
  sort: '',
  draft: null,
  autoCities: '',
  visited: new Set(),
  visitedRun: '',
  startError: false,
  routeKey: '',
  logKey: '',
  facetKey: ''
};

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child != null));
  return node;
}

function option(value, label) {
  return el('option', { value, text: label });
}

function titleCase(text) {
  return String(text).replace(/-/g, ' ').replace(/(^|\s)\p{L}/gu, c => c.toUpperCase());
}

/** Only http(s) links are ever placed in an href; stored URLs come from scraped pages. */
function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch (_) {
    return null;
  }
}

async function api(path, options) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The Studio server answered ${res.status}.`);
  return data;
}

function sendJson(method, body) {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

let noticeTimer = null;
function notice(message, isBad = false) {
  const box = $('notice');
  box.textContent = message;
  box.classList.toggle('is-bad', isBad);
  box.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { box.hidden = true; }, 2800);
}

// ── Crawl targets ──────────────────────────────────────────────

function typedCities() {
  return $('ctl-cities').value.split(',').map(c => c.trim()).filter(Boolean);
}

function countryCities() {
  const country = state.meta.countries.find(c => c.name === $('ctl-country').value);
  return country ? country.cities : [];
}

function renderSuggestions() {
  const box = $('city-suggest');
  const chosen = typedCities().map(c => c.toLowerCase());
  const cities = countryCities().slice(0, ROUTE_LIMIT);
  box.replaceChildren();
  if (cities.length === 0) return;
  box.append('Add or remove: ');
  cities.forEach((city, i) => {
    const button = el('button', { type: 'button', class: 'linkbtn', text: city, 'aria-pressed': String(chosen.includes(city.toLowerCase())) });
    button.addEventListener('click', () => toggleCity(city));
    box.append(button, i < cities.length - 1 ? ', ' : '');
  });
}

function toggleCity(city) {
  const cities = typedCities();
  const index = cities.findIndex(c => c.toLowerCase() === city.toLowerCase());
  if (index === -1) cities.push(city);
  else cities.splice(index, 1);
  $('ctl-cities').value = cities.join(', ');
  onTargetsChanged();
}

function onCountryChanged() {
  const input = $('ctl-cities');
  // Replace the city list only when the user has not written their own.
  if (!input.value.trim() || input.value === state.autoCities) {
    state.autoCities = countryCities().slice(0, 3).join(', ');
    input.value = state.autoCities;
  }
  onTargetsChanged();
}

function onTargetsChanged() {
  if (!state.running) state.visited.clear(); // new targets, new route
  renderSuggestions();
  renderRoute();
}

function saveForm() {
  const form = $('crawl-form').elements;
  const saved = {
    country: form.country.value,
    niche: form.niche.value,
    cities: form.cities.value,
    minRating: form.minRating.value,
    minReviews: form.minReviews.value,
    visible: form.visible.checked
  };
  try { localStorage.setItem(SAVED_FORM_KEY, JSON.stringify(saved)); } catch (_) { /* storage is optional */ }
}

function restoreForm() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVED_FORM_KEY)); } catch (_) { /* ignore a corrupt entry */ }
  if (!saved || typeof saved !== 'object') return;
  const form = $('crawl-form').elements;
  for (const name of ['country', 'niche', 'cities', 'minRating', 'minReviews']) {
    if (typeof saved[name] === 'string' && saved[name]) form[name].value = saved[name];
  }
  form.visible.checked = saved.visible === true;
}

// ── Route strip and log ────────────────────────────────────────

function liveProgress(logs) {
  for (let i = logs.length - 1; i >= 0; i--) {
    const match = PROGRESS_LINE.exec(logs[i]);
    if (match) return { keyword: match[1], location: match[2], district: match[3], districts: match[4] };
  }
  return null;
}

function renderRoute(logs = []) {
  const cities = state.running && state.run ? state.run.cities : typedCities();
  const progress = state.running ? liveProgress(logs) : null;
  const liveCity = progress ? cities.find(c => progress.location.toLowerCase().includes(c.toLowerCase())) : null;
  // The engine rotates through cities, so "visited" is what the log has actually shown, not list order.
  // Marks stay after the run ends, until a new run starts or the targets change.
  const runId = state.running && state.run ? state.run.startedAt : state.visitedRun;
  if (runId !== state.visitedRun) { state.visited = new Set(); state.visitedRun = runId; }
  if (liveCity) state.visited.add(liveCity);
  const key = JSON.stringify([cities, liveCity, progress && progress.district, progress && progress.keyword, [...state.visited]]);
  if (key === state.routeKey) return liveCity;
  state.routeKey = key;

  const route = $('route');
  if (cities.length === 0) {
    route.replaceChildren(el('li', { class: 'route__none', text: 'Add a city to plan the route.' }));
    return null;
  }
  const items = cities.slice(0, ROUTE_LIMIT).map(city => {
    const isLive = city === liveCity;
    const isVisited = !isLive && state.visited.has(city);
    const detail = isLive ? `${progress.keyword}, district ${progress.district} of ${progress.districts}` : (isVisited ? 'visited' : '');
    const item = el('li', { class: isLive ? 'is-live' : (isVisited ? 'is-visited' : '') }, el('span', { class: 'place', text: city }), el('small', { text: detail }));
    if (isLive) item.setAttribute('aria-current', 'step');
    return item;
  });
  if (cities.length > ROUTE_LIMIT) {
    items.push(el('li', { class: 'route__none', text: `and ${cities.length - ROUTE_LIMIT} more` }));
  }
  route.replaceChildren(...items);
  return liveCity;
}

function renderLog(logs) {
  const key = `${logs.length}:${logs[logs.length - 1] || ''}`;
  if (key === state.logKey) return;
  state.logKey = key;

  const box = $('log');
  const wasAtEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 24;
  if (logs.length === 0) {
    box.replaceChildren(el('div', { class: 'quiet', text: 'Nothing has run yet. The engine reports here once a crawl starts.' }));
    $('log-count').textContent = '';
    return;
  }
  box.replaceChildren(...logs.map(line => {
    const isError = line.startsWith('[ERR]') || line.includes('[ERROR]');
    return el('div', { class: isError ? 'is-error' : (line.startsWith('[STUDIO]') ? 'is-studio' : ''), text: line });
  }));
  $('log-count').textContent = logs.length >= 200 ? 'Last 200 lines' : `${logs.length} lines`;
  if (wasAtEnd) box.scrollTop = box.scrollHeight;
}

// ── Engine state ───────────────────────────────────────────────

function setRunState(text, sign, canAct, routeText = text) {
  $('state-text').textContent = text;
  $('state-sign').className = `sign sign--${sign}`;
  const button = $('btn-crawl');
  button.disabled = !canAct;
  button.textContent = state.running ? 'Stop crawl' : 'Start crawl';
  button.className = `btn btn--wide ${state.running ? 'btn--stop' : 'btn--primary'}`;
  $('crawl-fields').disabled = state.running;
  const since = state.running && state.run ? new Date(state.run.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  $('route-state').textContent = state.running ? `Running since ${since}` : routeText;
}

function renderSummary(stats) {
  const count = n => Number(n || 0).toLocaleString();
  state.stored = stats.totalLeads || 0;
  $('summary').textContent = state.stored === 0
    ? 'No leads stored on this computer yet.'
    : `${count(stats.totalLeads)} stored on this computer. ${count(stats.leadsWithEmail)} have an email, ${count(stats.multiEmailLeads)} have several. Average rating ${stats.averageRating}.`;
}

function renderFacets(stats) {
  const key = JSON.stringify([stats.cities, stats.niches]);
  if (key === state.facetKey) return;
  state.facetKey = key;
  const fill = (id, anyLabel, values) => {
    const select = $(id);
    const current = select.value;
    select.replaceChildren(option('', anyLabel), ...(values || []).map(v => option(v, titleCase(v))));
    select.value = current;
  };
  fill('filter-city', 'Any city', stats.cities);
  fill('filter-niche', 'Any niche', stats.niches);
}

async function refreshStats() {
  let stats;
  try {
    stats = await api('/api/stats');
  } catch (_) {
    state.running = false;
    setRunState('Studio server is not answering', 'do_not_contact', false);
    return;
  }
  const wasRunning = state.running;
  state.running = Boolean(stats.isScraperActive);
  state.run = stats.run || null;

  const logs = Array.isArray(stats.recentLogs) ? stats.recentLogs : [];
  renderLog(logs);
  const liveCity = renderRoute(logs);
  renderSummary(stats);
  renderFacets(stats);
  const failed = !state.running && stats.lastExit && !stats.lastExit.stoppedByUser && stats.lastExit.code !== 0;
  if (state.running) setRunState(liveCity ? `Crawling ${liveCity}` : 'Crawling, starting up', 'live', true);
  else if (failed) setRunState('Last crawl failed', 'do_not_contact', true);
  else setRunState('Idle', 'idle', true, 'Planned from the targets, not running');
  // A start error from the last click stays until the next click; it is more specific.
  if (!state.startError && (state.running !== wasRunning || failed)) {
    $('crawl-error').textContent = `The last crawl stopped with an error (exit code ${stats.lastExit && stats.lastExit.code}). The engine log has the reason.`;
    $('crawl-error').hidden = !failed;
  }

  // New leads arrive while the engine runs; keep the table current unless a lead is being edited.
  if ((state.running || wasRunning) && !$('editor').open) loadLeads();
}

async function toggleCrawl(event) {
  event.preventDefault();
  const error = $('crawl-error');
  const button = $('btn-crawl');
  error.hidden = true;
  state.startError = false;
  button.disabled = true;
  try {
    if (state.running) {
      await api('/api/scrape/stop', { method: 'POST' });
    } else {
      const form = $('crawl-form').elements;
      if (typedCities().length === 0) throw new Error('Add at least one city to crawl.');
      saveForm();
      await api('/api/scrape/start', sendJson('POST', {
        country: form.country.value,
        cities: typedCities().join(','),
        niche: form.niche.value,
        minRating: form.minRating.value,
        minReviews: form.minReviews.value,
        headless: !form.visible.checked
      }));
    }
  } catch (err) {
    error.textContent = err.message;
    error.hidden = false;
    state.startError = true;
  }
  await refreshStats();
}

// ── Email check ────────────────────────────────────────────────

async function checkEmail(email, result) {
  if (!email) return;
  result.className = 'result';
  result.textContent = 'Asking DNS.';
  try {
    const data = await api('/api/verify', sendJson('POST', { email }));
    result.classList.add(data.deliverable ? 'is-good' : 'is-bad');
    result.textContent = data.deliverable
      ? `${data.email} looks reachable: ${data.domain} accepts mail.`
      : (data.domain ? `${data.domain} has no mail server, so this address cannot receive mail.` : 'Not a usable address: wrong format, a throwaway domain, or a blocked role account.');
  } catch (err) {
    result.classList.add('is-bad');
    result.textContent = `Could not check: ${err.message}`;
  }
}

// ── Lead table ─────────────────────────────────────────────────

function filterParams() {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData($('filters'))) {
    if (String(value).trim()) params.set(name, String(value).trim());
  }
  if (state.sort) params.set('sort', state.sort);
  return params;
}

async function loadLeads() {
  const params = filterParams();
  const exportLink = $('btn-export');
  exportLink.href = `/api/export/csv?${params}`;
  params.set('page', state.page);
  params.set('limit', PAGE_SIZE);

  let data;
  try {
    data = await api(`/api/leads?${params}`);
  } catch (err) {
    $('rows').replaceChildren(emptyRow('The leads could not be loaded', err.message));
    return;
  }
  state.leads = data.leads || [];
  state.page = data.page || 1;
  state.totalPages = data.totalPages || 1;
  const total = data.total || 0;

  renderRows();
  const first = total === 0 ? 0 : (state.page - 1) * PAGE_SIZE + 1;
  const last = Math.min(state.page * PAGE_SIZE, total);
  $('page-range').textContent = total === 0 ? '' : `${first.toLocaleString()} to ${last.toLocaleString()} of ${total.toLocaleString()}`;
  $('page-number').textContent = total === 0 ? '' : `${state.page} / ${state.totalPages}`;
  $('btn-prev').disabled = state.page <= 1;
  $('btn-next').disabled = state.page >= state.totalPages;
  exportLink.textContent = total === 0 ? 'Export as CSV' : `Export ${total.toLocaleString()} as CSV`;
  exportLink.toggleAttribute('aria-disabled', total === 0);
}

function emptyRow(title, body, action) {
  const cell = el('td', { class: 'empty', colSpan: 7 }, el('h3', { text: title }), el('p', { text: body }));
  if (action) cell.append(el('p', {}, action));
  return el('tr', { class: 'is-empty' }, cell);
}

function copyIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('aria-hidden', 'true');
  for (const [x, y] of [[5.5, 5.5], [2.5, 2.5]]) {
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', '8');
    rect.setAttribute('height', '8');
    rect.setAttribute('rx', '1');
    if (x === 5.5) rect.setAttribute('fill', '#fff');
    svg.prepend(rect);
  }
  return svg;
}

function leadRow(lead) {
  const emails = Array.isArray(lead.emails) ? lead.emails : [];
  const primary = lead.primaryEmail || emails[0] || '';
  const extra = emails.filter(e => e !== primary).length;
  const site = safeUrl(lead.websiteUrl);
  const rating = Number(lead.rating) || 0;

  const emailCell = el('td');
  if (primary) {
    const copy = el('button', { type: 'button', class: 'copy', title: 'Copy email', 'aria-label': `Copy ${primary}` }, copyIcon());
    copy.addEventListener('click', () => navigator.clipboard.writeText(primary).then(() => notice('Email copied'), () => notice('Copy was blocked by the browser', true)));
    emailCell.append(el('div', { class: 'cell-email' }, el('span', { class: 'mono', text: primary, title: primary }), copy));
    if (extra > 0) emailCell.append(el('span', { class: 'cell-sub', text: `and ${extra} more` }));
  } else {
    emailCell.append(el('span', { class: 'quiet', text: 'None found' }));
  }

  const status = lead.status || 'new';
  return el('tr', { 'data-id': lead.id },
    el('td', {},
      el('button', { type: 'button', class: 'cell-name', text: lead.businessName || 'Unnamed business', title: lead.businessName || '' }),
      el('span', { class: 'cell-sub', text: lead.contactPerson || '' }),
      el('span', { class: 'cell-sub only-narrow', text: lead.city || '' })),
    el('td', {},
      el('span', { class: 'place', text: lead.city || 'Unknown' }),
      el('span', { class: 'cell-sub', text: titleCase(lead.niche || '') })),
    el('td', { class: 'num' }, rating ? el('span', { class: 'mono', text: rating.toFixed(1) }) : el('span', { class: 'quiet', text: 'None' })),
    el('td', { class: 'num' }, el('span', { class: 'mono', text: (parseInt(lead.reviewCount, 10) || 0).toLocaleString() })),
    emailCell,
    el('td', {}, site
      ? el('a', { class: 'cell-site', href: site, target: '_blank', rel: 'noopener noreferrer', text: new URL(site).host.replace(/^www\./, '') })
      : el('span', { class: 'quiet', text: 'None' })),
    el('td', {}, el('span', { class: 'status' }, el('span', { class: `sign sign--${Object.hasOwn(STATUSES, status) ? status : 'new'}`, 'aria-hidden': 'true' }), Object.hasOwn(STATUSES, status) ? STATUSES[status] : status))
  );
}

function renderRows() {
  const rows = $('rows');
  if (state.leads.length > 0) {
    rows.replaceChildren(...state.leads.map(leadRow));
    return;
  }
  if (state.stored === 0) {
    rows.replaceChildren(emptyRow('No leads yet', 'Choose a country, a niche and some cities above, then press Start crawl. Businesses appear here as the engine finds them.'));
    return;
  }
  const clear = el('button', { type: 'button', class: 'btn btn--small', text: 'Clear filters' });
  clear.addEventListener('click', () => { $('filters').reset(); state.page = 1; loadLeads(); });
  rows.replaceChildren(emptyRow('Nothing matches these filters', 'Loosen a filter or clear them all to see every lead again.', clear));
}

function setSort(header) {
  const key = header.dataset.sort;
  state.sort = state.sort === key ? '' : key;
  for (const th of document.querySelectorAll('th[data-sort]')) {
    if (th.dataset.sort === state.sort) th.setAttribute('aria-sort', state.sort === 'name' ? 'ascending' : 'descending');
    else th.removeAttribute('aria-sort');
  }
  state.page = 1;
  loadLeads();
}

// ── Lead editor ────────────────────────────────────────────────

function setLink(id, url) {
  const link = $(id);
  const safe = safeUrl(url);
  link.hidden = !safe;
  if (safe) link.href = safe;
  else link.removeAttribute('href');
}

function renderOthers() {
  const primary = $('edit-email').value.trim();
  const others = state.draft.emails.filter(e => e !== primary);
  if (others.length === 0) {
    $('others').replaceChildren(el('li', { class: 'quiet', text: 'No other emails were found.' }));
    return;
  }
  $('others').replaceChildren(...others.map(email => {
    const promote = el('button', { type: 'button', class: 'linkbtn', text: 'Make primary' });
    promote.addEventListener('click', () => { $('edit-email').value = email; renderOthers(); });
    const remove = el('button', { type: 'button', class: 'linkbtn', text: 'Remove', 'aria-label': `Remove ${email}` });
    remove.addEventListener('click', () => { state.draft.emails = state.draft.emails.filter(e => e !== email); renderOthers(); });
    return el('li', {}, el('span', { class: 'mono', text: email, title: email }), el('div', {}, promote, remove));
  }));
}

function openEditor(id) {
  const lead = state.leads.find(l => l.id === id);
  if (!lead) return;
  const emails = Array.isArray(lead.emails) ? lead.emails.slice() : [];
  state.draft = { id: lead.id, emails };

  const form = $('editor-form').elements;
  for (const name of ['businessName', 'city', 'niche', 'phone', 'contactPerson', 'websiteUrl', 'notes']) {
    form[name].value = lead[name] || '';
  }
  form.primaryEmail.value = lead.primaryEmail || emails[0] || '';

  const status = lead.status || 'new';
  const select = $('edit-status');
  select.replaceChildren(...Object.entries(STATUSES).map(([value, label]) => option(value, label)));
  if (!Object.hasOwn(STATUSES, status)) select.append(option(status, status));
  select.value = status;

  $('editor-title').textContent = lead.businessName || 'Unnamed business';
  setLink('link-site', lead.websiteUrl);
  setLink('link-maps', lead.mapsUrl);
  $('edit-check').textContent = '';
  $('editor-error').hidden = true;
  disarmDelete();
  renderOthers();
  $('editor').showModal();
}

function disarmDelete() {
  const button = $('btn-delete');
  button.textContent = 'Delete lead';
  delete button.dataset.armed;
}

async function saveLead(event) {
  event.preventDefault();
  const form = $('editor-form').elements;
  const primary = form.primaryEmail.value.trim();
  const emails = state.draft.emails.slice();
  if (primary && !emails.includes(primary)) emails.unshift(primary);
  const updates = { primaryEmail: primary, emails, status: form.status.value };
  for (const name of ['businessName', 'city', 'niche', 'phone', 'contactPerson', 'websiteUrl', 'notes']) {
    updates[name] = form[name].value.trim();
  }
  if (updates.websiteUrl && !safeUrl(updates.websiteUrl)) {
    return showEditorError('The website must start with http:// or https://');
  }
  await editorRequest(sendJson('PUT', updates), 'Lead saved');
}

async function deleteLead() {
  const button = $('btn-delete');
  if (!button.dataset.armed) {
    button.dataset.armed = 'true';
    button.textContent = 'Delete for good?';
    return;
  }
  await editorRequest({ method: 'DELETE' }, 'Lead deleted');
}

async function editorRequest(options, doneMessage) {
  try {
    await api(`/api/leads/${encodeURIComponent(state.draft.id)}`, options);
  } catch (err) {
    return showEditorError(err.message);
  }
  $('editor').close();
  notice(doneMessage);
  loadLeads();
  refreshStats();
}

function showEditorError(message) {
  const error = $('editor-error');
  error.textContent = message;
  error.hidden = false;
}

// ── Start ──────────────────────────────────────────────────────

function wireEvents() {
  $('crawl-form').addEventListener('submit', toggleCrawl);
  $('ctl-country').addEventListener('change', onCountryChanged);
  $('ctl-cities').addEventListener('input', onTargetsChanged);

  $('check-form').addEventListener('submit', event => {
    event.preventDefault();
    checkEmail($('check-input').value.trim(), $('check-result'));
  });

  let searchTimer = null;
  const applyFilters = () => { state.page = 1; loadLeads(); };
  $('filters').addEventListener('submit', event => event.preventDefault());
  $('filters').addEventListener('change', applyFilters);
  $('filters').elements.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applyFilters, 250);
  });

  for (const th of document.querySelectorAll('th[data-sort]')) {
    th.querySelector('button').addEventListener('click', () => setSort(th));
  }
  $('rows').addEventListener('click', event => {
    const row = event.target.closest('tr[data-id]');
    if (row && !event.target.closest('a, .copy')) openEditor(row.dataset.id);
  });
  $('btn-prev').addEventListener('click', () => { state.page -= 1; loadLeads(); });
  $('btn-next').addEventListener('click', () => { state.page += 1; loadLeads(); });
  $('btn-export').addEventListener('click', event => {
    if (event.currentTarget.hasAttribute('aria-disabled')) event.preventDefault();
  });

  const editor = $('editor');
  $('editor-form').addEventListener('submit', saveLead);
  $('btn-delete').addEventListener('click', deleteLead);
  $('btn-cancel').addEventListener('click', () => editor.close());
  $('btn-check-primary').addEventListener('click', () => checkEmail($('edit-email').value.trim(), $('edit-check')));
  $('edit-email').addEventListener('input', renderOthers);
}

async function start() {
  wireEvents();
  $('filter-status').append(...Object.entries(STATUSES).map(([value, label]) => option(value, label)));
  try {
    state.meta = await api('/api/meta');
  } catch (_) {
    setRunState('Studio server is not answering', 'do_not_contact', false);
    return;
  }
  $('ctl-country').append(...state.meta.countries.map(c => option(c.name, titleCase(c.name))));
  $('ctl-niche').append(...state.meta.niches.map(n => option(n.slug, titleCase(n.label))));
  restoreForm();
  onCountryChanged();

  await refreshStats();
  await loadLeads();
  setInterval(refreshStats, POLL_MS);
}

start();
