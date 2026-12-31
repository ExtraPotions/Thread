// ==UserScript==
// @name         Thread for Reddit
// @namespace    expDARE.ExtraPotions.THREAD
// @version      5.0.0
// @description  Your Reddit, refined. Reading, layout and local personal context for modern Reddit.
// @author       expDARE
// @license      MIT
// @icon         https://raw.githubusercontent.com/ExtraPotions/Thread/main/assets/thread-gem.svg
// @homepageURL  https://github.com/ExtraPotions/Thread
// @supportURL   https://github.com/ExtraPotions/Thread/issues
// @updateURL    https://github.com/ExtraPotions/Thread/releases/latest/download/thread.user.js
// @downloadURL  https://github.com/ExtraPotions/Thread/releases/latest/download/thread.user.js
// @match        https://www.reddit.com/*
// @match        https://sh.reddit.com/*
// @match        https://old.reddit.com/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_xmlhttpRequest
// @connect      api.github.com
// ==/UserScript==
// Thread notes: ["A new look: one menu, cut from the metal of Thread's icon, that unfolds from its tab. News appears in it too.","Sync keeps read posts, filters, tags, notes and collections the same on all your devices, for each Reddit account, through a small service of your own or a file. Off until you set it up under System.","Reduce Motion also stills what Thread moves on Reddit's pages.","Gone: settings pasted as text. Settings, notes and collections still go out and come in as a file."]

// Copyright (c) 2026 expDARE
// MIT License. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
// associated documentation files (the "Software"), to deal in the Software without restriction, including without
// limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the
// Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of
// the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
// THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
// TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

(() => {
'use strict';
/* What a product keeps. Everything is in the script manager: all tabs share it, and no site can read it there.

   A Reset begins anew under other names: from then on every name has the number of that Reset in front. What stands under
   an older one is read by nobody again, whoever saved it and whenever, and it is deleted: at once, and each time a page
   loads. A page saves nothing more once it sees that there was a Reset. Where that can't be read nothing is saved
   either. And a value that could not be read is not saved over: the new one was made without knowing it. All this holds
   only as long as every name goes through here. */
const ExpKeep = (() => {
  // Made anew by the script itself: in some browsers structuredClone returns an object of the page, out of the script's reach.
  const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  // older: the name an earlier version had for its count of Resets. Tabs that still run that version look there, so it goes
  // along. stays(key): what outlives a Reset.
  function open(id, { older, stays = () => false } = {}) {
    const COUNT = `exp:resets:${id}`, SINCE = `exp:since:${id}`, counts = older ? [COUNT, older] : [COUNT], number = key => Number(GM_getValue(key, 0)) || 0, state = () => [...counts, SINCE].map(number);
    let misses = 0, loaded = null, since = 0, resets = 0, heard = false, refused = null, listed = null, sign = ''; const unknown = new Set(), missed = () => { misses++; };
    try { const now = state(); since = now.at(-1); resets = since || now.reduce((sum, value) => sum + value); loaded = now.join(); } catch {}
    const front = since ? `exp:${since}:` : '', name = key => stays(key) ? key : front + key, before = key => (Number(/^exp:(\d+):/.exec(key)?.[1]) || 0) < number(SINCE);
    // sign: a name that had a value when it was last read or saved. As long as it has one, a list without it is no list.
    const list = () => { const all = GM_listValues(); if (sign && !all.includes(sign) && GM_getValue(sign) !== undefined) throw Error('Not all names'); return all; };
    const names = start => { try { return list().filter(key => key.startsWith(front + start)).map(key => key.slice(front.length)); } catch { missed(); return []; } };
    // A manager that failed may say nothing: then the name is on its list, but has no value. One list does for all that is read in a row.
    const inList = key => { if (typeof GM_listValues !== 'function') return false; if (!listed) { listed = new Set(list()); queueMicrotask(() => { listed = null; }); } return listed.has(key); };
    function read(key, fallback) {
      let value; unknown.add(key);
      try { value = GM_getValue(name(key)); if (value !== undefined) sign = name(key); if (value !== undefined || !inList(name(key))) unknown.delete(key); } catch {}
      if (unknown.has(key)) missed();
      return value ?? fallback;
    }
    // What run() gives, or null when something could not be read on the way: that is not the same as nothing being there.
    function sure(run) { const had = misses, value = run(); return misses === had ? value : null; }
    const outdated = () => { try { return state().join() !== loaded; } catch { return false; } };
    // What is left from before the last Reset. A list without the count is no list.
    function left() { const all = GM_listValues(); if (!all.includes(COUNT)) throw Error('Not all names'); return all.filter(key => before(key) && ![...counts, SINCE].includes(key) && !stays(key)); }
    const sweep = () => { try { left().forEach(key => GM_deleteValue(key)); } catch {} };
    if (since) sweep();
    // Since a Reset this page did not know of, what it saved after it goes as well.
    function refuse() { if (!heard) { heard = true; sweep(); } refused?.(); return false; }
    // True once the value has arrived. Not before a value that could not be read has been read.
    function set(key, value) {
      if (outdated()) return refuse();
      if (unknown.has(key)) return false;
      try { state(); listed = null; GM_setValue(name(key), copy(value)); if (JSON.stringify(GM_getValue(name(key))) !== JSON.stringify(value)) return false; sign = name(key); return true; } catch { return false; }
    }
    // True once it is gone.
    function remove(key) {
      if (outdated()) return refuse();
      try { state(); listed = null; GM_deleteValue(name(key)); if (GM_getValue(name(key)) !== undefined || inList(name(key))) return false; unknown.delete(key); return true; } catch { return false; }
    }
    // Throws when the Reset can't be noted, or the manager doesn't name what it has: then nothing has changed. And when
    // something could not be deleted: it is out of use, but still there.
    function reset() {
      const was = state(), put = values => [...counts, SINCE].forEach((key, index) => { GM_setValue(key, values[index]); if (number(key) !== values[index]) throw Error('Reset not counted'); });
      try { put([...was.slice(0, -1).map(value => value + 1), Math.max(Date.now(), was.at(-1) + 1)]); left(); } catch (error) { try { put(was); } catch {} throw error; }
      sweep(); if (left().length) throw Error('Something is left');
    }
    // name: what a value is called in the manager. resets: the number of the last Reset before the page loaded, 0 when there
    // was none. unread: that could not be read. missed: for a product that reads on its own and could not. onRefused: told of
    // every value that was not saved because of a Reset.
    return Object.freeze({ name, read, set, remove, names, sure, missed, reset, outdated, resets, unread: loaded === null, onRefused(run) { refused = run; } });
  }
  return Object.freeze({ open, copy });
})();

/* The one merge rule of Sync, used by the products and by the sync service (service/), so that every copy ends up the same.

   Records are grouped as { kind: { id: { value, at } } }; at is the device's time of the last change in milliseconds. What was
   removed is noted under _deleted as { "<kind> <id>": { id, at } } and forgotten after 90 days. A record without a time counts
   as 0: it fills a gap and never replaces anything. */
const ExpMerge = (() => {
  const DELETED = '_deleted', KEPT_MS = 90 * 24 * 60 * 60 * 1000, UNSAFE = new Set(['__proto__', 'prototype', 'constructor']);
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const stamp = record => Number(record?.at) || 0;
  const names = group => plain(group) ? Object.keys(group).filter(name => !UNSAFE.has(name)) : [];

  // Puts incoming into local; of two with the same time local's stays. changed: whether the result differs from local. When it
  // does not, nothing has to be written, and that keeps two devices from echoing each other.
  function merge(local, incoming, now = Date.now()) {
    const records = Object.create(null), oldest = now - KEPT_MS;
    for (const kind of names(local)) { records[kind] = Object.create(null); for (const id of names(local[kind])) records[kind][id] = local[kind][id]; }
    const deleted = records[DELETED] ||= Object.create(null); let changed = false;
    for (const key of names(incoming?.[DELETED])) {
      const at = stamp(incoming[DELETED][key]); if (at <= oldest || at <= stamp(deleted[key])) continue;
      deleted[key] = { id: key, at }; changed = true;
    }
    for (const kind of names(incoming)) {
      if (kind === DELETED) continue;
      for (const id of names(incoming[kind])) {
        const record = incoming[kind][id], mine = records[kind]?.[id], gone = deleted[kind + ' ' + id], at = stamp(record);
        if (!plain(record) || gone && stamp(gone) >= at || mine && stamp(mine) >= at) continue;
        (records[kind] ||= Object.create(null))[id] = record; changed = true;
      }
    }
    // A record that is not newer than its removal goes; one saved again afterwards stays.
    for (const kind of Object.keys(records)) {
      if (kind === DELETED) continue;
      for (const id of Object.keys(records[kind])) { const gone = deleted[kind + ' ' + id]; if (gone && stamp(records[kind][id]) <= stamp(gone)) { delete records[kind][id]; changed = true; } }
      if (!Object.keys(records[kind]).length) delete records[kind];
    }
    // Forgetting an old removal is not a change worth another round.
    for (const key of Object.keys(deleted)) if (stamp(deleted[key]) <= oldest) delete deleted[key];
    if (!Object.keys(deleted).length) delete records[DELETED];
    return { records, changed };
  }
  return Object.freeze({ DELETED, plain, merge });
})();

/* Sync: the same records on every device that has the same address entered, the address of the person's own sync service
   (service/). Without one it does nothing: nothing is compared, kept or sent.

   A change gets the time it was noticed at, and the later one wins everywhere (merge.js). A device that joins takes what the
   others have agreed on; what only it has is added. Every account has a state of its own: what this device last knew of it.
   Only the records of the account that is signed in are sent and taken; what else the service holds is nobody's removal here.

   ExpSync.create({ id, keep,
     route,                    where the service keeps this product's records, such as '/ward'
     part,                     the name of a second set of the same product: Dropper on Kick
     account(), waiting,       whose records they are, '' while nobody is known, and what is said meanwhile
     kinds,                    { name: { time(value), blank(value, id), fixed } }: the time a record brings along, if it has one;
                               whether it is only a default; and fixed: all ids there are, where the product alone knows them, so
                               that none is ever removed
     read(account),            what the product holds, { name: { id: value } }: without a kind it has nothing saved of, also when
                               it has a default for it, and null instead of it all while that can't be read or saved. What
                               keep could not read is noticed here
     write(account, values, differs)  saves what the devices agreed on, each kind from the oldest change to the newest; differs
                               names the kinds that are not as they were. False when something was not saved
     rows(), leads(), looked() rows of the product's own; whether this tab's report counts more than another's; called with every
                               look, and once when the address is gone }) */
const ExpSync = (() => {
  const { DELETED, plain, merge } = ExpMerge, FIRST_MS = 3000, LOOK_MS = 5000, SOON_MS = 2000, ANSWER_MS = 15000, LATE_MS = 5000, QUICK_MS = 2000, SLACK_MS = 100, REPORT_MS = 5 * 60 * 1000, QUIET_MS = 12 * 60 * 1000, AHEAD_MS = 24 * 60 * 60 * 1000, CLOCK_MS = 60 * 1000, REFUSED = 'The script manager refused to read or save.';
  const ADDRESS = /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w.~-]+)*$/i, stamp = record => Number(record?.at) || 0;
  const sorted = value => Array.isArray(value) ? value.map(sorted) : plain(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b) || JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
  // For a product that has lost what it had: that was not removed. The device joins anew, and everything comes back from the others.
  // False when something of it may still be there. The address and the device's number are read first: a list without one that is there
  // is no list (keep.js).
  const forget = (keep, id, part) => Boolean(keep.sure(() => { for (const what of ['address', 'device']) keep.read(`exp:v1:${id}-sync:${what}`); return keep.names(`exp:v1:${id}-sync:state${part ? '-' + part : ''}:`); })?.every(key => keep.remove(key)));

  function create(options) {
    const { id, keep, route, part, kinds, account } = options, name = what => `exp:v1:${id}-sync:${what}`, own = what => name(part ? `${what}-${part}` : what), product = part ? `${id}-${part}` : id;
    const address = () => String(keep.read(name('address'), '') || ''), place = user => `${own('state')}:${user}`;
    // ahead: by how much this device's clock is before the service's, as far as that is known. Every time given here is the service's.
    // timed: once that is known. due: when the next look is to be; woke: when one came long after that, because the page had been asleep.
    let stopped = true, busy = false, again = false, timer = 0, soon = 0, due = 0, woke = 0, seen = null, told = null, facts = null, ahead = 0, timed = false, fastest = QUICK_MS, self = '', reported = 0, changed = () => {};
    const clock = () => Date.now() - ahead;
    const say = (value, tone, sub) => { told = { value, tone, sub }; changed(); };

    // What the product holds, or null when something of it can't be read: what is missing then was not removed.
    const holds = user => keep.sure(() => options.read(user));
    // Compares what the product holds with what was last known. What is known already is newer than the copy it was made from, even
    // when this device's clock is slow. So is what was removed and is there again: somebody put it back, by an undo or an import.
    // Something new has the time it brings along; else the time of now, or next to none on a device that joins: there it must
    // not beat what the others have agreed on. Nothing comes from the future: a time that is more than most ahead was given while
    // a clock was wrong. That is looked at only when this one has just been compared; else it may be the one that is slow.
    function notice(user, most = Infinity) {
      const [held, saved] = keep.sure(() => [options.read(user), keep.read(place(user), null)]) || []; if (!held) return null;
      const joins = !plain(saved), state = joins ? {} : ExpKeep.copy(saved), now = clock(), after = record => Math.max(now, stamp(record) + 1);
      // The state is there, so a list of names without it is no list.
      if (!joins && !keep.names(place(user)).includes(place(user))) return null;
      let found = false;
      for (const [what, { time, blank, fixed }] of Object.entries(kinds)) {
        const kind = `${user}/${what}`, known = state[kind] ||= {}, have = held[what];
        // Nothing is saved where something was known. That is no removal, which leaves an empty record behind, but for example a Reset
        // of an older version that knows of no Sync. It is forgotten here, and comes back from the others.
        if (!have) { if (Object.keys(known).length) { state[kind] = {}; found = true; } continue; }
        for (const [key, value] of Object.entries(have)) {
          if (known[key] && same(known[key].value, value)) continue;
          const gone = state[DELETED]?.[`${kind} ${key}`];
          known[key] = { value, at: known[key] ? after(known[key]) : gone ? after(gone) : time ? Number(time(value)) || 0 : blank?.(value, key) ? 0 : joins ? 1 : now }; found = true;
        }
        if (!fixed) for (const key of Object.keys(known)) if (!Object.hasOwn(have, key)) { (state[DELETED] ||= {})[`${kind} ${key}`] = { id: `${kind} ${key}`, at: after(known[key]) }; delete known[key]; found = true; }
      }
      for (const group of Object.values(state)) for (const record of Object.values(group)) if (stamp(record) > now + most) { record.at = now; found = true; }
      found ||= joins; return !found || keep.set(place(user), state) ? { state, found } : null;
    }
    // Gives the product what was agreed on; of what is fixed only what this version knows, the rest belongs to a newer one. What
    // the product made of it is what is known from now on, so that it does not look like a change made here. When something was
    // not saved or not removed nothing is remembered, and the next time tries again.
    function take(user, records) {
      const before = holds(user), names = Object.keys(kinds); if (!before) return false;
      const agreed = what => Object.entries(records[`${user}/${what}`] || {}).filter(([key]) => !kinds[what].fixed || kinds[what].fixed.includes(key)).sort(([a, one], [b, other]) => stamp(one) - stamp(other) || (a < b ? -1 : 1));
      const values = Object.fromEntries(names.map(what => [what, Object.fromEntries(agreed(what).map(([key, record]) => [key, record.value]))])), differs = names.filter(what => !same(before[what] || {}, values[what]));
      if (differs.length && !options.write(user, values, differs)) return false;
      const held = differs.length ? holds(user) : before; if (!held) return false;
      if (differs.some(what => Object.keys(held[what] || {}).some(key => !Object.hasOwn(values[what], key)))) return false;
      for (const what of differs) for (const [key, record] of agreed(what)) if (Object.hasOwn(held[what] || {}, key)) record.value = held[what][key];
      return keep.set(place(user), records);
    }
    // From outside: of this account only. A time more than a day ahead would win for good, and what is fixed can't be removed.
    function sane(records, user) {
      const latest = clock() + AHEAD_MS, mine = name => name.startsWith(user + '/'), stays = key => Object.entries(kinds).some(([what, { fixed }]) => fixed && key.slice(0, key.indexOf(' ')).endsWith('/' + what));
      return Object.fromEntries(Object.entries(plain(records) ? records : {}).filter(([kind, group]) => plain(group) && (kind === DELETED || mine(kind))).map(([kind, group]) =>
        [kind, Object.fromEntries(Object.entries(group).filter(([key, record]) => Number.isFinite(record?.at) && record.at >= 0 && record.at <= latest && (kind === DELETED ? mine(key) && !stays(key) : record.value !== undefined)))]));
    }

    // For a file there is no other clock to compare with. A time more than a day ahead would not be taken by anybody.
    function known(user) { const now = user && notice(user, AHEAD_MS); if (!now) throw Error(user ? REFUSED : options.waiting); return now; }
    // A page that was asleep gets an old answer, or its next timer, before it has heard of what other tabs have saved since. It would
    // save what it knew before over that. So it does nothing with it, and looks and asks again a moment later.
    const late = time => Date.now() - time > LATE_MS, wakes = () => { const slept = Boolean(due) && late(due); if (slept) woke = Date.now(); due = 0; return slept; };
    const ask = (method, where, data) => { let limit = 0; return new Promise((resolve, reject) => {
      const since = Date.now(), ends = run => value => late(since + ANSWER_MS) && (since < woke || due && late(due)) ? reject(Object.assign(Error('Asleep'), { asleep: true })) : run(value);
      // A script manager that was started again meanwhile says nothing any more, not even that the time is up.
      limit = setTimeout(ends(() => reject(Error('Timed out'))), ANSWER_MS + LATE_MS);
      GM_xmlhttpRequest({ method, url: address() + where, data, headers: { 'Content-Type': 'application/json' }, anonymous: true, timeout: ANSWER_MS,
        onload: ends(({ status, responseText }) => { fastest = Math.min(fastest, Date.now() - since); try { if (status !== 200) throw Error('Status ' + status); resolve(JSON.parse(responseText)); } catch (error) { reject(error); } }), onerror: ends(() => reject(Error('Not reached'))), ontimeout: ends(() => reject(Error('Timed out'))) });
    }).finally(() => clearTimeout(limit)); }, post = (what, body) => ask('POST', route + what, JSON.stringify(body));
    // The service's time, before anything is noticed or saved. A page hears of what other tabs have saved before it gets the answer to
    // what it asked later, as long as it is awake. An answer that took longer than the fastest on this page may have waited for a page
    // that slept or stood still, however shortly; so it asks again.
    // shortcut: the fifth answer counts, however long it took, and the fastest is measured anew: the connection has become a slower one.
    async function time() { for (let tries = 1; ; tries++) { const since = Date.now(), answer = await ask('GET', '/'); if (Date.now() - since < fastest + SLACK_MS) return answer; if (tries === 5) { fastest = Infinity; return answer; } } }
    const refused = () => say('Not Saved', 'bad', REFUSED);
    async function sync() {
      const user = account(), home = address(); if (stopped || !home) return;
      if (!user) return say('Waiting', 'warn', options.waiting);
      if (busy) { again = true; return; }
      busy = true;
      // After an answer: what time the service has, and whether it is still about the same account and address.
      function current({ now }) {
        const off = Date.now() - now; ahead = Math.abs(off) > CLOCK_MS ? off : 0; timed = true;
        if (stopped || !address()) return false;
        if (account() === user && address() === home) return true;
        again = true; return false;
      }
      try {
        // Its time first: what has changed here gets one now, and nobody knows how long this clock has been wrong.
        if (!current(await time())) return;
        const before = notice(user, CLOCK_MS); if (!before) return refused();
        const answer = await post('/sync', { records: before.state }); if (!plain(answer?.records)) throw Error('Not a sync service');
        if (!current(await time())) return;
        // The product may have saved something meanwhile. The service has everything that was sent, so of two with the same time
        // its record counts: all devices end up with the same one.
        const now = notice(user, CLOCK_MS); if (!now || !take(user, merge(sane(answer.records, user), now.state, clock()).records)) return refused();
        if (now.found) again = true;
        say('Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      } catch ({ asleep }) {
        if (asleep) { again = true; return; }
        if (account() === user) notice(user); say('Not Reached', 'bad', 'This device keeps working on its own.');
      }
      finally { busy = false; if (again) { again = false; later(); } }
    }
    function later() { clearTimeout(soon); soon = setTimeout(sync, SOON_MS); }

    // The report Diagnostics shows, for the service to keep: at most every five minutes for the device, whichever tab it is from.
    // Where one tab counts more than the others, these send theirs only once that one has gone quiet.
    async function report(now = false) {
      const age = Date.now() - (reported || Number(keep.read(own('reported'), 0)) || 0), every = options.leads?.() === false ? QUIET_MS : REPORT_MS;
      if (stopped || !address() || !now && age >= 0 && age < every) return;
      reported = keep.set(own('reported'), Date.now()) ? 0 : Date.now();
      try { await post('/diagnostics', { device: device(), label: label(), account: account(), report: facts() }); } catch { /* the next one is not far */ }
    }
    // The same one for as long as the page is open, also where it can't be saved: else this device would take itself for another.
    function device() {
      if (!self) { self = String(keep.read(name('device'), '')); if (!/^[a-z0-9]{16,32}$/.test(self)) keep.set(name('device'), self = random()); }
      return self;
    }
    const chosen = () => String(keep.read(name('device-name'), '') || '');
    function kindOfDevice() { const agent = navigator.userAgent || ''; return /iPad/.test(agent) || /Macintosh/.test(agent) && navigator.maxTouchPoints > 1 ? 'iPad' : (agent.match(/iPhone|Android|Windows|Macintosh|CrOS|Linux/) || ['Unknown'])[0]; }
    const label = () => chosen() || kindOfDevice();

    // Changes are looked for while the page is on screen; the first time, and when somebody else has signed in, in any case. Not while the
    // service is being asked for its time for the first time: a change would get the time of a clock that may be wrong.
    function look() {
      clearTimeout(timer); timer = 0; options.looked?.(); if (stopped) return;
      if (!address()) { if (told) { told = null; changed(); } return; }
      const slept = wakes(), next = slept ? FIRST_MS : LOOK_MS; due = Date.now() + next; timer = setTimeout(look, next); const user = account();
      if (user !== seen) { seen = user; sync(); } else if (!slept && !document.hidden && user && (timed || !busy) && notice(user)?.found) later();
      if (!document.hidden || options.leads?.()) report();
    }
    // Shown again, or given an address: at once.
    const afresh = () => { wakes(); seen = null; look(); }, shown = () => { if (!document.hidden) afresh(); };

    return Object.freeze({
      get address() { return stopped ? '' : address(); }, get status() { return told || { value: address() ? 'On' : 'Off' }; }, get chosen() { return chosen(); }, get kindOfDevice() { return kindOfDevice(); },
      rows: () => address() && options.rows?.() || [], post, report, device, label,
      // Only a person changes where the records go: a page can send events of its own to the field.
      use(text, event) {
        if (!event?.isTrusted) return;
        const typed = String(text).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), next = typed && 'https://' + typed;
        if (next && !ADDRESS.test(next)) return say('Not an Address', 'bad');
        if (!(next ? keep.set(name('address'), next) : keep.remove(name('address')))) return refused();
        told = null; afresh();
      },
      call(text) { const next = String(text).replace(/\s+/g, ' ').trim().slice(0, 30); if (next) keep.set(name('device-name'), next); else keep.remove(name('device-name')); },
      // The same records as a file, for devices without a service. True when it brought something new.
      write() { return { product, records: known(account()).state }; },
      read(file) {
        const user = account(), now = known(user);
        if (!plain(file?.records)) throw Error('This is not a sync file.');
        if (file.product !== product) throw Error('This sync file is from another product or site.');
        const next = merge(now.state, sane(file.records, user), clock()); if (!take(user, next.records)) throw Error(REFUSED);
        if (address()) later(); return next.changed;
      },
      start(wired) { ({ report: facts, changed } = wired); stopped = false; document.addEventListener('visibilitychange', shown); timer = setTimeout(look, FIRST_MS); },
      stop() { stopped = true; clearTimeout(timer); clearTimeout(soon); document.removeEventListener('visibilitychange', shown); },
    });
  }
  return Object.freeze({ create, forget });
})();

/* What happens on a page after it has loaded. onAddress tells about every change of the address, whoever made it: sites
   change it without loading a page. onChange tells which elements got or lost children. */
const ExpPage = (() => {
  function onAddress(callback) {
    const undo = []; let last = location.href;
    const look = () => { if (location.href === last) return; last = location.href; callback(last); };
    const on = (target, type) => { target.addEventListener(type, look); undo.push(() => target.removeEventListener(type, look)); };
    on(globalThis, 'popstate'); on(globalThis, 'hashchange');
    // The page's own calls are only seen here: a script manager may keep the script apart from the page.
    if (globalThis.navigation) on(navigation, 'currententrychange');
    else for (const name of ['pushState', 'replaceState']) {
      const original = history[name], wrapped = function (...args) { const result = Reflect.apply(original, this, args); look(); return result; };
      history[name] = wrapped; undo.push(() => { if (history[name] === wrapped) history[name] = original; });
    }
    return () => { for (const step of undo.splice(0)) step(); };
  }
  // In batches of at most 32, and after 8 ms of work the page gets a turn: one task with a whole page's changes froze
  // Reddit for seconds. Changes inside our own elements, or of nothing but them, are not told.
  function onChange(callback) {
    const WAIT = 60, BATCH = 32, WORK = 8, changed = new Set(), own = node => node.nodeType === 1 && node.dataset?.expOwned === '1'; let timer = 0;
    function tell() {
      const from = performance.now(); timer = 0;
      while (changed.size) {
        const roots = []; for (const node of changed) { changed.delete(node); if (node.isConnected) roots.push(node); if (roots.length === BATCH) break; }
        if (roots.length) callback(roots);
        if (changed.size && performance.now() - from >= WORK) { timer = setTimeout(tell, 0); return; }
      }
    }
    const observer = new MutationObserver(records => {
      for (const { target, addedNodes, removedNodes } of records) if (target.nodeType === 1 && !target.closest('[data-exp-owned="1"]') && ![...addedNodes, ...removedNodes].every(own)) changed.add(target);
      if (changed.size && !timer) timer = setTimeout(tell, WAIT);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => { observer.disconnect(); clearTimeout(timer); changed.clear(); };
  }
  return Object.freeze({ onAddress, onChange });
})();

/* The colours a product gives its site: the menu's charcoal, with the product's own colour shaded so that it can be read (4.5:1)
   on the page, on panels and on raised parts. System follows the device while it is chosen. */
const ExpSiteColors = (() => {
  const CHARCOAL = Object.freeze({
    light: Object.freeze({ bg: '#dcdad7', panel: '#ebe9e6', raised: '#d2cfcb', inset: '#d8d5d1', line: '#86807a', text: '#1c1a19', muted: '#57524d', onAccent: '#ffffff' }),
    dark: Object.freeze({ bg: '#141416', panel: '#1d1d20', raised: '#29292d', inset: '#0f0f11', line: '#6c6c74', text: '#ececee', muted: '#a8a8ae', onAccent: '#141416' }),
  });
  const ACCENT = Object.freeze({ dropper: Object.freeze({ light: '#7529d2', dark: '#ae74f6' }), ward: Object.freeze({ light: '#0c653e', dark: '#1fbf7a' }), thread: Object.freeze({ light: '#a62d00', dark: '#ff5414' }) });
  const device = () => matchMedia('(prefers-color-scheme: dark)');
  // choice: light or dark; anything else is the device's.
  function sitePalette(choice, product) {
    const id = choice === 'light' || choice === 'dark' ? choice : 'system', mode = id !== 'system' ? id : device().matches ? 'dark' : 'light';
    return { ...CHARCOAL[mode], accent: ACCENT[product][mode], id, mode };
  }
  // css(palette, scope) returns the styles; scope is a selector that only matches while they are wanted.
  function createSiteColors({ product, css }) {
    const root = document.documentElement, scope = `html[data-exp-site-colors="${product}"]`; let choice = 'system', watching = null, style = null;
    function paint() {
      const palette = sitePalette(choice, product), text = css(palette, scope);
      if (!style?.isConnected) { style = document.createElement('style'); style.id = 'exp-site-colors-' + product; style.dataset.expOwned = '1'; (document.head || root).append(style); }
      if (style.textContent !== text) style.textContent = text;
      root.dataset.expSiteColors = product; root.dataset.expSitePalette = 'charcoal-' + palette.mode;
    }
    const follow = () => { if (choice === 'system') paint(); };
    return Object.freeze({
      apply(next) { choice = next; if (!watching) { watching = device(); watching.addEventListener('change', follow); } paint(); },
      clear() { watching?.removeEventListener('change', follow); watching = null; style?.remove(); style = null; if (root.dataset.expSiteColors === product) { delete root.dataset.expSiteColors; delete root.dataset.expSitePalette; } },
    });
  }
  return Object.freeze({ sitePalette, createSiteColors });
})();

/* Where a closed menu may sit: clear of what a site keeps in place, such as a chat button or the buttons in its header.
   What scrolls under it is not avoided, or it would jump around while the page scrolls. */
const ExpPlace = (() => {
  const CONTROL = 'a[href],button,input,select,textarea,summary,iframe,[role=button],[role=link],[role=menuitem],[role=tab]';
  const CLEAR = 8, STEP = 16;
  const up = node => node.parentElement || (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null);

  // The control at a point, if it stays there while the page scrolls.
  function pinnedAt(x, y, own) {
    let hit = document.elementsFromPoint(x, y).find(node => node !== document.documentElement && node !== document.body && node !== own);
    // A widget in an open shadow root (Allbirds' "Shop Deals") hit-tests as its host: look inside.
    for (let depth = 0, inner; hit?.shadowRoot && depth < 4 && (inner = hit.shadowRoot.elementsFromPoint(x, y).find(node => node.getRootNode() === hit.shadowRoot)); depth++) hit = inner;
    let control = hit; while (control && !control.matches(CONTROL)) control = up(control);
    if (!control) return null;
    let scrolls = false;
    for (let node = control; node && node !== document.body && node !== document.documentElement; node = up(node)) {
      if (node.matches('[role=banner]') || node.matches('header') && !node.parentElement?.closest('article,aside,main,nav,section')) return control;
      const style = getComputedStyle(node), scroller = node !== control && /auto|scroll/.test(style.overflowY) && node.scrollHeight > node.clientHeight;
      // An app that scrolls inside a container covering the whole window: its content is the page.
      if (scroller && node.clientWidth >= innerWidth * .9 && node.clientHeight >= innerHeight * .9) return null;
      scrolls ||= scroller;
      if (style.position === 'fixed') return control;
      // A sticky bar stays put; a tall sticky column (Reddit's sidebar) is page content.
      if (style.position === 'sticky') return node.getBoundingClientRect().height <= innerHeight * .25 ? control : null;
    }
    // A window that never scrolls (Twitch signed out) keeps everything outside its scrolling containers in place.
    const page = document.scrollingElement || document.documentElement;
    return !scrolls && page.scrollHeight <= page.clientHeight + 1 ? control : null;
  }
  // Each sample is a full hit test, so the grid is as coarse as the smallest control worth avoiding allows.
  function controlsUnder(box, own) {
    const found = new Set();
    for (let y = box.top; y <= box.bottom; y += STEP) for (let x = box.left; x <= box.right; x += STEP) if (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) { const control = pinnedAt(x, y, own); if (control) found.add(control); }
    return [...found].map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height);
  }
  // How far a box in the window has to move up (negative) or down to be clear of them: as little as possible, and 0 when it
  // is clear already or there is no such place. own: the element whose place this is; known: boxes a product knows of itself.
  function shift({ left, top, right, bottom }, own, known = []) {
    const wide = { left: left - CLEAR, right: right + CLEAR }, at = by => ({ ...wide, top: top - CLEAR + by, bottom: bottom + CLEAR + by });
    const hits = (by, all) => all.some(box => box.left < wide.right && box.right > wide.left && box.top < at(by).bottom && box.bottom > at(by).top);
    const free = (by, all) => top + by >= CLEAR && bottom + by <= innerHeight - CLEAR && !hits(by, all);
    let blockers = [...known], by = 0;
    for (let round = 0; round < 4; round++) {
      const more = controlsUnder(at(by), own); if (!more.length && !hits(by, known)) return by;
      blockers = blockers.concat(more);
      const places = blockers.flatMap(box => [Math.floor(box.top - bottom - CLEAR), Math.ceil(box.bottom - top + CLEAR)]).filter(next => free(next, blockers));
      if (!places.length) return 0;
      by = places.reduce((best, next) => Math.abs(next) < Math.abs(best) ? next : best);
    }
    return by;
  }
  // Such buttons come and go after a page has loaded. check() runs once changes and scrolling pause, and at most every two
  // seconds while they go on (an endless feed never pauses). It returns whether it found something new: a page that keeps
  // changing but gives the same answer is asked less and less often, down to every four seconds.
  function watch(check) {
    const PAUSE = 300, LIMIT = 2000, REST = 4000;
    let timer = 0, changed = 0, since = 0, last = -REST, gap = 0;
    const poke = () => { changed = performance.now(); if (!timer) { since = changed; timer = setTimeout(look, Math.max(PAUSE, last + gap - changed)); } };
    const look = () => {
      const now = performance.now(), wait = Math.min(changed + PAUSE, since + LIMIT) - now;
      if (wait > 1) { timer = setTimeout(look, wait); return; }
      // A hidden page is not measured at all; its next change after it is shown again is.
      timer = 0; if (document.hidden) return;
      last = now; gap = check() ? 0 : Math.min(REST, Math.max(1000, gap * 2));
    };
    const observer = new MutationObserver(poke); observer.observe(document.documentElement, { childList: true, subtree: true });
    addEventListener('scroll', poke, { passive: true, capture: true }); addEventListener('resize', poke);
    poke();
    return () => { clearTimeout(timer); observer.disconnect(); removeEventListener('scroll', poke, { capture: true }); removeEventListener('resize', poke); };
  }
  return Object.freeze({ shift, watch });
})();

/* The menu: one object per product. Its closed form (Dropper's card, an edge tab) is the top of the open menu, and
   messages are drawers of the same object. A product describes what is in it; only this file touches its DOM.

   describe(state) returns { title, sub, percent, quick, card, drawers }. The state is one of open, tab, card (the top with the
   card's details), line (the top alone) and none; closed() chooses among the last four.
   quick    { icon, label, press }                a button in the top itself, while the menu is closed
   card     { big, small, state, tone, buttons }
   drawer   { id, name, icon, live, rows }        rows may be a function: it is only asked while the drawer is open
   row      { kind, id, label, … }, one of
     switch  on, set(on)                           pick   value, options [value | [value, label]], set(value)
     field   value, placeholder, number, set(text, event)  find   value, placeholder, set(text) with every key
     line    sub, value, tone, bar (0 to 1), buttons; with options (they may be a function) and set(value) the value is a choice
     more    a line with rows and open: its details unfold
     wide    buttons                               text   value, to read and select
     gap
   button   { id, label, tone, press(), disabled, pressed } */
const ExpMenu = (() => {
  const ICONS = Object.freeze({
    gift: '<path d="M4 9h16v3H4zM5.5 12v8h13v-8M12 9v11M12 9C9 9 7.5 7.8 7.5 6.200S9.700 4 12 9c2.300-5 4.500-4.400 4.500-2.800S15 9 12 9Z"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3M13 5v4M7 10v4M13 15v4"/>',
    pen: '<path d="M5 19l1-4L16.500 4.500l3 3L9 18l-4 1ZM14.500 6.500l3 3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900 18 18M18 6l-2.100 2.100M8.100 15.900 6 18"/>',
    shield: '<path d="M12 3.500 19 6v5.500c0 4.300-2.900 7.400-7 9-4.100-1.600-7-4.700-7-9V6l7-2.500Z"/>',
    bag: '<path d="M5.500 8.500h13l-.800 11.500H6.300L5.500 8.500ZM9 8.500V7a3 3 0 0 1 6 0v1.500"/>',
    feed: '<path d="M4.500 5h15v14h-15zM8 9h8M8 12h8M8 15h5"/>',
    book: '<path d="M12 6.500C10 5 7.500 4.500 4 4.500v13c3.500 0 6 .500 8 2 2-1.500 4.500-2 8-2v-13c-3.500 0-6 .500-8 2Zm0 0v13"/>',
    funnel: '<path d="M4 5h16l-6.200 7.500V19l-3.600-2v-4.500L4 5Z"/>',
    notes: '<path d="M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h4"/>',
    chat: '<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-6.500L8.500 19.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5Z"/>',
    unchat: '<path d="M7.500 5H19a1.500 1.500 0 0 1 1.500 1.500v8c0 .8-.6 1.400-1.300 1.500M15 16h-2.500L8.500 19.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8c0-.4.200-.8.400-1M4 3l16 17"/>',
    heart: '<path d="M12 20C5 15.500 3.500 12 3.500 9A4.500 4.500 0 0 1 12 6.700 4.500 4.500 0 0 1 20.500 9c0 3-1.500 6.500-8.500 11Z" fill="currentColor" stroke="none"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
  });
  const MESSAGE_MS = 30000;
  let pulls = 0;

  // One of our own drawings, element by element: some pages allow scripts no markup.
  function drawn(markup) {
    const all = document.createDocumentFragment(), into = [all];
    for (const [, end, tag, attributes, single, words] of markup.matchAll(/<(\/?)([\w-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
      if (end) into.pop();
      else if (!tag) { if (words.trim()) into.at(-1).append(words); }
      else {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag); into.at(-1).append(node); if (!single) into.push(node);
        for (const [, name, value] of attributes.matchAll(/([\w:-]+)="([^"]*)"/g)) if (name !== 'xmlns') node.setAttribute(name, value);
      }
    }
    return all.firstElementChild;
  }
  const icon = name => drawn(`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`);
  // A cup pull like on an apothecary's chest: back plate, cup, and the shadow under its lip.
  const pull = () => { const id = 'pull' + ++pulls; return drawn(`<svg class="pull" viewBox="0 0 32 14" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--r1)"/><stop offset=".22" stop-color="var(--r2)"/><stop offset=".48" stop-color="var(--r4)"/><stop offset=".6" stop-color="var(--r2)"/><stop offset="1" stop-color="var(--r5)"/></linearGradient></defs><path class="lip" d="M3.500 6.500h25c0 4.200-4.800 6.700-12.500 6.700S3.500 10.700 3.500 6.500Z"/><path class="cup" fill="url(#${id})" d="M2.500.8h27c.7 0 1.200.5 1.200 1.200v1.200c0 5-5.400 7.900-14.700 7.900S1.300 8.200 1.300 3.200V2C1.300 1.300 1.800.8 2.500.8Z"/><path class="glint" d="M4 2.300h24"/></svg>`); };
  const el = (tag, className = '', ...children) => { const node = document.createElement(tag); if (className) node.className = className; if (tag === 'button') node.type = 'button'; node.append(...children); return node; };
  // Every write is compared first: the menu is described again on each change, and most of it stays the same.
  const text = (node, value) => { const next = String(value ?? ''); if (node.textContent !== next) node.textContent = next; };
  const attribute = (node, name, value) => { if (value == null || value === false) { if (node.hasAttribute(name)) node.removeAttribute(name); } else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value); };
  const hide = (node, hidden) => { if (node.hidden !== Boolean(hidden)) node.hidden = Boolean(hidden); };
  const named = (node, id) => attribute(node, 'id', id || null);

  // Keeps the children of a parent in step with a list of descriptions, reusing what is there.
  function sync(parent, items, keyOf, build, update) {
    const have = new Map([...parent.children].map(node => [node.expKey, node])), used = new Map();
    let at = parent.firstElementChild;
    for (const item of items) {
      let key = keyOf(item); const count = used.get(key) || 0; used.set(key, count + 1); if (count) key += ' ' + count;
      let node = have.get(key);
      if (node) have.delete(key); else { node = build(item); node.expKey = key; }
      node.expItem = item;
      if (node === at) at = at.nextElementSibling; else parent.insertBefore(node, at);
      update(node, item);
    }
    for (const node of have.values()) node.remove();
  }

  const syncButtons = (parent, buttons = []) => sync(parent, buttons.filter(Boolean), button => button.id || button.label, () => el('button', 'btn'), (node, button) => {
    text(node, button.label); named(node, button.id); attribute(node, 'data-tone', button.tone); attribute(node, 'aria-pressed', button.pressed == null ? null : String(Boolean(button.pressed)));
    attribute(node, 'aria-label', button.name); if (node.disabled !== Boolean(button.disabled)) node.disabled = Boolean(button.disabled);
  });

  // The words, value and progress a line and the summary of its details share.
  const LINE = row => [el('span', 'words', el('span'), el('small')), row.options ? CHOICE() : el('em'), el('span', 'btns'), el('i', 'bar', el('i'))];
  const CHOICE = () => el('label', 'pick', el('b'), el('select'));
  function fill(select, list) {
    const options = list.map(option => Array.isArray(option) ? option : [option, option]), listed = JSON.stringify(options);
    if (select.expOptions !== listed) { select.replaceChildren(...options.map(([value, name]) => new Option(name, value))); select.expOptions = listed; }
    return options;
  }
  function updateChoice(node, row, name) {
    const [shown, select] = node.children, later = typeof row.options === 'function';
    // A list given as a function is long: it is filled in when someone goes for it, and stays while they are at it.
    const options = !later ? fill(select, row.options) : select.getRootNode().activeElement === select ? [] : fill(select, [row.value]);
    if (select.value !== String(row.value)) select.value = row.value;
    text(shown, options.find(([value]) => String(value) === String(row.value))?.[1] ?? row.value); attribute(select, 'aria-label', name); named(select, row.id);
    if (select.disabled !== Boolean(row.disabled)) select.disabled = Boolean(row.disabled);
  }
  function updateLine(node, row) {
    const [words, value, buttons, bar] = node.children;
    text(words.firstChild, row.label); text(words.lastChild, row.sub); hide(words.lastChild, !row.sub);
    if (row.options) updateChoice(value, row, row.name || row.label);
    else { text(value, row.value); hide(value, row.value == null || row.value === ''); attribute(value, 'data-tone', row.tone); }
    syncButtons(buttons, row.buttons); hide(buttons, !row.buttons?.length);
    hide(bar, row.bar == null); if (row.bar != null) { const width = Math.round(Math.max(0, Math.min(1, row.bar)) * 1000) / 10 + '%'; if (bar.firstChild.style.width !== width) bar.firstChild.style.width = width; }
  }

  // What is being typed stays until it is done, or belongs to nobody any more: forget, or a row with another owner. Then the field shows
  // what was saved.
  const typed = (input, row) => { if (input.expOwner !== row.owner) { input.expOwner = row.owner; input.expTyping = false; } if (!input.expTyping && input.value !== String(row.value ?? '')) input.value = row.value ?? ''; };

  const KINDS = {
    gap: { build: () => el('div', 'gap'), update() {} },
    switch: {
      build: () => { const button = el('button', 'sw', el('i')); button.setAttribute('role', 'switch'); return el('div', 'row', el('span'), button); },
      update(node, row) {
        const [label, button] = node.children;
        text(label, row.label); attribute(button, 'aria-label', row.label); attribute(button, 'aria-checked', String(Boolean(row.on))); named(button, row.id);
        if (button.disabled !== Boolean(row.disabled)) button.disabled = Boolean(row.disabled);
      },
    },
    pick: {
      build: () => el('div', 'row', el('span'), CHOICE()),
      update(node, row) { text(node.firstChild, row.label); updateChoice(node.lastChild, row, row.label); },
    },
    field: {
      build: () => el('div', 'row', el('span'), el('input')),
      update(node, row) {
        const [label, input] = node.children;
        text(label, row.label); attribute(input, 'aria-label', row.label); attribute(input, 'placeholder', row.placeholder); attribute(input, 'inputmode', row.number ? 'numeric' : null); attribute(input, 'class', row.number ? 'num' : null); named(input, row.id);
        typed(input, row);
      },
    },
    find: {
      build: () => { const input = el('input'); input.type = 'search'; return el('div', 'row find', input); },
      update(node, row) {
        const input = node.firstChild;
        attribute(input, 'aria-label', row.label || row.placeholder); attribute(input, 'placeholder', row.placeholder); named(input, row.id);
        typed(input, row);
      },
    },
    line: { build: row => el('div', 'row line', ...LINE(row)), update(node, row) { updateLine(node, row); if (!row.options) named(node, row.id); } },
    wide: { build: () => el('div', 'row wide'), update(node, row) { syncButtons(node, row.buttons); } },
    text: { build: () => { const node = el('pre', 'row text'); node.tabIndex = 0; return node; }, update(node, row) { text(node, row.value); named(node, row.id); } },
    more: {
      build: row => {
        const summary = el('summary', 'row line', ...LINE({})), rows = el('div', 'rows'), node = el('details', 'more', summary, rows);
        node.open = Boolean(row.open);
        node.addEventListener('toggle', () => { drawMore(node); node.dispatchEvent(new CustomEvent('exp-menu-height', { bubbles: true })); });
        return node;
      },
      update(node, row) { updateLine(node.firstChild, row); named(node, row.id); drawMore(node); },
    },
  };
  const drawMore = node => { if (node.open) drawRows(node.lastChild, node.expItem.rows); };
  const drawRows = (parent, rows) => sync(parent, (typeof rows === 'function' ? rows() : rows || []).filter(Boolean), row => row.kind + (row.options ? '? ' : ' ') + (row.id || row.label || row.placeholder || ''), row => KINDS[row.kind].build(row), (node, row) => KINDS[row.kind].update(node, row));

  // options: { name, mark, describe(state), closed(), place(unit, state): true when it sits somewhere else now, onState(state), drawer, onDrawer(id), actions: [{ icon, label, press }] }
  function create(options) {
    const grip = el('button', 'grip'), mark = el('span', 'mark'), name = el('span'), sub = el('small'), ruler = el('i', 'ruler'), title = el('h2', '', name, sub, ruler), percent = el('b'), actions = el('span', 'acts');
    const quick = el('button', 'quick', el('span')), head = el('header', 'head', grip, mark, title, el('span', 'swap', el('span', 'shut', quick, percent, pull()), actions));
    const edge = el('i', 'bar edge', el('i')), minutes = el('span', 'min', el('b'), el('span')), state = el('em', 'state'), cardButtons = el('span', 'btns');
    const fold = (name, child) => el('div', 'fold ' + name, el('div', '', child));
    const card = fold('f-card', el('section', 'card', minutes, state, cardButtons)), slot = el('div', 'drawers'), drawers = el('div', 'drawers'), messages = fold('f-msg', slot), all = fold('f-menu', drawers);
    const unit = el('article', 'unit', el('div', 'in', head, edge, el('div', 'scroll', card, messages, all)));
    unit.setAttribute('aria-label', options.name); edge.setAttribute('role', 'progressbar'); edge.setAttribute('aria-label', 'Progress');
    let opened = false, shown = null, openDrawer = options.drawer || null, message = null, timer = 0, left = 0, since = 0, measured = '';

    mark.append(typeof options.mark === 'string' ? drawn(options.mark) : options.mark);
    for (const action of [...(options.actions || []), { icon: 'close', label: 'Close Menu', press: () => close(true) }]) {
      const button = el('button', '', icon(action.icon)); button.setAttribute('aria-label', action.label); button.expItem = action; actions.append(button);
    }

    const place = () => options.place?.(unit, unit.dataset.state);
    const choose = id => { openDrawer = id; options.onDrawer?.(id); };
    // How high all of it is once it has unfolded, whatever the window has room for.
    const height = () => [[card, !card.hidden && /card|open/.test(unit.dataset.state)], [messages, unit.hasAttribute('data-msg')], [all, opened]].reduce((sum, [part, out]) => sum + (out ? part.firstElementChild.scrollHeight : 0), 3 + parseFloat(getComputedStyle(unit).getPropertyValue('--head')) + edge.offsetHeight);
    const form = () => opened ? 'open' : options.closed?.() || 'tab';
    function setState() {
      const next = form(), changed = unit.dataset.state !== next;
      if (changed) unit.dataset.state = next;
      attribute(grip, 'aria-label', (opened ? 'Close ' : 'Open ') + options.name + ' Menu'); attribute(grip, 'aria-expanded', String(opened));
      return changed;
    }
    // A name too long for one line gets two, except where the top is a single line. Measured only when something of it has changed.
    function wrap() {
      const now = [unit.dataset.state, name.textContent, percent.textContent, quick.hidden, unit.dataset.size, unit.style.getPropertyValue('--w')].join('|'); if (now === measured || !name.clientWidth) return; measured = now;
      const wide = node => node.getBoundingClientRect().width, long = wide(ruler) > wide(name); if (long !== unit.hasAttribute('data-long')) { unit.toggleAttribute('data-long', long); place(); }
    }
    // The page has changed around it: another place, or another closed form.
    const settle = () => { if (form() !== unit.dataset.state || place()) update(); else wrap(); };
    function update() {
      const changed = setState(); shown = options.describe(unit.dataset.state);
      text(name, shown.title || options.name); text(ruler, name.textContent); text(sub, shown.sub); hide(sub, !shown.sub);
      const share = shown.percent == null ? null : Math.max(0, Math.min(100, shown.percent));
      text(percent, share == null ? '' : Math.floor(share) + '%'); hide(edge, share == null); if (share != null && edge.firstChild.style.width !== share + '%') edge.firstChild.style.width = share + '%';
      attribute(edge, 'aria-valuenow', share == null ? null : Math.floor(share));
      hide(quick, !shown.quick); if (shown.quick) { quick.expItem = shown.quick; if (quick.expIcon !== shown.quick.icon) { quick.expIcon = shown.quick.icon; quick.replaceChildren(icon(quick.expIcon)); } attribute(quick, 'aria-label', shown.quick.label); }
      hide(card, !shown.card);
      if (shown.card) { text(minutes.firstChild, shown.card.big); text(minutes.lastChild, shown.card.small); hide(minutes, !shown.card.big && !shown.card.small); text(state, shown.card.state); attribute(state, 'data-tone', shown.card.tone); syncButtons(cardButtons, shown.card.buttons); }
      openDrawer ??= shown.drawers[0]?.id;
      sync(drawers, shown.drawers, drawer => drawer.id, drawer => {
        const front = el('button', 'front', icon(drawer.icon), el('span'), el('em'), pull());
        const node = el('section', 'drawer', front, el('div', 'body')); node.dataset.drawer = drawer.id; return node;
      }, (node, drawer) => {
        const [front, body] = node.children, on = drawer.id === openDrawer && message?.kind !== 'changelog';
        text(front.children[1], drawer.name); text(front.children[2], drawer.live); attribute(front, 'aria-expanded', String(on)); attribute(node, 'data-open', on ? '' : null); node.style.setProperty('--i', [...drawers.children].indexOf(node));
        if (opened && on) drawRows(body, drawer.rows);
      });
      place(); wrap(); if (changed) options.onState?.(unit.dataset.state);
    }

    function open(drawer) { if (drawer) choose(drawer); if (opened && !drawer) return; opened = true; update(); }
    function close(focus = false) {
      if (!opened) return; opened = false; if (message?.kind === 'changelog') dismiss(); update();
      if (focus) grip.focus({ preventScroll: true });
    }

    // A message is a drawer that is pulled out: { kind, title, version, notes, buttons, stay }. Unless it stays it goes
    // after 30 seconds, and the time stands still while the pointer or the focus is on it.
    const run = () => { clearTimeout(timer); since = performance.now(); timer = setTimeout(dismiss, left); attribute(slot, 'data-held', null); };
    const hold = () => { if (!timer) return; clearTimeout(timer); timer = 0; left -= performance.now() - since; attribute(slot, 'data-held', ''); };
    function say(next) {
      const node = el('section', 'drawer msg'), heading = el('span'), shut = el('button', 'x', icon('close')), list = el('ul', '', ...(next.notes || []).map(note => el('li', '', note))), buttons = el('div', 'btns end');
      message = next; clearTimeout(timer); timer = 0; heading.textContent = next.title; shut.setAttribute('aria-label', 'Close Message'); syncButtons(buttons, next.buttons);
      const front = el('div', 'front', icon('notes'), heading, el('em', '', next.version || ''), shut); front.setAttribute('role', 'heading'); front.setAttribute('aria-level', '3');
      node.setAttribute('data-open', ''); node.setAttribute('role', 'status'); node.append(front, el('div', 'body', list, buttons)); if (!next.stay) node.append(el('i', 'time'));
      slot.replaceChildren(node); attribute(unit, 'data-msg', next.kind || 'note'); if (!next.stay) { left = next.ms || MESSAGE_MS; node.style.setProperty('--left', left + 'ms'); run(); } update();
    }
    // The focus was in the message: it stays in the menu.
    function dismiss() {
      if (!message) return; const old = message, focused = slot.contains(unit.getRootNode().activeElement); message = null; clearTimeout(timer); timer = 0; attribute(unit, 'data-msg', null);
      update(); if (focused) grip.focus({ preventScroll: true }); old.closed?.();
    }

    // Only a person changes something here. A page can reach the menu and press its buttons as well: that counts for nothing.
    unit.addEventListener('click', event => {
      if (!event.isTrusted) return;
      const button = event.target.closest('button'), more = event.target.closest('summary')?.parentElement;
      // What unfolds is there from its first moment on.
      if (!button && more && !more.open) drawRows(more.lastChild, more.expItem.rows);
      if (!button || button.disabled) return;
      if (button === grip) return opened ? close(true) : open();
      if (button.classList.contains('front')) { const id = button.parentElement.expItem.id; if (message?.kind === 'changelog') { choose(id); dismiss(); } else { choose(openDrawer === id ? '' : id); update(); } return; }
      if (button.classList.contains('x')) return dismiss();
      if (button.classList.contains('sw')) { const row = button.parentElement.expItem; row.set(!row.on); return update(); }
      const item = button.expItem; if (item?.press) { event.preventDefault(); item.press(event); update(); }
    });
    unit.addEventListener('change', event => {
      const control = event.target, row = control.closest('.row')?.expItem; control.expTyping = false; if (!event.isTrusted || !row?.set || row.kind === 'find') return;
      row.set(control.value, event); update();
      // A row that took another place has lost the focus on the way.
      if (control.isConnected && control.getRootNode().activeElement !== control) control.focus({ preventScroll: true });
    });
    for (const type of ['pointerdown', 'focusin']) unit.addEventListener(type, event => {
      const select = event.target.matches?.('select') ? event.target : event.target.closest?.('.pick')?.lastChild, row = select?.closest('.row')?.expItem;
      if (typeof row?.options !== 'function') return; const value = select.value; fill(select, row.options()); select.value = value;
    }, true);
    unit.addEventListener('input', event => { const row = event.target.closest('.row')?.expItem; event.target.expTyping = true; if (row?.kind === 'find') { row.set(event.target.value); update(); } });
    unit.addEventListener('focusout', event => { event.target.expTyping = false; });
    unit.addEventListener('exp-menu-height', place);
    // The icon grows and shrinks with the form, and the room beside it with the icon.
    head.addEventListener('transitionend', event => { if (event.target === head || event.target === mark) { measured = ''; wrap(); } });
    slot.addEventListener('pointerenter', hold); slot.addEventListener('focusin', hold);
    for (const type of ['pointerleave', 'focusout']) slot.addEventListener(type, event => { if (message && !message.stay && !timer && !slot.contains(event.relatedTarget)) run(); });
    // Escape takes the last thing that opened: the message, then the menu.
    unit.addEventListener('keydown', event => { if (event.key !== 'Escape' || !message && !opened) return; event.preventDefault(); event.stopPropagation(); if (message) dismiss(); else close(true); });

    // What is being typed was somebody else's.
    function forget() { for (const input of unit.querySelectorAll('input')) input.expTyping = false; update(); }
    return Object.freeze({ element: unit, update, forget, settle, open, close, toggle: () => { if (opened) return close(true); open(); grip.focus({ preventScroll: true }); }, say, dismiss, height, get hasCard() { return !card.hidden; }, get isOpen() { return opened; }, get message() { return message; }, focus: () => grip.focus({ preventScroll: true }) });
  }
  // The build puts menu.css here.
  const css = "/* The look \"Metal\": rim, pulls, switches and progress are cut from the product icon's own metal (ramp r1 to r6), the\n   rest is neutral. Everything a product draws in its menu is one of the parts below; none needs a rule of its own. */\n/* The element it hangs on, out of reach of the page's own styles. */\n:host { all: initial !important; position: fixed !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important; display: block !important; width: 0 !important; height: 0 !important; min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important; z-index: 2147483647 !important; isolation: isolate !important; transform: none !important; filter: none !important; clip: auto !important; clip-path: none !important; contain: none !important; content-visibility: visible !important; mix-blend-mode: normal !important; }\n.unit { --e: cubic-bezier(.2,.8,.2,1); --t: .24s; --head: 50px; --row: 34px; --font: 13px; --small: 12px; all: initial; position: fixed; z-index: 1; box-sizing: border-box; display: flex; flex-direction: column; width: var(--w, 340px); max-width: calc(100vw - 16px); max-height: var(--room, calc(100vh - 16px)); padding: 1.5px; border-radius: 14px; color: var(--text); color-scheme: var(--mode); background: linear-gradient(135deg, var(--r1), var(--r2) 9%, var(--r3) 24%, var(--r5) 44%, var(--r2) 58%, var(--r4) 78%, var(--r5)); box-shadow: 0 22px 48px -12px #000a, 0 4px 12px #0005; font: 400 var(--font)/1.35 \"Segoe UI\", system-ui, -apple-system, sans-serif; text-align: left; -webkit-font-smoothing: antialiased; pointer-events: auto; transition: border-radius var(--t) var(--e); }\n/* It glides when its form changes. While it follows the page or a finger it doesn't. */\n.unit[data-moves] { transition: width var(--t) var(--e), right var(--t) var(--e), top var(--t) var(--e), border-radius var(--t) var(--e); }\n.unit[data-size=standard] { --row: 38px; --font: 14px; --small: 13px; }\n.unit[data-size=mini] { --row: 30px; --font: 12px; --small: 11px; }\n.unit * { box-sizing: border-box; }\n.unit [hidden] { display: none !important; }\n.unit { --r1: #ffe3c9; --r2: #ffc285; --r3: #f89167; --r4: #f05442; --r5: #a31b45; --r6: #741236; --deep: #a31b45; }\n.unit[data-product=dropper] { --r1: #f2d9ff; --r2: #e0afff; --r3: #c97bff; --r4: #8b35d6; --r5: #60219d; --r6: #3d116e; --deep: #6420a8; }\n.unit[data-product=ward] { --r1: #f0ffd9; --r2: #caf899; --r3: #9bf04b; --r4: #2db85c; --r5: #1a8045; --r6: #0b5233; --deep: #0f6636; }\n.unit[data-product=thread] { --r1: #ffebd2; --r2: #ffcc8e; --r3: #ff9e3d; --r4: #d94826; --r5: #942d1e; --r6: #571a12; --deep: #a1321c; }\n.unit { --mode: dark; --bg: #141416; --panel: #1d1d20; --inset: #0e0e10; --text: #ececee; --muted: #a8a8ae; --hair: #ffffff12; --edge: #ffffff24; --good: #5fd38d; --bad: #ff8f8f; --warn: #f0c25a; --ink: var(--r3); --tint: var(--r6); --tint-top: 62%; --tint-low: 26%; --lit: #ffffff1c; }\n.unit[data-mode=light] { --mode: light; --bg: #dcdad7; --panel: #ebe9e6; --inset: #d3d0cc; --text: #1c1a19; --muted: #57524d; --hair: #0000001a; --edge: #00000038; --good: #0f6437; --bad: #a3202b; --warn: #7a5200; --ink: var(--deep); --tint: var(--r2); --tint-top: 60%; --tint-low: 24%; --lit: #fffc; box-shadow: 0 18px 34px -14px #0006, 0 3px 8px #0002; }\n\n.unit button, .unit input, .unit select { margin: 0; font: inherit; color: inherit; letter-spacing: inherit; }\n.unit button { cursor: pointer; }\n.unit button:disabled, .unit select:disabled { cursor: default; opacity: .5; }\n.unit svg { display: block; flex: none; width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }\n.unit em { font-style: normal; color: var(--muted); }\n.unit [data-tone=good] { color: var(--good); }\n.unit [data-tone=bad], .unit .btn[data-tone=danger] { color: var(--bad); }\n.unit [data-tone=warn] { color: var(--warn); }\n.unit[data-marks] em[data-tone=good]::before { content: \"✓ \"; }\n.unit[data-marks] em:is([data-tone=bad], [data-tone=warn])::before { content: \"! \"; }\n.unit :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }\n.in { display: flex; flex-direction: column; min-height: 0; overflow: hidden; border-radius: 12.5px; background: linear-gradient(180deg, color-mix(in oklab, var(--tint) var(--tint-top), var(--bg)), color-mix(in oklab, var(--tint) var(--tint-low), var(--bg)) 52px, var(--bg) 150px); }\n\n/* The top: the icon, the name with the buttons beside it, and a line that runs on under both. Closed, all of it opens the menu; the pull on the right says so. */\n.head { position: relative; flex: none; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 0 10px; align-content: center; align-items: center; width: calc(var(--w, 340px) - 3px); height: var(--head); padding: 0 6px 0 12px; transition: height var(--t) var(--e), padding var(--t) var(--e); }\n.head > :not(.grip) { position: relative; pointer-events: none; }\n.grip { position: absolute; inset: 0; padding: 0; border: 0; border-radius: 12px; background: none; }\n.unit .grip:focus-visible { outline-offset: -3px; }\n.mark { grid-row: 1 / 3; margin-block: -20px; width: 34px; height: 34px; transition: width var(--t) var(--e), height var(--t) var(--e); }\n.unit .mark > * { display: block; width: 100%; height: 100%; }\n.head h2 { display: contents; font-size: calc(var(--font) + 1.5px); font-weight: 650; line-height: 1.25; }\n.head h2 > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.head h2 > .ruler { position: absolute; visibility: hidden; font-style: normal; }\n/* A name too long for one line gets two, except where the top is a single line. */\n.unit[data-long]:not([data-state=line], [data-state=tab]) { --head: 69px; }\n.unit[data-long]:not([data-state=line], [data-state=tab]) h2 > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; overflow-wrap: anywhere; }\n.head h2 > small { grid-area: 2 / 2 / auto / 4; margin-top: 1px; font-size: calc(var(--small) + .5px); font-weight: 400; color: var(--muted); }\n.swap { grid-area: 1 / 3; display: grid; justify-items: end; align-items: center; margin-block: -22px; }\n.swap > * { grid-area: 1/1; transition: opacity .16s, visibility 0s; }\n.shut { display: flex; align-items: center; gap: 10px; padding-right: 8px; }\n.shut b { font-size: calc(var(--font) + 3px); font-weight: 650; font-variant-numeric: tabular-nums; }\n.acts { display: flex; justify-content: end; }\n.unit .quick { position: relative; display: grid; place-items: center; width: 32px; height: 34px; margin: 0 -4px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .75; pointer-events: auto; }\n.quick:hover { opacity: 1; background: color-mix(in srgb, var(--text) 10%, transparent); }\n.acts button { position: relative; display: grid; place-items: center; width: 32px; height: 36px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .75; pointer-events: auto; }\n.acts button:hover { opacity: 1; background: color-mix(in srgb, var(--text) 10%, transparent); }\n.unit:not([data-state=open]) .acts, .unit[data-state=open] .shut { opacity: 0; visibility: hidden; }\n.pull { width: 32px !important; height: 14px !important; stroke: none !important; }\n.pull .lip { fill: #000; opacity: .55; }\n.pull .glint { stroke: #fff; stroke-opacity: .75; stroke-width: 1; }\n.unit[data-mode=light] .pull .lip { opacity: .28; }\n\n.bar { display: block; height: 5px; border-radius: 2.5px; overflow: hidden; background: var(--inset); box-shadow: inset 0 1px 2px #0007; }\n.bar > i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(180deg, #fff6, #fff0 50%, #0003), linear-gradient(90deg, var(--r5), var(--r4) 35%, var(--r3) 85%, var(--r1)); }\n.edge { flex: none; border-radius: 0; }\n.edge > i { border-radius: 0 2.5px 2.5px 0; }\n\n/* What unfolds: the card's details, a message, the drawers. */\n.fold { display: grid; grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows var(--t) var(--e), visibility 0s var(--t); }\n.fold > div { min-height: 0; overflow: hidden; }\n.unit:is([data-state=card], [data-state=open]) .f-card, .unit[data-msg] .f-msg, .unit[data-state=open] .f-menu { grid-template-rows: 1fr; visibility: visible; transition: grid-template-rows var(--t) var(--e), visibility 0s; }\n/* Everything below the top scrolls together, so a low window still reaches all of it. It has its full width at once:\n   while the menu widens nothing wraps anew, and its height is known from the start. */\n.scroll { width: calc(var(--w, 340px) - 3px); min-height: 0; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; }\n.card { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 12px; padding: 10px 12px 11px; }\n.min { font-variant-numeric: tabular-nums; color: var(--muted); }\n.min b { margin-right: 4px; font-size: calc(var(--font) + 6px); font-weight: 650; color: var(--text); }\n.state { margin-right: auto; font-weight: 600; }\n.unit .state:not([data-tone]) { color: var(--ink); }\n\n.drawers { display: flex; flex-direction: column; gap: 6px; padding: 8px; }\n.unit[data-msg] .f-menu .drawers { padding-top: 0; }\n.f-menu .drawer { opacity: 0; transform: translateY(-10px); transition: opacity .14s, transform .14s; }\n.unit[data-state=open] .f-menu .drawer { opacity: 1; transform: none; transition: opacity .12s calc(var(--i) * 24ms), transform var(--t) calc(var(--i) * 24ms) var(--e); }\n.front { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; height: calc(var(--row) + 8px); padding: 0 12px; border: 0; border-radius: 8px; background: linear-gradient(180deg, color-mix(in srgb, var(--text) 5%, var(--panel)), var(--panel) 60%, color-mix(in srgb, #000 12%, var(--panel))); box-shadow: inset 0 1px 0 var(--lit), inset 0 0 0 1px var(--hair), 0 1px 2px #0006; text-align: left; font-size: calc(var(--font) + .5px) !important; font-weight: 600 !important; }\n.unit[data-mode=light] .front { box-shadow: inset 0 1px 0 var(--lit), inset 0 0 0 1px #0000001f, 0 1px 2px #0002; }\nbutton.front:hover { background: color-mix(in srgb, var(--text) 8%, var(--panel)); }\n.front > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.front em { font-size: var(--font); font-weight: 400; }\n.front > svg:first-child { color: var(--ink); }\n[data-open] > .front, [data-open] > button.front:hover { border-radius: 8px 8px 0 0; background: linear-gradient(180deg, color-mix(in oklab, var(--r4) 46%, var(--panel)), color-mix(in oklab, var(--r5) 46%, var(--panel))); }\n.unit[data-mode=light] [data-open] > .front { background: linear-gradient(180deg, color-mix(in oklab, var(--r3) 42%, var(--panel)), color-mix(in oklab, var(--r4) 30%, var(--panel))); }\n[data-open] > .front > svg:first-child { color: var(--r2); }\n.unit[data-mode=light] [data-open] > .front > svg:first-child { color: var(--deep); }\n[data-open] > .front em { color: inherit; opacity: .85; }\n[data-open] > .front .cup { fill: var(--r1); }\n[data-open] > .front .pull { transform: translateY(1px); }\n.body { padding: 6px 12px 8px; border-radius: 0 0 8px 8px; background: var(--inset); box-shadow: inset 0 7px 9px -7px #000a, inset 0 0 0 1px var(--hair); }\n.unit[data-mode=light] .body { box-shadow: inset 0 7px 9px -7px #0004, inset 0 0 0 1px #00000014; }\n.drawer:not([data-open]) > .body { display: none; }\n\n/* Rows. */\n.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: var(--row); padding: 3px 0; border-bottom: 1px solid var(--hair); }\n.row > span:first-child { min-width: 0; overflow-wrap: anywhere; }\n.row:last-child, .row:has(+ .gap), .more:last-child:not([open]) > .row { border-bottom: 0; }\n.gap { height: 10px; }\n.btns { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }\n.btn { min-height: calc(var(--row) - 8px); padding: 0 11px; border: 1px solid var(--edge); border-radius: 6px; background: color-mix(in srgb, var(--text) 6%, transparent); white-space: nowrap; }\n.btn:hover:not(:disabled) { background: color-mix(in srgb, var(--text) 13%, transparent); }\n.btn[aria-pressed=true] { border-color: var(--ink); background: color-mix(in srgb, var(--ink) 22%, transparent); }\n.btn[data-tone=danger] { border-color: color-mix(in srgb, var(--bad) 45%, transparent); }\n.btn[data-tone=main] { border-color: transparent; font-weight: 600; color: var(--r6); background: linear-gradient(180deg, var(--r2), var(--r3)); }\n.unit[data-mode=light] .btn[data-tone=main] { color: #fff; background: var(--deep); }\n.text { display: block; max-height: 240px; margin: 4px 0; padding: 8px; border: 1px solid var(--hair); border-radius: 6px; overflow: auto; font: var(--small)/1.45 ui-monospace, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }\n.wide { flex-wrap: wrap; gap: 6px; border: 0; }\n.wide .btn { flex: 1; min-height: calc(var(--row) - 5px); }\n.line { flex-wrap: wrap; gap: 5px 10px; }\n/* Where a name would get less than this, the buttons go below it. */\n.line .words { flex: 1 1 8em; }\n.line .btns { margin-left: auto; }\n.line small { display: block; font-size: var(--small); color: var(--muted); }\n.line em { text-align: right; font-variant-numeric: tabular-nums; }\n.line .bar { order: 1; flex: 0 0 100%; margin-bottom: 4px; }\n.pick { position: relative; display: flex; align-items: center; gap: 7px; min-width: 0; cursor: pointer; }\n.pick b { font-weight: 400; text-align: right; }\n.pick::after, summary::after { content: \"\"; flex: none; width: 6px; height: 6px; margin: -3px 2px 0 0; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); opacity: .8; }\n.pick select { position: absolute; inset: -6px 0; width: 100%; opacity: 0; cursor: pointer; }\n.pick:has(select:focus-visible) { outline: 2px solid var(--ink); outline-offset: 4px; border-radius: 4px; }\n.pick:has(select:disabled) { opacity: .5; }\n.unit input { width: 55%; min-width: 0; height: calc(var(--row) - 8px); padding: 0 8px; border: 1px solid var(--edge); border-radius: 6px; background: var(--inset); }\n.unit input:placeholder-shown { text-overflow: ellipsis; }\n.unit input.num { width: 64px; text-align: right; }\n.unit input::placeholder { color: var(--muted); opacity: 1; }\n.find { border: 0; }\n.find input { width: 100%; height: calc(var(--row) - 4px); }\n.sw { flex: none; position: relative; width: 38px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: color-mix(in srgb, var(--text) 20%, transparent); }\n.sw i { position: absolute; top: 4px; left: 4px; width: 14px; height: 14px; border-radius: 3.5px; background: var(--text); transition: transform .16s var(--e); }\n.sw[aria-checked=true] { background: linear-gradient(180deg, #fff4, #fff0 50%, #0002), linear-gradient(90deg, var(--r4), var(--r3)); }\n.sw[aria-checked=true] i { transform: translateX(16px); background: linear-gradient(90deg, #fff 0 50%, var(--r1) 50%); box-shadow: 0 0 0 1px var(--r5), 0 1px 2px #0006; }\n.unit[data-mode=light] .sw[aria-checked=true] { background: linear-gradient(180deg, #fff3, #fff0 50%, #0002), linear-gradient(90deg, var(--r5), var(--r4)); }\n/* A finger gets more than is drawn, but never what belongs to the neighbour. */\n.sw::before { content: \"\"; position: absolute; inset: -6px; }\n.acts button::before, .quick::before { content: \"\"; position: absolute; inset: -6px 0; }\nsummary { position: relative; list-style: none; cursor: pointer; }\nsummary::-webkit-details-marker { display: none; }\nsummary::after { margin: 0 3px; transform: rotate(-45deg); transition: transform .16s; }\ndetails[open] > summary::after { transform: rotate(45deg); }\n/* A row with buttons has no room for the arrow at its end: it stands before the name. */\nsummary:has(> .btns:not([hidden]))::after { position: absolute; left: -17px; top: calc(50% - 4px); }\n.rows { padding-left: 14px; }\n\n/* A message is a drawer that is pulled out; the line at its foot is the time it has left. */\n.msg { position: relative; }\n.msg .front { cursor: default; }\n.x { position: relative; display: grid; place-items: center; width: 30px; height: 30px; margin-right: -6px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .8; }\n.x:hover { opacity: 1; background: #8883; }\n.msg ul { margin: 4px 0 10px; padding: 0; list-style: none; line-height: 1.45; }\n.msg li { position: relative; padding: 3px 0 3px 15px; }\n.msg li::before { content: \"\"; position: absolute; left: 1px; top: 10px; width: 6px; height: 6px; border-radius: 2px; background: var(--ink); }\n.end { padding-bottom: 4px; }\n/* In a low window the notes scroll, and the buttons under them stay in view. */\n@media (max-height: 420px) { .msg ul { max-height: max(3em, calc(var(--room, 100vh) - 160px)); overflow: hidden auto; } }\n.time { position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px; border-radius: 1px; background: var(--ink); transform-origin: left; animation: time var(--left) linear forwards; }\n[data-held] .time { animation-play-state: paused; }\n@keyframes time { to { transform: scaleX(0); } }\n\n/* A low, wide window: the top stays where it is and the drawers unfold beside it, over the window's whole height. */\n.unit[data-low][data-state=open] { width: calc(var(--w, 340px) * 2); height: var(--room); }\n.unit[data-low][data-state=open] .in { flex: 1; display: grid; grid-template: \"menu head\" auto \"menu edge\" auto \"menu card\" auto \"menu msg\" minmax(0, 1fr) / minmax(0, 1fr) var(--w, 340px); }\n.unit[data-low][data-state=open] .scroll { display: contents; }\n.unit[data-low][data-state=open] .head { grid-area: head; justify-self: end; }\n.unit[data-low][data-state=open] .edge { grid-area: edge; }\n.unit[data-low][data-state=open] .f-card { grid-area: card; }\n.unit[data-low][data-state=open] .f-msg { grid-area: msg; overflow: hidden auto; }\n.unit[data-low][data-state=open] .f-menu { grid-area: menu; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; border-right: 1px solid var(--hair); }\n.unit[data-low][data-state=open] .f-menu > div { overflow: visible; }\n\n/* The left edge of the open menu can be pulled. */\n.side { position: absolute; inset: 0 auto 0 0; width: 7px; cursor: ew-resize; touch-action: none; }\n.side::after { content: \"\"; position: absolute; inset: 14px auto 14px 2px; width: 3px; border-radius: 1.5px; }\n.side:hover::after, .side:focus-visible::after { background: var(--ink); }\n.unit .side:focus-visible { outline: none; }\n\n/* For fingers everything is larger. A field with smaller letters than 16px makes an iPad zoom into the page. */\n@media (pointer: coarse) {\n  .unit { --row: 42px; }\n  .unit[data-size=standard] { --row: 46px; }\n  .unit[data-size=mini] { --row: 38px; }\n  .unit :is(input, select) { font-size: 16px; }\n  .unit input.num { width: 76px; }\n  .unit .quick, .acts button { width: 38px; }\n  .acts button::before, .quick::before { inset: 0 0 -12px; }\n  .x { width: 40px; height: 40px; }\n  .sw { width: 46px; height: 28px; }\n  .sw i { width: 20px; height: 20px; }\n  .sw[aria-checked=true] i { transform: translateX(18px); }\n  .side { width: 12px; }\n}\n\n/* A tab on the window's edge that widens into the top of the menu. */\n.unit[data-state=tab]:not([data-msg]) { width: 34px; padding-right: 0; border-radius: 12px 0 0 12px; }\n.unit[data-state=tab]:not([data-msg]) .in { border-radius: 10.5px 0 0 10.5px; }\n.unit[data-state=tab]:not([data-msg]) { --head: 41px; }\n.unit[data-state=tab]:not([data-msg]) .head { padding-left: 3px; }\n.unit[data-state=tab]:not([data-msg]) .mark { width: 27px; height: 27px; }\n.unit[data-state=tab]:not([data-msg]) :is(h2, .swap, .edge) { visibility: hidden; }\n/* A finger moves the closed menu, not the page under it. */\n.unit:not([data-state=open]) .grip { touch-action: none; }\n.unit[data-state=none]:not([data-msg]) { display: none; }\n/* The top alone, as high with progress as without. */\n.unit[data-state=line] { --head: 36px; }\n.unit[data-state=line]:has(> .in > .edge[hidden]) { --head: 41px; }\n.unit[data-state=line] .mark { width: 28px; height: 28px; }\n.unit[data-state=line] .shut b { font-size: calc(var(--font) + 2px); }\n.unit[data-state=line] .acts { width: 0; }\n.unit[data-state=line] .shut .pull { translate: 0 2px; }\n.unit[data-state=line] .quick { height: 20px; }\n.unit[data-state=line] .quick::before { inset: 0 0 -16px; }\n/* One of the site's own menus is open over it. */\n.unit[inert] { opacity: 0; }\n\n/* Nothing moves: what would unfold is there at once, and a message goes without showing the time it has left. */\n.unit[data-still], .unit[data-still] * { transition: none !important; }\n.unit[data-still] .time { display: none; }\n@media (prefers-reduced-motion: reduce) { .unit, .unit * { transition: none !important; } .time { display: none; } }\n@media (forced-colors: active) { .unit, .front, .body, .sw, .btn { border: 1px solid; } .sw[aria-checked=true] { background: Highlight; } .bar > i { background: Highlight; } }";
  return Object.freeze({ create, drawn, icon, ICONS, css });
})();

/* New versions: asks GitHub for the newest release, remembers which news were shown and which version ran last.
   Everything is in the script manager. The request goes without cookies and says nothing about the person. */
const ExpUpdates = (() => {
  const EVERY = 12 * 60 * 60 * 1000, LEASE = 30 * 1000, SHOWN = 20, VERSION = /^\d+\.\d+\.\d+$/;
  // Whether version a came after version b.
  function later(a, b) {
    const [one, other] = [a, b].map(version => String(version).split('.').map(Number)), at = one.findIndex((part, index) => part !== other[index]);
    return at >= 0 && one[at] > other[at];
  }
  // The first section of a release's text: its bullets, and whether the heading says "(quiet)".
  function details(body, version) {
    const [heading = '', ...lines] = (String(body || '').split(/^## +/m)[1] || '').split(/\r?\n/);
    const notes = lines.map(line => line.match(/^\s*[-*]\s+(.+)/)?.[1].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').trim().slice(0, 220)).filter(Boolean).slice(0, 4);
    return { details: notes, quiet: heading.replace(/^v/, '').startsWith(version) && /\(quiet\)\s*$/.test(heading) };
  }
  function create({ id, version, repository, enabled, keep }) {
    const { read, set: write } = keep;
    const cache = `exp:v3:${id}:update-cache`, shown = `exp:v3:${id}:notices-shown`, ran = `exp:v3:${id}:installed-version`;
    const page = `https://github.com/${repository}/releases`, result = (state, name) => ({ state: name, latest: state.latest || '', details: state.details || [], quiet: Boolean(state.quiet), available: Boolean(state.latest && later(state.latest, version)), installUrl: `${page}/latest/download/${id}.user.js` });
    const request = () => new Promise((resolve, reject) => GM_xmlhttpRequest({ method: 'GET', url: `https://api.github.com/repos/${repository}/releases/latest`, anonymous: true, timeout: 10000, headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
      onload: answer => answer.status === 200 ? resolve(answer.responseText) : reject(Error('HTTP ' + answer.status)), onerror: () => reject(Error('Network')), ontimeout: () => reject(Error('Timeout')) }));
    async function check(force = false) {
      if (!enabled() && !force) return result({}, 'disabled');
      // The first check of a version starts afresh: what the last one knew was about an older script.
      let state = read(cache, {}); if (state.for !== version) state = { for: version };
      const now = Date.now();
      if (!force && state.busy > now) return result(state, 'checking');
      if (!force && now - (state.at || 0) < EVERY) return result(state, 'known');
      write(cache, { ...state, at: now, busy: now + LEASE });
      try {
        const answer = JSON.parse(await request()), latest = String(answer.tag_name || '').replace(/^v/, ''); if (!VERSION.test(latest)) throw Error('Version');
        state = { for: version, at: Date.now(), latest, ...details(answer.body, latest) }; write(cache, state); return result(state, 'checked');
      } catch { write(cache, { ...state, at: now, busy: 0 }); return result(state, 'failed'); }
    }
    // True the first time a piece of news is claimed, in whichever tab.
    function claim(news) { const list = read(shown, []), had = Array.isArray(list) ? list : []; if (had.includes(news)) return false; write(shown, [...had, news].slice(-SHOWN)); return true; }
    // The version that ran here before this one, once; '' when nothing changed or another tab has said it.
    function installed() { const before = String(read(ran, '') || ''); if (before === version) return ''; write(ran, version); return before && claim('updated:' + version) ? before : ''; }
    return Object.freeze({ check, claim, installed });
  }
  return Object.freeze({ create, details, later });
})();

/* What a person can hand over when something is wrong: a long report for Diagnostics and a short one for GitHub. Both
   stay on this device until they are pasted somewhere. Page text, forms and addresses are left out. */
const ExpReport = (() => {
  const LIMIT = 100, entries = [], hooks = [], startedAt = new Date().toISOString();
  let omitted = 0, recording = false, active = true;
  // The names pages give to sign-in data: inside a text, as the key of a value, or beside a value they log.
  const HEADERS = 'authorization|cookie', SIGN_IN = 'token|passw|passphrase|secret|credential|csrf|session[-_]?id(?!ent)|api[-_]?key';
  const HEADER_TEXT = new RegExp(`((?:${HEADERS})[\\w-]{0,40})[\\\\"'\`]*\\s*[:=]\\s*[^\\n]*`, 'gi');
  const SIGN_IN_TEXT = new RegExp(`((?:${SIGN_IN})[\\w-]{0,40})[\\\\"'\`]*\\s*[:=]\\s*(?!\\[redacted\\])(?:"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|[^\\n]*)`, 'gi');
  const SIGN_IN_NAME = new RegExp(`${HEADERS}|${SIGN_IN}`, 'i');
  // Cut before matching: a page can log any amount of text, and every pattern below runs on it.
  const MATCHED = 4000;
  const namesSignIn = value => typeof value === 'string' && SIGN_IN_NAME.test(value.slice(0, MATCHED));
  const redact = value => String(value).slice(0, MATCHED)
    .replace(/\b(?:https?|wss?|file):\/\/[^\s"<>]+/gi, '[url]')
    .replace(/[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){0,8}\.[a-z]{2,24}/gi, '[email]')
    // What names itself sign-in data goes: a header, which can hold several values, with all that follows on its line,
    // anything else up to the closing quote, or without quotes the same way. A stored text is cleaned again in a report.
    .replace(HEADER_TEXT, '$1=[redacted]')
    .replace(SIGN_IN_TEXT, '$1=[redacted]')
    .replace(/\b(Bearer|Basic|OAuth)\s+\S+/gi, '$1 [redacted]')
    .replace(/\b\d{3}-\d{7}-\d{7}\b/g, '[order-id]')
    .replace(/\b(?:eyJ[\w-]+(?:\.[\w-]+)+|[A-Za-z0-9_-]{40,})\b/g, '[opaque-id]')
    // Twitch's sign-in token (30 lowercase letters and digits) and 32-digit hex device IDs.
    .replace(/\b(?:[a-z0-9]{30}|[a-f0-9]{32})\b/g, '[opaque-id]')
    .slice(0, 2000);
  // Addresses without their https: another host's, a path of the page's own, and a query or fragment by itself.
  const withoutPaths = text => text
    .replace(/(?<![\w:/])\/\/[^\s"'`<>]+/g, '[url]')
    .replace(/(?<![\w/)\]])\.{0,2}\/(?!\/)[^\s"'`<>]+/g, '[path]')
    // A relative one: two slashes or more, or a folder and a file.
    .replace(/(?<![\w./%~+-])[\w.%~+-]+(?:(?:\/[\w.%~+-]+){2}|\/[\w.%~+-]*\.[a-z][a-z0-9]{1,4}\b)[^\s"'`<>]*/gi, '[path]')
    .replace(/[?&#][^\s"'`<>=]{1,60}=[^\s"'`<>]*/g, '[query]');
  // Error messages quote the selectors, JSON and paths they failed on. For messages only (not every report string,
  // and not stacks below their first line): quoted text goes unless it is one identifier such as a property name,
  // page paths and runs of three or more digits go, and the message is capped at 200 characters.
  const cleanErrorMessage = value => withoutPaths(redact(value)
    .replace(/(?<![\w])(["'`])((?:\\.|(?!\1)[^\\])*)\1(?![\w])/g, (match, quote, inner) => /^[A-Za-z_$][\w$]{0,40}$/.test(inner) ? match : quote + '…' + quote))
    .replace(/\d{3,}/g, '#')
    .replace(/\s*\n\s*/g, ' ')
    .slice(0, 200);
  // A stack repeats the message before its frames ("Name: message" in V8). That known header is removed whole,
  // then only lines that look like frames are kept (redacted) under the cleaned message, so the stack cannot carry
  // what the message drops, even when message text resembles a frame.
  const STACK_FRAME = /^\s*at\s|@.*:\d+:\d+\)?\s*$/;
  const cleanErrorStack = (stack, message, name) => {
    if (!stack) return '';
    const label = String(name || 'Error'), text = String(message ?? '');
    const raw = String(stack);
    const first = raw.split('\n')[0];
    // The exact header first: "Name: message", "message", or "Name" alone for an error without a message (V8).
    const head = [`${label}: ${text}`, text, text ? '' : label].find(value => value && raw.startsWith(value + '\n'));
    let frames = [];
    if (head) frames = raw.slice(head.length + 1).split('\n').filter(line => STACK_FRAME.test(line));
    // Frames only (Firefox, Safari): kept, unless the first line is a header in disguise ("Name: …@file:1:2").
    else if (STACK_FRAME.test(first) && first !== label && !first.startsWith(label + ':')) frames = raw.split('\n').filter(line => STACK_FRAME.test(line));
    // Any other header (a stack captured before the message changed) is not trusted: no frames.
    // The script's own lines lie at the address of the extension that runs it, and say where the fault is.
    const cleaned = redact(frames.join('\n')).split('\n').map(line => /-extension:\/\//.test(line) ? line : withoutPaths(line)).join('\n');
    return `${redact(label)}: ${cleanErrorMessage(text)}` + (frames.length ? '\n' + cleaned : '');
  };
  const RESOURCE_INITIATOR_TYPES = new Set(['audio','beacon','css','embed','fetch','font','iframe','img','link','navigation','object','ping','script','track','video','xmlhttprequest','other']);
  const resourceInitiatorType = value => {
    const type = String(value || '').trim().toLowerCase();
    return RESOURCE_INITIATOR_TYPES.has(type) ? type : 'other';
  };
  function clean(value, depth = 0, seen = new WeakSet(), text = redact, logged = false) {
    if (depth > 8) return '[depth limit]';
    if (typeof value === 'string') return text(value);
    if (typeof value === 'bigint') return String(value);
    if (typeof value === 'function' || typeof value === 'symbol') return undefined;
    if (!value || typeof value !== 'object') return value;
    if (value instanceof Node || value === window) return undefined;
    if (seen.has(value)) return '[circular]';
    seen.add(value);
    // In what a page logs or rejects, a value can also stand beside its name: console.log('token', value), { name: 'password', value }.
    const cleanAll = items => {
      const named = logged && items.some(namesSignIn);
      return items.map(item => named && !namesSignIn(item) ? '[redacted]' : clean(item, depth + 1, seen, text, logged));
    };
    try {
      if (value instanceof Error) return { name: redact(value.name), message: cleanErrorMessage(value.message), stack: cleanErrorStack(value.stack || '', value.message, value.name) };
      if (Array.isArray(value)) return cleanAll(value.slice(0, 100));
      const fields = Object.entries(Object.getOwnPropertyDescriptors(value)).slice(0, 150).filter(([key, field]) => 'value' in field
        && !namesSignIn(key) && !/pageText|innerHTML|outerHTML|formValue|matchText|__proto__|constructor|prototype/i.test(key));
      const items = cleanAll(fields.map(([, field]) => field.value)), result = {};
      fields.forEach(([key], index) => {
        const safeKey = text(key);
        if (items[index] !== undefined && safeKey) result[safeKey] = items[index];
      });
      return result;
    } catch { return '[unavailable]'; } finally { seen.delete(value); }
  }
  function record(level, kind, values) {
    if (recording || !active) return;
    recording = true;
    try {
      entries.push({ at: new Date().toISOString(), level, kind, values: clean(values.slice(0, 10), 0, new WeakSet(), value => withoutPaths(redact(value)), /console|rejection/.test(kind)) });
      if (entries.length > LIMIT) { entries.shift(); omitted += 1; }
    } catch {} finally { recording = false; }
  }
  // Something in the product itself went wrong and was caught.
  const failed = (error, where) => record('error', 'product-error', [error instanceof Error ? error : Error(String(error)), { where, code: error?.code }]);
  for (const level of ['debug', 'log', 'info', 'warn', 'error']) {
    try {
      const original = console[level];
      if (typeof original !== 'function') continue;
      const wrapped = function(...args) { record(level, 'console', args); return Reflect.apply(original, this, args); };
      console[level] = wrapped;
      if (console[level] === wrapped) hooks.push({ level, original, wrapped });
    } catch {}
  }
  function resourceErrorDetails(target) {
    const element = target?.tagName || 'unknown';
    const root = target?.getRootNode?.();
    const host = root?.host || null;
    const owned = host?.dataset?.expOwned === '1' || target?.dataset?.expOwned === '1';
    let assetHost = null;
    try {
      const raw = target?.currentSrc || target?.src || target?.href || '';
      assetHost = raw ? new URL(raw, location.href).hostname : null;
    } catch {}
    return {
      element,
      owner: owned ? 'extrapotions' : 'page',
      assetHost,
    };
  }
  const onError = event => record('error', event.target === window ? 'runtime-error' : 'resource-error',
    event.target === window
      ? [event.error || cleanErrorMessage(event.message || ''), { line: event.lineno, column: event.colno }]
      : [resourceErrorDetails(event.target)]);
  const onRejection = event => record('error', 'unhandled-rejection', [event.reason]);
  addEventListener('error', onError, true);
  addEventListener('unhandledrejection', onRejection);

  // Diagnostics: the hardest-to-read text on screen and what covers the page, so a washed-out site can be
  // diagnosed from a copied report. Records colors and element names only, never page text.
  function readabilityScan({limit=25,budget=6000}={}){
    const RGB_RE=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/;
    const colorCache=new Map();
    let context=null;
    const rgba=color=>{
      const key=String(color||'');
      const cached=colorCache.get(key);
      if(cached)return cached;
      const m=RGB_RE.exec(key);
      let out;
      if(m){
        out=[Number(m[1])/255,Number(m[2])/255,Number(m[3])/255,m[4]===undefined?1:Math.max(0,Math.min(1,Number(m[4])))];
      }else{
        if(!context){const canvas=document.createElement('canvas');canvas.width=canvas.height=1;context=canvas.getContext('2d',{willReadFrequently:true});}
        context.clearRect(0,0,1,1);context.fillStyle='#000';context.fillStyle=key;context.fillRect(0,0,1,1);
        out=[...context.getImageData(0,0,1,1).data].map(n=>n/255);
      }
      colorCache.set(key,out);
      return out;
    };
    const channel=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,luminance=c=>.2126*channel(c[0])+.7152*channel(c[1])+.0722*channel(c[2]);
    const up=node=>node.parentElement||node.getRootNode?.().host||null;
    const css=color=>'rgb('+color.slice(0,3).map(v=>Math.round(v*255)).join(', ')+')';
    const name=node=>({tag:node.tagName.toLowerCase(),id:node.id?String(node.id).slice(0,40):'',cls:String(node.className?.baseVal??node.className??'').slice(0,80),host:node.getRootNode?.().host?.tagName.toLowerCase()||''});
    const WHITE=[1,1,1],styleCache=new WeakMap(),backdropCache=new WeakMap();
    const styleOf=node=>{let s=styleCache.get(node);if(!s){s=getComputedStyle(node);styleCache.set(node,s);}return s;};
    const backdrop=node=>{
      const trail=[];
      let base=WHITE,n=node;
      while(n){
        if(backdropCache.has(n)){base=backdropCache.get(n);break;}
        const c=rgba(styleOf(n).backgroundColor);
        trail.push([n,c]);
        if(c[3]>=.99)break;
        n=up(n);
      }
      for(let i=trail.length-1;i>=0;i--){
        const [el,c]=trail[i];
        if(c[3]>0)base=[c[0]*c[3]+base[0]*(1-c[3]),c[1]*c[3]+base[1]*(1-c[3]),c[2]*c[3]+base[2]*(1-c[3])];
        backdropCache.set(el,base);
      }
      return base;
    };
    const isOwned=node=>node.dataset?.expOwned==='1';
    const nodes=[];
    const walk=root=>{
      const stack=[],initial=root.children||[];
      for(let i=initial.length-1;i>=0;i--)stack.push(initial[i]);
      while(stack.length&&nodes.length<budget){
        const node=stack.pop();
        if(isOwned(node))continue;
        nodes.push(node);
        const kids=node.children||[];
        for(let i=kids.length-1;i>=0;i--)stack.push(kids[i]);
        if(node.shadowRoot){
          const shadowKids=node.shadowRoot.children||[];
          for(let i=shadowKids.length-1;i>=0;i--)stack.push(shadowKids[i]);
        }
      }
    };
    walk(document);
    const rows=[];
    for(const node of nodes){
      const text=[...node.childNodes].reduce((sum,child)=>sum+(child.nodeType===3?child.textContent.trim().length:0),0);
      if(!text)continue;
      const box=node.getBoundingClientRect();
      if(!box.width||!box.height||box.bottom<0||box.top>innerHeight*2)continue;
      const style=styleOf(node),fg=rgba(style.color),bg=backdrop(node),mixed=fg.slice(0,3).map((v,i)=>v*fg[3]+bg[i]*(1-fg[3]));
      const a=luminance(mixed),b=luminance(bg);
      rows.push({ratio:Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100,...name(node),textLength:text,color:style.color,background:css(bg),opacity:style.opacity,
        ...(style.filter!=='none'?{filter:style.filter}:{})});
    }
    rows.sort((x,y)=>x.ratio-y.ratio);
    const layer=node=>{const style=styleOf(node);return {...name(node),background:style.backgroundColor,opacity:style.opacity,position:style.position,...(style.filter!=='none'?{filter:style.filter}:{}),...(style.backdropFilter&&style.backdropFilter!=='none'?{backdropFilter:style.backdropFilter}:{}),...(style.mixBlendMode!=='normal'?{blend:style.mixBlendMode}:{})};};
    const points=[[.5,.4],[.1,.4],[.5,.85]].map(([x,y])=>{
      const px=Math.round(innerWidth*x),py=Math.round(innerHeight*y);
      const stack=document.elementsFromPoint(px,py).filter(node=>!node.closest('[data-exp-owned="1"]')).slice(0,6).map(layer);
      let root=document,deepest=null;for(let i=0;i<20;i++){const hit=root.elementFromPoint(px,py);if(!hit||hit===deepest)break;deepest=hit;if(!hit.shadowRoot)break;root=hit.shadowRoot;}
      const chain=[];for(let n=deepest;n&&chain.length<10;n=up(n))chain.push(layer(n));
      return {x:px,y:py,stack,chain};
    });
    // Click-through layers (pointer-events:none) never show up at a point, so list large painted layers too.
    const overlays=[];
    for(const node of nodes){
      if(overlays.length>=8)break;
      const style=styleOf(node);if(style.position!=='fixed'&&style.position!=='absolute'&&style.position!=='sticky')continue;
      const box=node.getBoundingClientRect(),area=Math.max(0,Math.min(box.right,innerWidth)-Math.max(box.left,0))*Math.max(0,Math.min(box.bottom,innerHeight)-Math.max(box.top,0));
      if(area<innerWidth*innerHeight*.5)continue;
      const painted=rgba(style.backgroundColor)[3]>0||style.filter!=='none'||(style.backdropFilter&&style.backdropFilter!=='none')||style.mixBlendMode!=='normal';
      if(painted)overlays.push({...layer(node),coverage:Math.round(area/(innerWidth*innerHeight)*100)/100,pointerEvents:style.pointerEvents,zIndex:style.zIndex});
    }
    return {scanned:nodes.length,truncated:nodes.length>=budget,viewport:{width:innerWidth,height:innerHeight},colorScheme:styleOf(document.documentElement).colorScheme,worst:rows.slice(0,limit),overlays,points};
  }
  // options: { id, name, version, own, unit, scan }. scan adds the hardest-to-read text and what covers the page, for the
  // products that change a site's colours.
  function long({ id, name, version, own = {}, unit = null, scan = false }) {
    const count = selector => document.querySelectorAll(selector).length;
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const byType = {};
    for (const entry of resources) {
      const summary = byType[resourceInitiatorType(entry.initiatorType)] ||= { count: 0, durationMs: 0, transferBytes: 0 };
      summary.count++; summary.durationMs += Math.round(entry.duration); summary.transferBytes += entry.transferSize || 0;
    }
    const page = { origin: location.origin, protocol: location.protocol, readyState: document.readyState, contentType: document.contentType, characterSet: document.characterSet, compatibilityMode: document.compatMode, language: document.documentElement?.lang || null, direction: document.documentElement?.dir || 'auto',
      structure: { elements: count('*'), headings: count('h1,h2,h3,h4,h5,h6'), links: count('a[href]'), forms: count('form'), inputs: count('input,select,textarea'), buttons: count('button,[role="button"]'), images: count('img'), videos: count('video'), audio: count('audio'), frames: count('iframe'), scripts: count('script'), stylesheets: document.styleSheets.length },
      layout: { documentWidth: document.documentElement?.scrollWidth || 0, documentHeight: document.documentElement?.scrollHeight || 0, scrollX, scrollY, horizontalOverflow: (document.documentElement?.scrollWidth || 0) > innerWidth },
      preferences: { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, darkColorScheme: matchMedia('(prefers-color-scheme: dark)').matches, forcedColors: matchMedia('(forced-colors: active)').matches },
      performance: { navigation: navigation ? { type: navigation.type, durationMs: Math.round(navigation.duration), responseMs: Math.round(navigation.responseEnd), domInteractiveMs: Math.round(navigation.domInteractive), domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd), loadMs: Math.round(navigation.loadEventEnd), redirectCount: navigation.redirectCount } : null, resources: { count: resources.length, byType }, paint: performance.getEntriesByType('paint').map(e => ({ name: e.name, startMs: Math.round(e.startTime) })) },
      privacy: { pageText: 'excluded', formValues: 'excluded', urlPathsAndQueries: 'excluded', resourceUrls: 'excluded', cookiesAndStorage: 'excluded' } };
    const environment = { hostname: location.hostname, topLevelContext: window.top === window.self, visibility: document.visibilityState, online: navigator.onLine, language: navigator.language, userAgent: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio } };
    const rect = node => { const box = node.getBoundingClientRect(); return { left: Math.round(box.left), top: Math.round(box.top), width: Math.round(box.width), height: Math.round(box.height) }; };
    let manager = null;
    try { if (typeof GM_info === 'object') manager = { name: GM_info.scriptHandler || null, version: GM_info.version || null, injectInto: GM_info.injectInto || null }; } catch {}
    return { ...clean(own), report: name + ' Diagnostics', product: { id, version }, generatedAt: new Date().toISOString(), manager, page, environment,
      menu: unit ? { state: unit.dataset.state, size: unit.dataset.size, theme: unit.dataset.mode, box: rect(unit) } : null,
      console: { startedAt, limit: LIMIT, omitted, hooks: hooks.map(h => ({ level: h.level, installed: console[h.level] === h.wrapped })), entries: clean(entries) },
      ...(scan ? { readability: (() => { try { return readabilityScan(); } catch (error) { return { error: String(error?.message || error) }; } })() } : {}) };
  }
  const plain=(value,limit=200)=>String(value||'').replace(/https?:\/\/\S+/gi,'[link]').replace(/\S+@\S+/g,'[address]').replace(/\s+/g,' ').trim().slice(0,limit);
  function browserName(agent=''){
    const version=pattern=>(agent.match(pattern)||[])[1];
    const name=version(/Edg\/(\d+)/)?'Edge '+version(/Edg\/(\d+)/):version(/OPR\/(\d+)/)?'Opera '+version(/OPR\/(\d+)/):version(/Firefox\/(\d+)/)?'Firefox '+version(/Firefox\/(\d+)/):version(/Chrome\/(\d+)/)?'Chrome '+version(/Chrome\/(\d+)/):version(/Version\/(\d+)[^ ]* Safari/)?'Safari '+version(/Version\/(\d+)[^ ]* Safari/):'Unknown browser';
    const os=/Windows/.test(agent)?'Windows':/Android/.test(agent)?'Android':/iPhone|iPad/.test(agent)?'iOS':/Mac OS X/.test(agent)?'macOS':/CrOS/.test(agent)?'ChromeOS':/Linux/.test(agent)?'Linux':'Unknown OS';
    return name+' · '+os;
  }
  // The minimum to look into a problem, short enough to be read before it is pasted. changed: the settings that differ
  // from the defaults.
  function short(report, { name, status, changed } = {}) {
    const lines = [], add = (label, value) => { if (value) lines.push('- ' + label + ': ' + value); }, env = report.environment || {};
    add('Product', name + ' ' + report.product.version); add('Status', [plain(status?.value), plain(status?.reason)].filter(Boolean).join(' - '));
    add('Userscript manager', report.manager?.name ? plain(report.manager.name + ' ' + (report.manager.version || ''), 60) : '');
    add('Browser', env.userAgent ? browserName(env.userAgent) : ''); add('Site', plain(env.hostname, 100));
    if (env.viewport) add('Window', env.viewport.width + '×' + env.viewport.height + ' @' + env.viewport.pixelRatio + 'x');
    if (changed) add('Changed settings', Object.entries(changed).slice(0, 25).map(([key, value]) => key + ': ' + plain(JSON.stringify(value), 60)).join(', ') || 'none');
    // A recorded message is a list of values: texts, and errors with a name and a message.
    const said = entry => (entry.values || []).map(value => typeof value === 'string' ? value : value?.message ? [value.name, value.message].filter(Boolean).join(': ') : '').filter(Boolean).join(' ');
    const errors = (report.console?.entries || []).filter(entry => /error|warn/.test(entry.level)).map(said).filter(Boolean).slice(-5);
    if (errors.length) lines.push('- Recent errors:', ...errors.map(error => '  - ' + plain(error, 200)));
    const recent = (Array.isArray(report.activity) ? report.activity : []).filter(entry => entry?.message).slice(-5);
    if (recent.length) lines.push('- Recent activity:', ...recent.map(entry => '  - ' + new Date(entry.at).toLocaleTimeString() + ' · ' + plain(entry.message, 120)));
    return lines.join('\n');
  }
  // The address of GitHub's form says only the product and its version.
  function issueUrl({ name, version, repository, copied }) {
    const body = 'Product: ' + name + ' v' + version + '\n\nWhat happened?\n\nSteps to reproduce\n1. \n\nExpected behavior\n\nActual behavior\n\n' + (copied ? 'Report\n(It is on your clipboard. Paste it here and remove what you do not want to share.)\n' : 'Browser and userscript manager\n\n');
    return 'https://github.com/' + repository + '/issues/new?title=' + encodeURIComponent('[' + name + ' ' + version + '] Issue') + '&body=' + encodeURIComponent(body);
  }
  function dispose() {
    active = false;
    for (const { level, original, wrapped } of hooks) if (console[level] === wrapped) console[level] = original;
    removeEventListener('error', onError, true); removeEventListener('unhandledrejection', onRejection);
  }
  return Object.freeze({ long, short, issueUrl, failed, dispose, cleanErrorMessage, cleanErrorStack });
})();

/* Puts a product's menu on a page: its host on top of it, its place and look, the rows every product has (Look and
   System) and its messages. What the menu remembers about itself is in the script manager, where a site can't read it.

   ExpProduct.mount({ id, name, version, mark, repository, support, notes, keep, shortcut,
     loud,                           the newest version that was not marked quiet: only news of that kind is told after an update
     settings(), change(patch),      the product's settings: uiTheme, siteColors, reduceMotion, updateNotifications, marks, …
     describe(),                     { title, sub, percent, card, status: { value, tone, buttons }, drawers, look(), system() }
     closed(),                       which closed form: tab, card, line or none
     spot(state, width),             a place of the product's own for a menu that is this wide while it is closed, or null for the one
                                     on the window's edge: { top, right or left, width or room, at }: exactly this wide, or at
                                     most; at names what it sits on, and it glides when that changes
     placed(state, height),          told how high it is there
     keepClear(),                    boxes of the site's own controls that the closed menu on the window's edge stays off
     siteTheme,                      false where the product does not colour the site
     idle(),                         how long an open menu nobody touches stays, in milliseconds (0: until it is closed)
     report(), changed(), scan,      facts for Diagnostics; settings that differ from the defaults; see ExpReport.long
     ready(),                        whether the settings are the person's own yet; until then no update check
     transfer: { name, write(), read(value) },
     sync,                           see ExpSync.create
     resetting()                     what else to clear at a Reset, before the page loads again }) */
const ExpProduct = (() => {
  const WIDTH = Object.freeze({ compact: 304, standard: 324, mini: 252 }), EDGE = 8, TAB = { width: 34, height: 44 }, ARM_MS = 4000, TOLD_MS = 2000, IDLE_MS = 15000, READ_MS = 30000, LARGEST = 200e6, WIDEST = 720, PAGE_ROOM = 160, LOW = 420, STAYS = 400, GLIDE_MS = 300, HOLD_MS = 2000;
  const MODES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']], SIZES = [['compact', 'Compact'], ['standard', 'Standard'], ['mini', 'Mini']];

  // Size, width, the tab's place on the edge and the last drawer. Up to 4.x they were in every site's own storage: they
  // move here once, and what is left there is deleted as soon as they are saved. What can't be read there is tried again
  // on the next page: until then only what the person has chosen is saved. After a Reset nothing older is taken any more.
  function memory(id, keep) {
    const key = `exp:v3:${id}:menu`, old = name => { try { return keep.resets ? null : localStorage.getItem(name); } catch { closed = true; return null; } };
    let value = keep.read(key, null), closed = false, moved = true, chosen = value?.later ? value : { later: true };
    const save = () => keep.set(key, closed ? chosen : value);
    if (!value || typeof value !== 'object' || value.later) {
      const size = old('exp:suite:menu-size'); value = { size: Object.hasOwn(WIDTH, size) ? size : 'compact', width: Number(old('exp:suite:menu-width')) || 0, drawer: '' };
      const delta = Number(old('exp:v3:launcher-grid-delta')); if (delta) value.top = Math.max(0, Math.min(1, (innerHeight - 60 + delta) / innerHeight)); value = { ...value, ...chosen }; delete value.later; moved = !closed && save();
    }
    if (moved) for (const name of ['exp:suite:menu-size', 'exp:suite:menu-width', 'exp:suite:menu-tab:' + id, 'exp:v3:launcher-order', 'exp:v3:launcher-grid-delta', `exp:v3:${id}:update-cache`]) try { localStorage.removeItem(name); } catch {}
    return Object.freeze({ get: name => value[name], set(name, next) { if (value[name] === next) return; value = { ...value, [name]: next }; chosen = { ...chosen, [name]: next }; save(); } });
  }

  // Sites take foreign elements out, hide them or build their page anew. The menu's comes back each time, in the top layer.
  function hold(host) {
    const root = document.documentElement, attributes = ['hidden', 'inert', 'aria-hidden', 'popover']; host.dataset.expOwned = '1';
    function ensure() {
      if (host.parentNode !== root) root.append(host);
      for (const name of attributes.slice(0, 3)) host.removeAttribute(name);
      if (host.getAttribute('popover') !== 'manual') host.setAttribute('popover', 'manual');
      try { if (!host.matches(':popover-open')) host.showPopover(); } catch {}
    }
    const soon = () => queueMicrotask(ensure), own = new MutationObserver(soon), page = new MutationObserver(() => { if (host.parentNode !== root) soon(); }), timer = setInterval(ensure, HOLD_MS);
    ensure(); own.observe(host, { attributes: true, attributeFilter: attributes }); page.observe(root, { childList: true }); host.addEventListener('toggle', soon);
    return () => { own.disconnect(); page.disconnect(); clearInterval(timer); host.removeEventListener('toggle', soon); };
  }

  function mount(options) {
    const { id, name, version, sync, keep = ExpKeep.open(options.id) } = options, kept = memory(id, keep), host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
    const dark = matchMedia('(prefers-color-scheme: dark)'), told = new Map(), cleanups = [];
    let shows = false, armed = 0, resetting = false, frame = 0, gone = false, update = null, refused = false, shift = 0, drag = null, idle = 0, pull = null, spot = null, was = '', glide = 0;
    const on = (node, type, run, how) => { node.addEventListener(type, run, how); cleanups.push(() => node.removeEventListener(type, run, how)); };
    host.id = `exp-${id}-root`;
    // A button, known by its label or an id of its own, says for two seconds what came of it; then it has its name again.
    const tell = (button, text) => { told.set(button, text); menu.update(); setTimeout(() => { if (told.get(button) === text) { told.delete(button); if (!gone) menu.update(); } }, TOLD_MS); };
    const button = (label, press, rest = {}) => ({ id: `${id}-${label.toLowerCase().replace(/\W+/g, '-')}`, press, ...rest, label: told.get(rest.id || label) || label });
    const releaseUrl = `https://github.com/${options.repository}/releases`;

    // Look and System: the same rows in the same order everywhere, the product's own after them.
    const look = own => { const now = options.settings(); return [
      { kind: 'pick', id: 'ui-theme', label: 'Menu Theme', options: MODES, value: now.uiTheme, set: uiTheme => options.change({ uiTheme }) },
      options.siteTheme !== false && { kind: 'pick', id: 'site-colors', label: 'Site Theme', options: MODES, value: now.siteColors, set: siteColors => options.change({ siteColors }) },
      { kind: 'pick', id: 'menu-size', label: 'Menu Size', options: kept.get('width') ? [['custom', 'Custom'], ...SIZES] : SIZES, value: kept.get('width') ? 'custom' : kept.get('size'), set: size => { if (size !== 'custom') { kept.set('size', size); kept.set('width', 0); } } },
      { kind: 'switch', id: 'reduce-motion', label: 'Reduce Motion', on: now.reduceMotion, set: reduceMotion => options.change({ reduceMotion }) },
      { kind: 'gap' }, ...(own.look?.() || [])]; };
    const system = own => { const now = options.settings(), status = own.status || {}; return [
      keep.outdated() ? { kind: 'line', id: 'status', label: 'Status', sub: wasReset, value: 'Needs Attention', tone: 'bad', buttons: [reload] }
        : { kind: 'line', id: 'status', label: 'Status', sub: status.reason, value: status.value, tone: status.tone, buttons: status.buttons },
      ...(sync ? [shared()] : []), ...(own.system?.() || []),
      { kind: 'switch', id: 'update-notifications', label: 'Update Notifications', on: now.updateNotifications, set: updateNotifications => { options.change({ updateNotifications }); if (updateNotifications) check(true); } },
      { kind: 'gap' },
      ...(options.transfer ? [{ kind: 'line', label: 'Settings Transfer', buttons: [button('Export', () => save('Export', options.transfer.name, options.transfer.write)), button('Import', () => load('settings', async value => await options.transfer.read(value) !== false && tell('Import', 'Imported')))] }] : []),
      { kind: 'line', label: 'Diagnostics', buttons: [button(shows ? 'Hide' : 'Show', () => { shows = !shows; }), button('Copy', () => { copy('Copy', () => JSON.stringify(report(), null, 2)); sync?.report(true); })] },
      ...(shows ? [{ kind: 'text', id: 'diagnostics', value: JSON.stringify(report(), null, 2) }] : []),
      { kind: 'wide', id: 'report', buttons: [button('Report a Problem', complain)] },
      { kind: 'wide', id: 'reset', buttons: [button(resetting ? 'Resetting…' : armed ? 'Tap Again to Reset' : 'Reset All Settings', reset, { id: `${id}-reset`, tone: 'danger', disabled: resetting })] }]; };
    // Closed until somebody wants it. A file does the same for devices without a service.
    const shared = () => { const { value, tone, sub } = sync.status, saved = `${id}-sync-export`, merged = `${id}-sync-merge`; return { kind: 'more', id: 'sync', label: 'Sync', sub, value, tone, rows: () => [
      { kind: 'field', id: 'sync-address', label: 'Address', placeholder: 'https://', value: sync.address, set: sync.use },
      { kind: 'field', id: 'sync-device', label: 'Device', placeholder: sync.kindOfDevice, value: sync.chosen, set: sync.call }, ...sync.rows(),
      { kind: 'line', id: 'sync-file', label: 'Sync File', buttons: [button('Export', () => save(saved, `${id}-sync.json`, sync.write), { id: saved }), button('Merge', () => load('sync', value => tell(merged, sync.read(value) ? 'Merged' : 'Nothing New')), { id: merged })] }] }; };
    const describe = state => { const own = options.describe(state); return { ...own, drawers: [...own.drawers, { id: 'look', name: 'Look', icon: 'pen', rows: () => look(own) }, { id: 'system', name: 'System', icon: 'gear', rows: () => system(own) }] }; };

    const report = () => ExpReport.long({ id, name, version, unit, own: options.report?.(), scan: options.scan });
    async function copy(label, text) { try { await navigator.clipboard.writeText(text()); tell(label, 'Copied'); return true; } catch { tell(label, 'Copy Failed'); return false; } }
    // GitHub's form gets the product and its version; the short report goes to the clipboard, to be read and pasted.
    async function complain() {
      let copied = false; try { await navigator.clipboard.writeText(ExpReport.short(report(), { name, status: options.describe().status, changed: options.changed?.() })); copied = true; } catch {}
      visit(ExpReport.issueUrl({ name, version, repository: options.repository, copied }));
    }
    function visit(href) { const link = document.createElement('a'); Object.assign(link, { href, target: '_blank', rel: 'noopener noreferrer' }); link.click(); }
    const failed = (title, reason) => menu.say({ kind: 'note', title, notes: [reason] });
    function save(key, file, write) {
      let data; try { data = JSON.stringify(write(), null, 2); } catch (error) { return failed('Not Exported', String(error.message)); }
      const link = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      Object.assign(link, { href: url, download: file }); link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); tell(key, 'Saved');
    }
    function load(kind, read) {
      const input = document.createElement('input'); Object.assign(input, { type: 'file', accept: '.json,application/json' });
      input.addEventListener('change', async () => {
        try { const file = input.files[0]; if (!file) return; if (file.size > LARGEST) throw Error(`The file is larger than ${LARGEST / 1e6} MB.`); await read(JSON.parse(await file.text())); }
        catch (error) { failed(kind === 'sync' ? 'Not Merged' : 'Not Imported', error instanceof SyntaxError ? `This is not a ${kind} file.` : String(error.message)); }
      });
      input.click();
    }
    // The first tap arms it, the second within four seconds resets.
    async function reset() {
      if (!armed) { armed = setTimeout(() => { armed = 0; if (!gone) menu.update(); }, ARM_MS); return; }
      clearTimeout(armed); armed = 0; resetting = true;
      try { refused = true; keep.reset(); await options.resetting?.(); location.reload(); }
      catch { resetting = refused = false; menu.say({ kind: 'note', title: 'Reset Did Not Complete', notes: ['The script manager kept something. Try again.'] }); }
    }

    // Another tab has reset the product: said once, when this page first wants to save something.
    const wasReset = keep.unread ? 'Saved settings could not be read. Reload this page to save again.' : `${name} was reset. Reload this page to save again.`, reload = { id: `${id}-reload`, label: 'Reload', tone: 'main', press: () => location.reload() };
    keep.onRefused(() => { if (refused || gone) return; refused = true; menu.say({ kind: 'note', title: keep.unread ? 'Not Saved' : `${name} Was Reset`, notes: ['Reload this page to save again.'], stay: true, buttons: [reload] }); });

    // Messages: after an update, for a new version, and the changelog on request.
    const versionNote = (kind, title, of, notes, buttons = []) => menu.say({ kind, title, version: 'v' + of, notes, stay: kind === 'changelog', buttons: [button('GitHub Release', () => visit(`${releaseUrl}/tag/v${of}`)), ...buttons] });
    const changelog = () => { if (menu.message?.kind === 'changelog') return menu.dismiss(); menu.open(); versionNote('changelog', 'Changelog', version, options.notes); };
    const updates = ExpUpdates.create({ id, version, repository: options.repository, keep, enabled: () => (options.ready?.() ?? true) && options.settings().updateNotifications });
    async function check(force = false) {
      const found = await updates.check(force); if (gone) return found;
      update = found.available ? found : null; if (update) host.dataset.expUpdate = '1'; else delete host.dataset.expUpdate; menu.update();
      if (update && !found.quiet && (force || updates.claim('available:' + found.latest))) versionNote('available', `${name} ${found.latest} Is Ready`, found.latest, found.details, [button('Install Update', () => { visit(found.installUrl); options.installing?.(found.latest); }, { tone: 'main' })]);
      if (force && found.state === 'failed') menu.say({ kind: 'note', title: 'Update Check Failed', notes: ['GitHub did not answer. The next check comes by itself.'], ms: 8000 });
      return found;
    }

    const menu = ExpMenu.create({ name, mark: options.mark, describe, closed: options.closed, place, drawer: kept.get('drawer'), onDrawer: drawer => kept.set('drawer', drawer), onState: state => { used(); if (state === 'open') raise(); options.onState?.(state); },
      actions: [...(options.support ? [{ icon: 'heart', label: 'Support ' + name, press: () => visit(options.support) }] : []), { icon: 'notes', label: 'Changelog', press: changelog }] });
    const unit = menu.element; unit.dataset.product = id;

    // The open menu can be made wider at its left edge, by hand or with the arrow keys, Home and End. A double click or a
    // Menu Size sets it back.
    const side = document.createElement('div'), preset = () => WIDTH[kept.get('size')] || WIDTH.compact, widest = () => Math.min(WIDEST, innerWidth - PAGE_ROOM);
    const fit = width => Math.round(Math.max(WIDTH.mini, Math.min(Math.max(preset(), widest()), width))), wide = () => { const chosen = pull?.to || kept.get('width'); return chosen && fit(chosen); }, widen = width => { kept.set('width', width && fit(width)); menu.update(); };
    side.className = 'side'; side.tabIndex = 0; for (const [key, value] of [['role', 'separator'], ['aria-orientation', 'vertical'], ['aria-label', 'Menu Width'], ['aria-valuemin', WIDTH.mini], ['aria-valuemax', WIDEST]]) side.setAttribute(key, value);
    unit.append(side);
    on(side, 'pointerdown', event => { if (event.button !== 0) return; event.preventDefault(); try { side.setPointerCapture(event.pointerId); } catch {} pull = { from: event.clientX, width: wide() || preset(), to: 0 }; });
    on(side, 'pointermove', event => { if (pull) { pull.to = pull.width + pull.from - event.clientX; layout(); } });
    for (const type of ['pointerup', 'pointercancel']) on(side, type, () => { if (!pull) return; const { to } = pull; pull = null; if (to) widen(to); else layout(); });
    on(side, 'dblclick', () => widen(0));
    on(side, 'keydown', event => { const now = wide() || preset(), next = { ArrowLeft: now + 16, ArrowRight: now - 16, Home: WIDTH.mini, End: WIDEST }[event.key]; if (next) { event.preventDefault(); widen(next); } });
    // Whatever layer the site has opened since, the menu comes on top when it opens.
    function raise() { try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch {} }

    // On the window's edge the closed menu keeps its height, clear of the site's own buttons, and can be moved. The open one
    // starts there and moves up only as far as it must to fit. In a place of the product's own it stays as long as it has
    // STAYS below it.
    const isTab = () => unit.dataset.state === 'tab' && !unit.hasAttribute('data-msg'), closedHeight = () => isTab() ? TAB.height : menu.height();
    const savedTop = () => Math.max(EDGE, Math.min(innerHeight - closedHeight() - EDGE, Math.round(drag?.to ?? (kept.get('top') ?? .2) * innerHeight))), edgeTop = () => savedTop() + shift;
    const move = to => { kept.set('top', Math.max(0, Math.min(1, to / innerHeight))); shift = 0; clear(); layout(); };
    function clear() {
      if (drag || menu.isOpen || spot) return false;
      const tab = unit.dataset.state === 'tab', right = document.documentElement.clientWidth - (tab ? 0 : EDGE), left = right - (tab ? TAB.width : parseFloat(unit.style.getPropertyValue('--w'))), top = savedTop();
      const next = ExpPlace.shift({ left, right, top, bottom: top + (tab ? TAB.height : menu.height()) }, host, options.keepClear?.());
      if (next === shift) return false; shift = next; place(unit, unit.dataset.state); return true;
    }
    function place(node, state) {
      const now = options.settings(), open = state === 'open', message = node.hasAttribute('data-msg');
      const closed = Math.min(innerWidth - 2 * EDGE, preset()); spot = options.spot?.(state, closed) || null;
      const room = spot?.room ?? innerWidth - 2 * EDGE, low = menu.hasCard && innerHeight < LOW && room >= (spot?.width || closed) * 2, whole = low && open;
      const width = spot?.width || Math.min(whole ? Math.floor(room / 2) : room, open && wide() || closed), form = state + message + (spot?.at || '');
      const set = (name, value) => { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); }, mark = (name, value) => { if (node.dataset[name] !== value) node.dataset[name] = value; };
      mark('mode', now.uiTheme === 'light' || now.uiTheme === 'dark' ? now.uiTheme : dark.matches ? 'dark' : 'light'); mark('size', kept.get('size')); node.toggleAttribute('data-still', now.reduceMotion === true); node.toggleAttribute('data-marks', now.marks === true);
      const moved = Boolean(was) && was !== form; was = form; if (moved) { node.dataset.moves = ''; clearTimeout(glide); glide = setTimeout(() => delete node.dataset.moves, GLIDE_MS); }
      set('--w', width + 'px'); node.toggleAttribute('data-low', low);
      side.hidden = !open || low || Boolean(spot?.width) || Math.min(widest(), room) <= preset(); if (side.getAttribute('aria-valuenow') !== String(width)) side.setAttribute('aria-valuenow', width);
      const high = isTab() ? TAB.height : menu.height(), from = spot ? spot.top : edgeTop(), needs = whole ? innerHeight : spot ? Math.min(high, STAYS) : high;
      const top = Math.max(Math.min(from, EDGE), Math.min(from, innerHeight - EDGE - needs)), wideOut = whole ? width * 2 : width;
      const right = spot ? spot.right ?? innerWidth - spot.left - wideOut : isTab() ? 0 : EDGE, exact = !spot || spot.width && !whole;
      set('--room', innerHeight - EDGE - top + 'px'); set('top', top + 'px'); set('right', (exact ? right : Math.max(EDGE, Math.min(right, innerWidth - EDGE - wideOut))) + 'px');
      if (spot && !open && !message) options.placed?.(state, high);
      return moved;
    }
    // An open menu nobody touches closes by itself, not before there was time to read a message in it.
    function used() { clearTimeout(idle); const after = options.idle?.() ?? IDLE_MS; if (menu.isOpen && after) idle = setTimeout(() => menu.close(), menu.message ? Math.max(after, READ_MS) : after); }
    const layout = () => { if (!frame && !gone) frame = requestAnimationFrame(() => { frame = 0; menu.settle(); }); };
    // A constructed sheet also works where a site's rules forbid style elements. Where the browser doesn't take one, an element.
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(ExpMenu.css); root.adoptedStyleSheets = [sheet]; } catch {}
    root.append(unit); document.documentElement.append(host);
    if (getComputedStyle(unit).position !== 'fixed') { const style = document.createElement('style'); style.textContent = ExpMenu.css; root.prepend(style); }
    cleanups.push(hold(host));
    on(window, 'resize', layout); on(dark, 'change', layout);
    // A press outside closes the menu. It reaches the page as well: nothing is taken away from the site.
    on(document, 'pointerdown', event => { if (menu.isOpen && !event.composedPath().includes(host)) menu.close(); }, true);
    if (options.shortcut) on(window, 'keydown', event => { if (event.altKey && event.shiftKey && !event.repeat && event.key.toLowerCase() === options.shortcut) { event.preventDefault(); menu.toggle(); } });
    for (const type of ['pointerdown', 'click', 'wheel', 'keydown', 'input', 'change']) on(unit, type, used, { passive: true });
    // On the window's edge the closed menu can be moved along it, by hand or with Alt and the arrow keys.
    on(unit, 'pointerdown', event => { if (!menu.isOpen && !spot && event.button === 0 && event.target.closest('.grip')) drag = { from: event.clientY, top: edgeTop(), to: 0 }; });
    on(window, 'pointermove', event => { if (!drag || !drag.to && Math.abs(event.clientY - drag.from) < 5) return; drag.to = Math.max(1, drag.top + event.clientY - drag.from); shift = 0; layout(); }, true);
    for (const type of ['pointerup', 'pointercancel']) on(window, type, () => {
      if (!drag) return; const { to } = drag; drag = null; if (!to) return;
      move(to); unit.dataset.moved = ''; setTimeout(() => delete unit.dataset.moved, 0);
    }, true);
    on(unit, 'click', event => { if (unit.hasAttribute('data-moved')) { event.stopPropagation(); event.preventDefault(); } }, true);
    on(unit, 'keydown', event => { const by = { ArrowUp: -16, ArrowDown: 16 }[event.key]; if (!by || !event.altKey || menu.isOpen || spot) return; event.preventDefault(); move(edgeTop() + by); });
    cleanups.push(ExpPlace.watch(clear));

    menu.update(); clear();
    const before = updates.installed();
    if (before && options.settings().updateNotifications && ExpUpdates.later(options.loud || version, before)) versionNote('updated', `${name} Updated`, version, options.notes);
    check(); sync?.start({ report, changed: () => { if (!gone) menu.update(); } });
    return Object.freeze({ host, root, menu, layout, button, tell, changelog, check, open: menu.open, close: () => menu.close(), update: menu.update, get newer() { return update; },
      destroy() { gone = true; sync?.stop(); cancelAnimationFrame(frame); for (const timer of [armed, idle, glide]) clearTimeout(timer); for (const undo of cleanups.splice(0)) undo(); host.remove(); } });
  }
  return Object.freeze({ mount });
})();

const RC = {"VERSION":"5.0.0","NOTES":["A new look: one menu, cut from the metal of Thread's icon, that unfolds from its tab. News appears in it too.","Sync keeps read posts, filters, tags, notes and collections the same on all your devices, for each Reddit account, through a small service of your own or a file. Off until you set it up under System.","Reduce Motion also stills what Thread moves on Reddit's pages.","Gone: settings pasted as text. Settings, notes and collections still go out and come in as a file."],"LOUD":"5.0.0","ICON":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 128\"><style>.sm{display:none}@media (max-width:48px){.fine{display:none}}@media (max-width:28px){.lg{display:none}.sm{display:inline}}</style><g class=\"lg\" transform=\"matrix(0.781 0 0 0.781 -14.1354 -14.1354)\"><defs>\n<path id=\"xp\" d=\"M53.8 36.4L55.1 41.4L59.2 46.9L64.4 51.2L70.6 54.9L77.6 58.4L85.3 61.6L93.4 64.7L101.4 67.7L109.2 70.5L116.1 73.2L122 75.7L126.4 77.8L128.8 79.3L129.4 79.2L129.6 79.9L146.3 77.7L145.7 72.4L142.1 66.4L137.1 61.9L131.2 58L124.3 54.5L116.8 51.2L108.8 48.1L100.7 45.1L92.9 42.2L85.6 39.5L79.4 37L74.6 34.7L71.6 33L70.6 32.6L70.2 31.6ZM129.8 31.6L130.1 33L129.5 34.3L126.6 36.7L121.9 39.7L115.7 42.7L108.5 45.8L100.7 48.8L92.6 51.8L84.6 54.7L77 57.6L70.1 60.6L64.1 63.7L59 67.4L54.9 72.6L53.5 77.7L70.6 79.9L70 79L70.1 78.3L72.4 76L76.7 73.1L82.5 70.1L89.5 67L97.2 64L105.2 61L113.3 58.1L121 55.2L128.1 52.2L134.3 49.2L139.7 45.7L144.2 41L146.2 36.4ZM129.4 76.2L129.9 77L130 77.6L128 79.7L124.2 82.3L118.9 85.2L112.5 88.1L105.4 91L97.7 93.9L90 96.7L82.5 99.5L75.4 102.3L69 105.1L63.4 108.2L58.6 111.8L54.8 116.9L53.5 121.8L70.6 123.8L70.1 123L70 122.4L72 120.3L75.8 117.7L81.1 114.8L87.5 111.9L94.6 109L102.3 106.1L110 103.3L117.5 100.5L124.6 97.7L131 94.9L136.6 91.8L141.4 88.2L145.2 83.1L146.5 78.2ZM53.7 78.2L54.2 83.3L57.6 89.1L62.2 93.6L67.7 97.3L74 100.7L81.1 103.9L88.6 106.9L96.3 109.8L104 112.6L111.2 115.3L117.6 117.8L122.9 120.1L126.8 122.1L128.9 123.3L129.4 123.2L129.6 123.8L146.3 121.8L145.8 116.7L142.4 110.9L137.8 106.4L132.3 102.7L126 99.3L118.9 96.1L111.4 93.1L103.7 90.2L96 87.4L88.8 84.7L82.4 82.2L77.1 79.9L73.2 77.9L71.1 76.7L70.6 76.8L70.4 76.2ZM53.7 122.3L54.3 127.6L57.9 133.6L62.9 138.1L68.8 142L75.7 145.5L83.2 148.8L91.2 151.9L99.3 154.9L107.1 157.8L114.4 160.5L120.6 163L125.4 165.3L128.4 167L129.4 167.4L129.8 168.4L146.2 163.6L144.9 158.6L140.8 153.1L135.6 148.8L129.4 145.1L122.4 141.6L114.7 138.4L106.6 135.3L98.6 132.3L90.8 129.5L83.9 126.8L78 124.3L73.6 122.2L71.2 120.7L70.6 120.8L70.4 120.1ZM129.4 120.1L130 121L129.9 121.7L127.6 124L123.3 126.9L117.5 129.9L110.5 133L102.8 136L94.8 139L86.7 141.9L79 144.8L71.9 147.8L65.7 150.8L60.3 154.3L55.8 159L53.8 163.6L70.2 168.4L69.9 167L70.5 165.7L73.4 163.3L78.1 160.3L84.3 157.3L91.5 154.2L99.3 151.2L107.4 148.2L115.4 145.3L123 142.4L129.9 139.4L135.9 136.3L141 132.6L145.1 127.4L146.5 122.3ZM53.5 34A8.5 8.5 0 1 0 70.5 34A8.5 8.5 0 1 0 53.5 34ZM129.5 166A8.5 8.5 0 1 0 146.5 166A8.5 8.5 0 1 0 129.5 166ZM129.5 34A8.5 8.5 0 1 0 146.5 34A8.5 8.5 0 1 0 129.5 34ZM53.5 166A8.5 8.5 0 1 0 70.5 166A8.5 8.5 0 1 0 53.5 166Z\"/>\n<clipPath id=\"xs0\"><use href=\"#xp\" /></clipPath>\n<clipPath id=\"xL\"><rect x=\"-20\" y=\"-20\" width=\"120\" height=\"240\"/></clipPath><clipPath id=\"xR\"><rect x=\"100\" y=\"-20\" width=\"120\" height=\"240\"/></clipPath>\n\n\n\n\n\n\n<filter id=\"xsoft\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feGaussianBlur stdDeviation=\"3.2\"/></filter>\n\n\n\n\n\n\n\n\n<linearGradient id=\"xms\" gradientUnits=\"userSpaceOnUse\" x1=\"38\" y1=\"26\" x2=\"162\" y2=\"174\"><stop offset=\"0\" stop-color=\"#FFCC8E\"/><stop offset=\".25\" stop-color=\"#FF9E3D\"/><stop offset=\".45\" stop-color=\"#D94826\"/><stop offset=\".58\" stop-color=\"#FF9E3D\"/><stop offset=\".8\" stop-color=\"#D94826\"/><stop offset=\"1\" stop-color=\"#942D1E\"/></linearGradient><linearGradient id=\"xgf\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\".08\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"xgb\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-opacity=\"0\"/><stop offset=\".5\" stop-opacity=\".5\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><path id=\"xhp00\" d=\"M53.8 36.4L55.1 41.4L59.2 46.9L64.4 51.2L70.6 54.9L77.6 58.4L85.3 61.6L93.4 64.7L101.4 67.7L109.2 70.5L116.1 73.2L122 75.7L126.4 77.8L128.8 79.3L129.4 79.2L129.6 79.9L146.3 77.7L145.7 72.4L142.1 66.4L137.1 61.9L131.2 58L124.3 54.5L116.8 51.2L108.8 48.1L100.7 45.1L92.9 42.2L85.6 39.5L79.4 37L74.6 34.7L71.6 33L70.6 32.6L70.2 31.6Z\"/><path id=\"xhp00m\" d=\"M62 34L62.9 37L65.4 40L69.5 43L75 45.9L81.6 48.9L89.1 51.9L97 54.9L105.1 57.9L113 60.9L120.2 63.9L126.6 66.9L131.7 69.8L135.4 72.8L137.5 75.8L137.9 78.8\"/><path id=\"xhp00e\" d=\"M53.8 36.4L55.1 41.4L59.2 46.9L64.4 51.2L70.6 54.9L77.6 58.4L85.3 61.6L93.4 64.7L101.4 67.7L109.2 70.5L116.1 73.2L122 75.7L126.4 77.8L128.8 79.3L129.4 79.2L129.6 79.9M70.2 31.6L70.6 32.6L71.6 33L74.6 34.7L79.4 37L85.6 39.5L92.9 42.2L100.7 45.1L108.8 48.1L116.8 51.2L124.3 54.5L131.2 58L137.1 61.9L142.1 66.4L145.7 72.4L146.3 77.7\"/><clipPath id=\"xhp00c\"><use href=\"#xhp00\"/></clipPath><path id=\"xhp01\" d=\"M129.8 31.6L130.1 33L129.5 34.3L126.6 36.7L121.9 39.7L115.7 42.7L108.5 45.8L100.7 48.8L92.6 51.8L84.6 54.7L77 57.6L70.1 60.6L64.1 63.7L59 67.4L54.9 72.6L53.5 77.7L70.6 79.9L70 79L70.1 78.3L72.4 76L76.7 73.1L82.5 70.1L89.5 67L97.2 64L105.2 61L113.3 58.1L121 55.2L128.1 52.2L134.3 49.2L139.7 45.7L144.2 41L146.2 36.4Z\"/><path id=\"xhp01m\" d=\"M138 34L137.1 37L134.6 40L130.5 43L125 45.9L118.4 48.9L110.9 51.9L103 54.9L94.9 57.9L87 60.9L79.8 63.9L73.4 66.9L68.3 69.8L64.6 72.8L62.5 75.8L62.1 78.8\"/><path id=\"xhp01e\" d=\"M129.8 31.6L130.1 33L129.5 34.3L126.6 36.7L121.9 39.7L115.7 42.7L108.5 45.8L100.7 48.8L92.6 51.8L84.6 54.7L77 57.6L70.1 60.6L64.1 63.7L59 67.4L54.9 72.6L53.5 77.7M146.2 36.4L144.2 41L139.7 45.7L134.3 49.2L128.1 52.2L121 55.2L113.3 58.1L105.2 61L97.2 64L89.5 67L82.5 70.1L76.7 73.1L72.4 76L70.1 78.3L70 79L70.6 79.9\"/><clipPath id=\"xhp01c\"><use href=\"#xhp01\"/></clipPath><path id=\"xhp10\" d=\"M129.4 76.2L129.9 77L130 77.6L128 79.7L124.2 82.3L118.9 85.2L112.5 88.1L105.4 91L97.7 93.9L90 96.7L82.5 99.5L75.4 102.3L69 105.1L63.4 108.2L58.6 111.8L54.8 116.9L53.5 121.8L70.6 123.8L70.1 123L70 122.4L72 120.3L75.8 117.7L81.1 114.8L87.5 111.9L94.6 109L102.3 106.1L110 103.3L117.5 100.5L124.6 97.7L131 94.9L136.6 91.8L141.4 88.2L145.2 83.1L146.5 78.2Z\"/><path id=\"xhp10m\" d=\"M137.9 77.2L137.6 80L135.7 82.9L132.3 85.8L127.6 88.6L121.8 91.5L115 94.3L107.7 97.2L100 100L92.3 102.8L85 105.7L78.2 108.5L72.4 111.4L67.7 114.3L64.3 117.1L62.4 119.9L62.1 122.8\"/><path id=\"xhp10e\" d=\"M129.4 76.2L129.9 77L130 77.6L128 79.7L124.2 82.3L118.9 85.2L112.5 88.1L105.4 91L97.7 93.9L90 96.7L82.5 99.5L75.4 102.3L69 105.1L63.4 108.2L58.6 111.8L54.8 116.9L53.5 121.8M146.5 78.2L145.2 83.1L141.4 88.2L136.6 91.8L131 94.9L124.6 97.7L117.5 100.5L110 103.3L102.3 106.1L94.6 109L87.5 111.9L81.1 114.8L75.8 117.7L72 120.3L70 122.4L70.1 123L70.6 123.8\"/><clipPath id=\"xhp10c\"><use href=\"#xhp10\"/></clipPath><path id=\"xhp11\" d=\"M53.7 78.2L54.2 83.3L57.6 89.1L62.2 93.6L67.7 97.3L74 100.7L81.1 103.9L88.6 106.9L96.3 109.8L104 112.6L111.2 115.3L117.6 117.8L122.9 120.1L126.8 122.1L128.9 123.3L129.4 123.2L129.6 123.8L146.3 121.8L145.8 116.7L142.4 110.9L137.8 106.4L132.3 102.7L126 99.3L118.9 96.1L111.4 93.1L103.7 90.2L96 87.4L88.8 84.7L82.4 82.2L77.1 79.9L73.2 77.9L71.1 76.7L70.6 76.8L70.4 76.2Z\"/><path id=\"xhp11m\" d=\"M62.1 77.2L62.4 80L64.3 82.9L67.7 85.8L72.4 88.6L78.2 91.5L85 94.3L92.3 97.2L100 100L107.7 102.8L115 105.7L121.8 108.5L127.6 111.4L132.3 114.3L135.7 117.1L137.6 119.9L137.9 122.8\"/><path id=\"xhp11e\" d=\"M53.7 78.2L54.2 83.3L57.6 89.1L62.2 93.6L67.7 97.3L74 100.7L81.1 103.9L88.6 106.9L96.3 109.8L104 112.6L111.2 115.3L117.6 117.8L122.9 120.1L126.8 122.1L128.9 123.3L129.4 123.2L129.6 123.8M70.4 76.2L70.6 76.8L71.1 76.7L73.2 77.9L77.1 79.9L82.4 82.2L88.8 84.7L96 87.4L103.7 90.2L111.4 93.1L118.9 96.1L126 99.3L132.3 102.7L137.8 106.4L142.4 110.9L145.8 116.7L146.3 121.8\"/><clipPath id=\"xhp11c\"><use href=\"#xhp11\"/></clipPath><path id=\"xhp20\" d=\"M53.7 122.3L54.3 127.6L57.9 133.6L62.9 138.1L68.8 142L75.7 145.5L83.2 148.8L91.2 151.9L99.3 154.9L107.1 157.8L114.4 160.5L120.6 163L125.4 165.3L128.4 167L129.4 167.4L129.8 168.4L146.2 163.6L144.9 158.6L140.8 153.1L135.6 148.8L129.4 145.1L122.4 141.6L114.7 138.4L106.6 135.3L98.6 132.3L90.8 129.5L83.9 126.8L78 124.3L73.6 122.2L71.2 120.7L70.6 120.8L70.4 120.1Z\"/><path id=\"xhp20m\" d=\"M62.1 121.2L62.5 124.2L64.6 127.2L68.3 130.2L73.4 133.1L79.8 136.1L87 139.1L94.9 142.1L103 145.1L110.9 148.1L118.4 151.1L125 154.1L130.5 157L134.6 160L137.1 163L138 166\"/><path id=\"xhp20e\" d=\"M53.7 122.3L54.3 127.6L57.9 133.6L62.9 138.1L68.8 142L75.7 145.5L83.2 148.8L91.2 151.9L99.3 154.9L107.1 157.8L114.4 160.5L120.6 163L125.4 165.3L128.4 167L129.4 167.4L129.8 168.4M70.4 120.1L70.6 120.8L71.2 120.7L73.6 122.2L78 124.3L83.9 126.8L90.8 129.5L98.6 132.3L106.6 135.3L114.7 138.4L122.4 141.6L129.4 145.1L135.6 148.8L140.8 153.1L144.9 158.6L146.2 163.6\"/><clipPath id=\"xhp20c\"><use href=\"#xhp20\"/></clipPath><path id=\"xhp21\" d=\"M129.4 120.1L130 121L129.9 121.7L127.6 124L123.3 126.9L117.5 129.9L110.5 133L102.8 136L94.8 139L86.7 141.9L79 144.8L71.9 147.8L65.7 150.8L60.3 154.3L55.8 159L53.8 163.6L70.2 168.4L69.9 167L70.5 165.7L73.4 163.3L78.1 160.3L84.3 157.3L91.5 154.2L99.3 151.2L107.4 148.2L115.4 145.3L123 142.4L129.9 139.4L135.9 136.3L141 132.6L145.1 127.4L146.5 122.3Z\"/><path id=\"xhp21m\" d=\"M137.9 121.2L137.5 124.2L135.4 127.2L131.7 130.2L126.6 133.1L120.2 136.1L113 139.1L105.1 142.1L97 145.1L89.1 148.1L81.6 151.1L75 154.1L69.5 157L65.4 160L62.9 163L62 166\"/><path id=\"xhp21e\" d=\"M129.4 120.1L130 121L129.9 121.7L127.6 124L123.3 126.9L117.5 129.9L110.5 133L102.8 136L94.8 139L86.7 141.9L79 144.8L71.9 147.8L65.7 150.8L60.3 154.3L55.8 159L53.8 163.6M146.5 122.3L145.1 127.4L141 132.6L135.9 136.3L129.9 139.4L123 142.4L115.4 145.3L107.4 148.2L99.3 151.2L91.5 154.2L84.3 157.3L78.1 160.3L73.4 163.3L70.5 165.7L69.9 167L70.2 168.4\"/><clipPath id=\"xhp21c\"><use href=\"#xhp21\"/></clipPath>\n<g id=\"xbody\">\n<path d=\"M53.5 34A8.5 8.5 0 1 0 70.5 34A8.5 8.5 0 1 0 53.5 34Z\" fill=\"url(#xms)\"/><path d=\"M53.5 34A8.5 8.5 0 0 1 70.5 34\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><path d=\"M129.5 166A8.5 8.5 0 1 0 146.5 166A8.5 8.5 0 1 0 129.5 166Z\" fill=\"url(#xms)\"/><path d=\"M146.5 166A8.5 8.5 0 0 1 129.5 166\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><path d=\"M129.5 34A8.5 8.5 0 1 0 146.5 34A8.5 8.5 0 1 0 129.5 34Z\" fill=\"url(#xms)\"/><path d=\"M129.5 34A8.5 8.5 0 0 1 146.5 34\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><path d=\"M53.5 166A8.5 8.5 0 1 0 70.5 166A8.5 8.5 0 1 0 53.5 166Z\" fill=\"url(#xms)\"/><path d=\"M70.5 166A8.5 8.5 0 0 1 53.5 166\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><use href=\"#xhp01\" fill=\"url(#xms)\"/><use href=\"#xhp01\" fill=\"url(#xgb)\"/>\n<g clip-path=\"url(#xhp01c)\"><use href=\"#xhp01m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp01m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp01m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp01m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp01e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><use href=\"#xhp10\" fill=\"url(#xms)\"/><use href=\"#xhp10\" fill=\"url(#xgb)\"/>\n<g clip-path=\"url(#xhp10c)\"><use href=\"#xhp10m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp10m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp10m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp10m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp10e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><use href=\"#xhp21\" fill=\"url(#xms)\"/><use href=\"#xhp21\" fill=\"url(#xgb)\"/>\n<g clip-path=\"url(#xhp21c)\"><use href=\"#xhp21m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp21m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp21m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp21m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp21e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><path d=\"M80.1 45H121.9M119.9 67H78.1M132 78H68M121.9 89H80.1M78.1 111H119.9M68 122H132M80.1 133H121.9M119.9 155H78.1\" stroke=\"#FF9E3D\" stroke-width=\"10\" stroke-linecap=\"round\" opacity=\".9\" filter=\"url(#xsoft)\"/><path d=\"M80.1 45H121.9M119.9 67H78.1M132 78H68M121.9 89H80.1M78.1 111H119.9M68 122H132M80.1 133H121.9M119.9 155H78.1\" stroke=\"#FF9E3D\" stroke-width=\"5\" stroke-linecap=\"round\" opacity=\".85\"/><path d=\"M80.1 45H121.9M119.9 67H78.1M132 78H68M121.9 89H80.1M78.1 111H119.9M68 122H132M80.1 133H121.9M119.9 155H78.1\" stroke=\"#FFCC8E\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M80.1 45H121.9M119.9 67H78.1M132 78H68M121.9 89H80.1M78.1 111H119.9M68 122H132M80.1 133H121.9M119.9 155H78.1\" stroke=\"#fff\" stroke-width=\"1.3\" stroke-linecap=\"round\" opacity=\".9\"/><g transform=\"translate(2.5 3.5)\" opacity=\".5\" filter=\"url(#xsoft)\" fill=\"#000\"><use href=\"#xhp00\"/><use href=\"#xhp11\"/><use href=\"#xhp20\"/></g><use href=\"#xhp00\" fill=\"url(#xms)\"/><use href=\"#xhp00\" fill=\"url(#xgf)\"/>\n<g clip-path=\"url(#xhp00c)\"><use href=\"#xhp00m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp00m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp00m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp00m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp00e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><use href=\"#xhp11\" fill=\"url(#xms)\"/><use href=\"#xhp11\" fill=\"url(#xgf)\"/>\n<g clip-path=\"url(#xhp11c)\"><use href=\"#xhp11m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp11m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp11m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp11m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp11e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/><use href=\"#xhp20\" fill=\"url(#xms)\"/><use href=\"#xhp20\" fill=\"url(#xgf)\"/>\n<g clip-path=\"url(#xhp20c)\"><use href=\"#xhp20m\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.6\" stroke-width=\"5.3\" stroke-linecap=\"round\" transform=\"translate(-4 -3)\" filter=\"url(#xsoft)\"/><use href=\"#xhp20m\" fill=\"none\" stroke=\"#000\" stroke-opacity=\"0.38\" stroke-width=\"7.3\" stroke-linecap=\"round\" transform=\"translate(5.5 4)\" filter=\"url(#xsoft)\"/><g class=\"fine\"><use href=\"#xhp20m\" fill=\"none\" stroke=\"#5C1618\" stroke-opacity=\"0.55\" stroke-width=\"1.1\" stroke-linecap=\"round\" /><use href=\"#xhp20m\" fill=\"none\" stroke=\"#FFF1D0\" stroke-opacity=\"0.45\" stroke-width=\"0.8\" stroke-linecap=\"round\" transform=\"translate(-1 -.6)\"/></g></g>\n<use href=\"#xhp20e\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".45\" stroke-width=\"1.3\"/>\n\n<g clip-path=\"url(#xs0)\"><rect x=\"0\" y=\"0\" width=\"100\" height=\"200\" fill=\"#fff\" opacity=\".1\"/><rect x=\"100\" y=\"0\" width=\"100\" height=\"200\" fill=\"#000\" opacity=\".12\"/></g>\n\n</g>\n</defs>\n\n\n<use class=\"halfL\" href=\"#xbody\" clip-path=\"url(#xL)\"/>\n<use class=\"halfR\" href=\"#xbody\" clip-path=\"url(#xR)\"/>\n<g class=\"seam\" clip-path=\"url(#xs0)\"><path class=\"fine\" d=\"M99.4 0V200\" stroke=\"#000\" stroke-opacity=\".5\" stroke-width=\"1.2\"/><path class=\"fine\" d=\"M100.8 0V200\" stroke=\"#fff\" stroke-opacity=\".28\" stroke-width=\".8\"/></g>\n</g><g class=\"sm\" transform=\"matrix(0.781 0 0 0.781 -14.1354 -14.1354)\"><path d=\"M51.1 34A10.9 10.9 0 1 0 72.9 34A10.9 10.9 0 1 0 51.1 34Z\" fill=\"#EC7332\"/><path d=\"M51.1 34A10.9 10.9 0 0 1 72.9 34\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M127.1 166A10.9 10.9 0 1 0 148.9 166A10.9 10.9 0 1 0 127.1 166Z\" fill=\"#EC7332\"/><path d=\"M148.9 166A10.9 10.9 0 0 1 127.1 166\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M127.1 34A10.9 10.9 0 1 0 148.9 34A10.9 10.9 0 1 0 127.1 34Z\" fill=\"#EC7332\"/><path d=\"M127.1 34A10.9 10.9 0 0 1 148.9 34\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M51.1 166A10.9 10.9 0 1 0 72.9 166A10.9 10.9 0 1 0 51.1 166Z\" fill=\"#EC7332\"/><path d=\"M72.9 166A10.9 10.9 0 0 1 51.1 166\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M127.7 30.3L128.3 31.8L127 33.7L122.3 37.1L115 40.9L105.9 44.8L96 48.6L85.9 52.2L76.2 55.8L67.6 59.5L60.1 63.8L53.7 70L51.2 76.6L72.9 81L71.9 80.1L72.4 78.9L76.4 75.7L83.3 71.9L92 68L101.8 64.2L112 60.5L121.8 56.9L130.7 53.3L138.4 49.2L145 43.7L148.3 37.7Z\" fill=\"#C44024\"/><path d=\"M127.7 30.3L128.3 31.8L127 33.7L122.3 37.1L115 40.9L105.9 44.8L96 48.6L85.9 52.2L76.2 55.8L67.6 59.5L60.1 63.8L53.7 70L51.2 76.6M148.3 37.7L145 43.7L138.4 49.2L130.7 53.3L121.8 56.9L112 60.5L101.8 64.2L92 68L83.3 71.9L76.4 75.7L72.4 78.9L71.9 80.1L72.9 81\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M127.1 74.9L128.1 75.9L127.5 77.2L123.2 80.5L116.1 84.4L107.1 88.3L97.1 92.2L86.8 95.9L76.9 99.6L68 103.3L60.3 107.6L53.8 113.9L51.2 120.5L72.9 125.1L71.9 124.1L72.5 122.8L76.8 119.5L83.9 115.6L92.9 111.7L102.9 107.8L113.2 104.1L123.1 100.4L132 96.7L139.7 92.4L146.2 86.1L148.8 79.5Z\" fill=\"#C44024\"/><path d=\"M127.1 74.9L128.1 75.9L127.5 77.2L123.2 80.5L116.1 84.4L107.1 88.3L97.1 92.2L86.8 95.9L76.9 99.6L68 103.3L60.3 107.6L53.8 113.9L51.2 120.5M148.8 79.5L146.2 86.1L139.7 92.4L132 96.7L123.1 100.4L113.2 104.1L102.9 107.8L92.9 111.7L83.9 115.6L76.8 119.5L72.5 122.8L71.9 124.1L72.9 125.1\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M127.1 119L128.1 119.9L127.6 121.1L123.6 124.3L116.7 128.1L108 132L98.2 135.8L88 139.5L78.2 143.1L69.3 146.7L61.6 150.8L55 156.3L51.7 162.3L72.3 169.7L71.7 168.2L73 166.3L77.7 162.9L85 159.1L94.1 155.2L104 151.4L114.1 147.8L123.8 144.2L132.4 140.5L139.9 136.2L146.3 130L148.8 123.4Z\" fill=\"#C44024\"/><path d=\"M127.1 119L128.1 119.9L127.6 121.1L123.6 124.3L116.7 128.1L108 132L98.2 135.8L88 139.5L78.2 143.1L69.3 146.7L61.6 150.8L55 156.3L51.7 162.3M148.8 123.4L146.3 130L139.9 136.2L132.4 140.5L123.8 144.2L114.1 147.8L104 151.4L94.1 155.2L85 159.1L77.7 162.9L73 166.3L71.7 168.2L72.3 169.7\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M131.4 78H68.6\" stroke=\"#FFF1D0\" stroke-width=\"7.5\" stroke-linecap=\"round\"/><path d=\"M68.6 122H131.4\" stroke=\"#FFF1D0\" stroke-width=\"7.5\" stroke-linecap=\"round\"/><path d=\"M51.7 37.7L53.9 44.4L60 51.3L67.6 56.5L76.5 61.1L86.2 65.2L96.4 69L106.2 72.6L115 75.9L121.9 78.7L126.1 80.7L127.2 80.7L127.4 81L148.5 76.6L147.2 69.5L141.4 61.9L134.1 56.5L125.5 51.9L115.9 47.7L105.8 43.8L95.9 40.1L86.8 36.8L79.4 33.9L74.5 31.6L72.8 31L72.3 30.3Z\" fill=\"#FF9E3D\"/><path d=\"M51.7 37.7L53.9 44.4L60 51.3L67.6 56.5L76.5 61.1L86.2 65.2L96.4 69L106.2 72.6L115 75.9L121.9 78.7L126.1 80.7L127.2 80.7L127.4 81M72.3 30.3L72.8 31L74.5 31.6L79.4 33.9L86.8 36.8L95.9 40.1L105.8 43.8L115.9 47.7L125.5 51.9L134.1 56.5L141.4 61.9L147.2 69.5L148.5 76.6\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M51.5 79.4L52.9 86.7L58.8 94.3L66.3 99.8L75.1 104.4L85 108.7L95.3 112.6L105.3 116.3L114.4 119.6L121.6 122.6L126 124.7L127.2 124.7L127.4 125L148.5 120.6L147.1 113.3L141.2 105.7L133.7 100.2L124.9 95.6L115 91.3L104.7 87.4L94.7 83.7L85.6 80.4L78.4 77.4L74 75.3L72.8 75.3L72.6 75Z\" fill=\"#FF9E3D\"/><path d=\"M51.5 79.4L52.9 86.7L58.8 94.3L66.3 99.8L75.1 104.4L85 108.7L95.3 112.6L105.3 116.3L114.4 119.6L121.6 122.6L126 124.7L127.2 124.7L127.4 125M72.6 75L72.8 75.3L74 75.3L78.4 77.4L85.6 80.4L94.7 83.7L104.7 87.4L115 91.3L124.9 95.6L133.7 100.2L141.2 105.7L147.1 113.3L148.5 120.6\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/><path d=\"M51.5 123.4L52.8 130.5L58.6 138.1L65.9 143.5L74.5 148.1L84.1 152.3L94.2 156.2L104.1 159.9L113.2 163.2L120.6 166.1L125.5 168.4L127.2 169L127.7 169.7L148.3 162.3L146.1 155.6L140 148.7L132.4 143.5L123.5 138.9L113.8 134.8L103.6 131L93.8 127.4L85 124.1L78.1 121.3L73.9 119.3L72.8 119.3L72.6 119Z\" fill=\"#FF9E3D\"/><path d=\"M51.5 123.4L52.8 130.5L58.6 138.1L65.9 143.5L74.5 148.1L84.1 152.3L94.2 156.2L104.1 159.9L113.2 163.2L120.6 166.1L125.5 168.4L127.2 169L127.7 169.7M72.6 119L72.8 119.3L73.9 119.3L78.1 121.3L85 124.1L93.8 127.4L103.6 131L113.8 134.8L123.5 138.9L132.4 143.5L140 148.7L146.1 155.6L148.3 162.3\" fill=\"none\" stroke=\"#5C1618\" stroke-width=\"3.4\"/></g></svg>","CSS":"/* All page rules are companion-owned or opt-in attributes on exact native nodes. */\n[data-rc-owned]{--rc-bg:var(--color-neutral-background,#fff);--rc-surface:var(--color-neutral-background-weak,#f4f6f7);--rc-text:var(--color-neutral-content-strong,#182126);--rc-muted:var(--color-neutral-content,#4e606a);--rc-line:#71828c;--rc-blue:#174c99;color:var(--rc-text);background:var(--rc-bg);font:400 var(--rc-ui-font,12px)/1.5 \"Segoe UI\",system-ui,sans-serif;box-sizing:border-box;letter-spacing:normal;overflow-wrap:anywhere;color-scheme:light dark}\n@media(prefers-color-scheme:dark){[data-rc-owned]{--rc-bg:var(--color-neutral-background,#0e1113);--rc-surface:var(--color-neutral-background-weak,#181c1f);--rc-text:var(--color-neutral-content-strong,#edf1f3);--rc-muted:var(--color-neutral-content,#b4c1c8);--rc-blue:#90baff}}\n[data-rc-owned] *{box-sizing:border-box}\n[data-rc-owned] :is(button,input,select,textarea){font:inherit;max-width:100%;min-width:0;margin:0;color:inherit;background:var(--rc-surface);border:1px solid var(--rc-line);border-radius:6px;padding:5px 8px;min-height:32px;letter-spacing:normal}\n[data-rc-owned] button{cursor:pointer}\n[data-rc-owned] button:disabled{opacity:.6;cursor:default}\n[data-rc-owned] :is(button,a,input,select,textarea,summary):focus-visible,[data-rc-selected]{outline:2px solid var(--rc-blue,#1768b5)!important;outline-offset:2px}\n[data-rc-owned] ::selection{background:#203c61;color:#edf1f3}\n[data-rc-owned] a{color:var(--rc-blue);text-decoration:underline;text-underline-offset:2px}\n.rc-tools{position:relative;z-index:1;display:flex;gap:4px;flex-wrap:wrap;align-items:center;padding:5px 0;border-block:1px solid var(--rc-line);margin:5px 0}\n.rc-tools small{color:var(--rc-muted)}\n[data-rc-treatment=\"dim\"]>:not([data-rc-owned]){opacity:.45}\n[data-rc-treatment=\"blur\"]>:not([data-rc-owned]){filter:blur(6px);pointer-events:none;user-select:none}\n[data-rc-treatment=\"hide\"]>:not([data-rc-owned]){display:none!important}\n[data-rc-collapsed]>:not([data-rc-owned]){display:none!important}\n[data-rc-read] [slot=\"comment\"]{opacity:.78}\n[data-rc-post-read-hidden]{display:none!important}\n[data-rc-post-read]:not([data-rc-post-read-hidden])>[slot=\"title\"]{opacity:.75}\n[data-rc-reading-font] :is([slot=\"title\"],[slot=\"comment\"],[slot=\"text-body\"]){font-family:var(--rc-reading-font)!important}\n[data-rc-reading-line] :is([slot=\"comment\"],[slot=\"text-body\"]){line-height:var(--rc-line-height)!important}\n[data-rc-reading-gap] :is([slot=\"comment\"],[slot=\"text-body\"]) p{margin-block:var(--rc-paragraph-gap)!important}\n[data-rc-search-match] [slot=\"comment\"]{outline:2px solid var(--rc-blue,#174c99);outline-offset:2px}\n.rc-reading-controls{display:grid;gap:8px;margin-block:8px}\n.rc-library-entry{border-bottom:1px solid var(--rc-line);padding-block:12px}\n.rc-library-entry button{margin:4px 4px 0 0}\n.rc-popover :is(input,textarea,select){width:100%}\n.rc-popover[data-rc-owned] :is(input,select,button){min-height:44px}\n.rc-popover.rc-reading-panel{left:50%;translate:-50% 0;z-index:2147483647}\n.rc-reading-panel :is(input,textarea)::placeholder{color:var(--rc-muted);opacity:1}\n[data-rc-density=\"compact\"]{padding-block:8px!important}\n[data-rc-density=\"mini\"]{padding-block:5px!important}\n[data-rc-font]{font-size:var(--rc-content-font,14px)!important}\n[data-rc-font] :is([slot=\"comment\"],[slot=\"text-body\"]){font-size:var(--rc-content-font,14px)!important}\n[data-rc-negative] [slot=\"comment\"]{opacity:.55}\n/* At most four columns, each at least 300px: four on a wide desktop, two on a laptop or tablet, one on a phone. */\n[data-rc-view-container=\"grid\"]{position:relative;display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(280px,calc((100% - 36px) / 4))),1fr));grid-auto-rows:4px;gap:0 12px;align-items:start}\n[data-rc-view-container=\"grid\"]>[data-rc-view-wrapper]{grid-row-end:span var(--rc-grid-span,60)}\n[data-rc-view-container=\"grid\"]>[data-rc-view-aux]{position:absolute!important;inset:auto 0 0}\n[data-rc-view-container=\"grid\"] [data-rc-view=\"grid\"]{margin-block:0!important}\n[data-rc-view-container=\"grid\"]>hr{display:none!important}\n[data-rc-view-wrapper]{min-width:0;max-width:100%}\n[data-rc-view=\"cards\"],[data-rc-view=\"grid\"]{display:block!important;border:1px solid var(--color-neutral-border,#71828c)!important;border-radius:8px!important;padding:14px!important;margin-block:10px!important;min-width:0;max-width:100%;overflow-wrap:anywhere}\n[data-rc-view=\"compact\"]{display:block!important;padding:4px 6px!important;margin-block:0!important;border-bottom:1px solid var(--color-neutral-border,#71828c)!important}\n/* Native compact ads keep their own inner column; the frame adds no second inset. */\nshreddit-ad-post[data-rc-view=\"compact\"]{padding-inline:0!important}\n[data-rc-view=\"compact\"] [slot=\"title\"]{font-size:16px;line-height:1.25;margin-block:2px}\n[data-rc-view=\"compact\"] [slot=\"text-body\"]{line-height:1.4;margin-block:3px;max-height:2.8em;overflow:hidden}[data-rc-view=\"compact\"] [slot=\"text-body\"] .feed-card-text-preview{line-height:inherit!important;-webkit-line-clamp:2!important;line-clamp:2}\n[data-rc-view=\"compact\"] .rc-tools{padding:0;border:0;margin:3px 0}\n[data-rc-compact-flat]{display:flow-root!important}\n.rc-compact-actions{min-width:0;max-width:100%}\n.rc-compact-actions summary{font:inherit;color:inherit;background:var(--rc-surface);border:1px solid var(--rc-line);border-radius:6px;padding:5px 8px;min-height:32px;max-width:100%;letter-spacing:normal;cursor:pointer;width:fit-content}\n.rc-action-items{display:flex;flex-wrap:wrap;gap:4px;padding-block:4px}\n.rc-tools[data-rc-feed-actions]{display:inline-flex;order:-1!important;flex:0 1 auto;align-self:flex-start;vertical-align:middle;max-width:100%;padding:0;border:0;margin:0 4px 0 0}\n[data-rc-header-row]{position:relative;z-index:1}\n[data-rc-header-row]>.rc-tools[data-rc-header-actions]{position:absolute!important;top:0;inset-inline-end:0}\n/* Moderators: Reddit right-aligns approve, remove and its menu in the comment row; keep them left of the Thread icon. */\n[data-rc-header-row] mod-content-actions{margin-inline-end:36px}\n.rc-tools[data-rc-header-actions],[data-rc-compact-flat]>.rc-tools[data-rc-header-actions]{display:flex;flex:0 0 auto;width:fit-content;order:initial!important;align-self:center;margin:0 0 0 auto!important;padding:0!important;border:0!important;pointer-events:auto}\n.rc-tools[data-rc-header-actions],.rc-tools[data-rc-header-actions]>details{background:transparent!important}\n.rc-tools[data-rc-header-actions]>details{display:block;padding:0!important;margin:0!important;border:0!important;border-radius:0}\n.rc-tools[data-rc-header-actions] summary{display:flex;align-items:center;justify-content:center;list-style:none;width:var(--rc-native-action-size,32px);min-width:var(--rc-native-action-size,32px);height:var(--rc-native-action-size,32px);min-height:0!important;margin:0!important;padding:0;border:0;background:var(--rc-native-action-bg,transparent);color:inherit;border-radius:8px;cursor:pointer}\n.rc-tools[data-rc-header-actions] summary svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}\n.rc-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}\n.rc-tools[data-rc-header-actions] summary::-webkit-details-marker{display:none}\n.rc-tools[data-rc-header-actions] summary:focus-visible{outline-offset:-2px}\n.rc-tools[data-rc-header-actions] .rc-action-items{position:fixed;inset:auto;margin:0;padding:4px;z-index:2147483645;max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;background:var(--rc-bg);color:var(--rc-text);border:1px solid var(--color-neutral-border-weak,var(--rc-line));border-radius:8px;box-shadow:0 4px 8px #0000001a,0 6px 12px #00000040;font:400 var(--rc-ui-font,12px)/1.5 \"Segoe UI\",system-ui,sans-serif}\n.rc-tools[data-rc-header-actions] .rc-action-items:popover-open{display:flex;flex-direction:column;flex-wrap:nowrap;gap:0}\n/* Native menu rows: full-width, left-aligned, tinted only on hover or press. */\n.rc-tools[data-rc-header-actions] .rc-action-items :is(button,a){display:flex;align-items:center;justify-content:flex-start;width:100%;min-height:40px;padding:8px 12px;border:0;border-radius:5px;background:transparent;color:inherit;text-align:start;text-decoration:none;font-size:14px;line-height:20px}\n.rc-tools[data-rc-header-actions] .rc-action-items :is(button,a):is(:hover,:active){background:var(--color-neutral-background-hover,var(--rc-surface))}\n.rc-tools[data-rc-header-actions] .rc-action-items small{display:block;padding:6px 12px 2px;font-size:12px}\n[data-rc-view=\"compact\"][data-rc-compact-preview]:not([data-rc-compact-media-open])>[slot=\"post-media-container\"]:not([hidden]){display:none!important}\n/* Reddit's overflow menu opens from the credit bar; keep it above the preview and footer icon, which sit above the card link. */\n[data-rc-view=\"compact\"]>[slot=\"credit-bar\"]{position:relative;z-index:2}\n.rc-compact-preview{position:relative;z-index:1;display:block;width:104px;height:78px;padding:0;overflow:hidden;cursor:pointer;border:1px solid var(--rc-line);border-radius:6px}\n.rc-compact-preview img{width:100%;height:100%;object-fit:cover}\n.rc-compact-preview>span{display:none}\n[data-rc-compact-flat]>.rc-compact-preview,[data-rc-compact-flat]>[slot=\"thumbnail\"]{float:left;margin:0 8px 4px 0}\n[data-rc-compact-flat]:where(:not([data-rc-treatment=\"hide\"]):not([data-rc-collapsed]))>[slot=\"thumbnail\"]:not([hidden]):not(.hidden){display:block!important;width:104px;max-height:78px;overflow:hidden}\n[data-rc-compact-flat][data-rc-compact-has-thumb]>:is([slot=\"credit-bar\"],[slot=\"title\"],[slot=\"text-body\"]){margin-left:112px!important}\n[data-rc-compact-flat]>[slot=\"credit-bar\"]{font-size:12px;line-height:16px;margin-block:0}\n[data-rc-compact-flat]>[slot=\"title\"]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}\n[data-rc-compact-flat]>:is([slot=\"post-flair\"],[slot=\"awards\"]){display:none}\n[data-rc-compact-flat]>.rc-tools{display:inline-flex;vertical-align:middle}\n[data-rc-compact-native-layout]>[slot=\"thumbnail\"]>:first-child,[data-rc-compact-native-layout]>[slot=\"thumbnail\"] [slot=\"thumbnail\"]{width:80px!important;max-width:80px!important;height:60px!important;max-height:60px!important;overflow:hidden}\n[data-rc-compact-native-layout]>[slot=\"thumbnail\"] :is(img,video){width:100%;height:100%;object-fit:cover}\n[data-rc-compact-flat]>[slot=\"post-media-container\"]{clear:both}\n@media(pointer:coarse){.rc-compact-actions summary,[data-rc-view=\"compact\"] .rc-tools button{min-height:44px}}\n@media(pointer:coarse){.rc-tools[data-rc-feed-actions] button{min-height:44px}}\n/* Keep native thumbnails compact; only full media owns uncapped height. Native aspect frames already letterbox the whole image. */\n[data-rc-view]:where(:not([data-rc-treatment=\"hide\"]):not([data-rc-collapsed])) [slot=\"post-media-container\"]:not([hidden]):not(.hidden):not(:has(gallery-carousel,faceplate-carousel)):where(:not(:has([data-aspect-ratio-container]))){display:block!important;width:100%!important;max-width:100%!important;height:auto!important;max-height:none!important;overflow:visible}\n[data-rc-view] [slot=\"expando-content\"]{width:100%;max-width:100%;max-height:none;overflow:visible}\n[data-rc-view] :is([slot=\"post-media-container\"],[slot=\"expando-content\"]) :is(img,video):not(:is(gallery-carousel,faceplate-carousel) *):where(:not([data-aspect-ratio-container] *)){display:block;max-width:100%!important;max-height:none!important;height:auto!important;object-fit:contain}\n[data-rc-view] :is([slot=\"post-media-container\"],[slot=\"expando-content\"]) :is(iframe,object,embed){max-width:100%!important;box-sizing:border-box}\n[data-rc-view] [data-rc-owned]{order:10}\n[data-rc-select]{user-select:text!important}\n[data-rc-expand] [slot=\"text-body\"]{max-height:none!important;-webkit-line-clamp:unset!important}\n[data-rc-hover]:hover{background:var(--color-neutral-background-hover,#e8edef)}\n[data-rc-hide-author] [slot=\"authorName\"],[data-rc-hide-flair] [slot=\"post-flair\"],[data-rc-hide-awards] [slot=\"awards\"],[data-rc-hide-save] [data-testid=\"save-button\"],[data-rc-profile-simple] :is([data-testid=\"profile-trophy-case\"],[data-testid=\"profile-achievements\"]){display:none!important}\n[data-rc-awards-collapsed] [slot=\"awards\"]{max-height:24px;overflow:auto}\n[data-rc-sidebar-hidden],[data-rc-secondary-hidden]{display:none!important}\n[data-rc-layout]{width:min(100%,var(--rc-width,800px))!important;max-width:100%!important;margin-inline:auto!important;translate:var(--rc-offset,0px) 0}\n.rc-pagebar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;padding:4px 0;margin:4px 0;position:sticky;top:var(--rc-sticky-top,0px);z-index:10;border-bottom:1px solid var(--rc-line)}\n.rc-pagebar[data-rc-page-type=\"feed\"]{position:static;z-index:auto}\n.rc-pagebar[data-rc-page-type=\"comments\"]{flex-wrap:nowrap;max-width:100%;overflow-x:auto;scrollbar-width:thin;scroll-padding-inline:4px}\n.rc-pagebar[data-rc-page-type=\"comments\"]>*{flex:0 0 auto;margin:0}\n.rc-pagebar:empty{display:none}\n.rc-pagebar [data-rc-icon]{display:inline-flex;align-items:center;justify-content:center;width:32px;padding:0!important}\n.rc-pagebar .rc-icon{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n.rc-pagebar [data-rc-icon=\"up\"] .rc-icon{rotate:180deg}\n.rc-pagebar[data-rc-inline][data-rc-page-type=\"comments\"]{flex:0 1 auto;flex-wrap:wrap;overflow:visible}\n.rc-pagebar [data-rc-bar-menu]{margin:0!important}\n.rc-pagebar [data-rc-bar-menu] summary{width:32px;min-width:32px;height:32px}\n/* Inside Reddit's sort row the controls read as native plain buttons: no strip, no box, same 32px rhythm. */\n[data-rc-sort-row]{display:flex;flex-wrap:wrap;align-items:center;column-gap:4px}\n.rc-pagebar[data-rc-inline]{flex:1 1 auto;position:static;z-index:auto;margin:0;padding:0;border:0;gap:2px;background:transparent;color:var(--color-neutral-content-weak,var(--rc-muted));font-size:12px;font-weight:600}\n.rc-pagebar[data-rc-inline] :is(button,select,a){height:32px;min-height:0;margin:0;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font-weight:inherit;line-height:32px;text-decoration:none}\n.rc-pagebar[data-rc-inline] a{display:inline-block}\n.rc-pagebar[data-rc-inline] :is(button,select,a):hover{background:var(--color-neutral-background-hover,var(--rc-surface))}\n.rc-pagebar label{display:flex;align-items:center;gap:6px}\n.rc-back-top{position:fixed;right:16px;bottom:80px;z-index:20;border:1px solid var(--rc-line);border-radius:6px;padding:7px 10px;min-height:34px;cursor:pointer}\n.rc-back-top[hidden]{display:none}\n/* Right rail handle: mirrors Reddit's left navigation collapse control; the arrow points the way the rail will move. */\n[data-rc-fill]{grid-template-columns:minmax(0,1fr)!important;box-sizing:border-box!important;padding-inline-end:40px!important}\n.rc-rail-handle{position:fixed;z-index:20;display:grid;place-items:center;width:32px;height:32px;padding:0;color:var(--rc-text);background:var(--rc-bg);border:1px solid var(--color-neutral-border-weak,var(--rc-line));border-radius:8px;overflow:visible;cursor:pointer;touch-action:manipulation}\n.rc-rail-handle::before{content:\"\";position:absolute;inset:-6px}\n/* The rail edge line, like the line under Reddit's left navigation button: from the header down, broken where the handle sits. */\n.rc-rail-handle::after{content:\"\";position:absolute;z-index:-1;top:-17px;left:calc(50% - .5px);width:1px;height:100vh;pointer-events:none;background:linear-gradient(var(--color-neutral-border,var(--rc-line)) 0 16px,transparent 16px 48px,var(--color-neutral-border,var(--rc-line)) 48px)}\n.rc-rail-handle:hover{background:var(--rc-surface)}\n.rc-rail-handle:focus-visible{outline:2px solid var(--rc-blue);outline-offset:2px}\n.rc-rail-handle .rc-icon{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;rotate:90deg}\n.rc-rail-handle[data-rc-open=\"1\"] .rc-icon{rotate:-90deg}\n.rc-popover{position:fixed;z-index:2147483646;inset:12px auto auto 12px;max-width:calc(100vw - 24px);width:350px;max-height:calc(100dvh - 24px);overflow:auto;padding:14px;border:1px solid var(--color-neutral-border-weak,var(--rc-line));border-radius:8px;box-shadow:0 4px 8px #0000001a,0 6px 12px #00000040}\n.rc-popover[data-rc-anchored]{position:absolute;inset:auto;translate:none;max-height:none}\n.rc-popover[data-rc-anchored=\"stay\"]{position:fixed}\n.rc-popover label{display:grid;gap:4px;margin-block:8px}\n.rc-popover h2{font-size:14px;font-weight:600;margin:0 0 8px;padding-inline-end:64px;min-height:24px}\n.rc-popover>h2+button{position:absolute;top:8px;right:8px;height:32px;min-height:32px!important;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font-size:12px;font-weight:600}\n.rc-popover>h2+button:hover{background:var(--color-neutral-background-hover,var(--rc-surface))}\n.rc-popover p{margin:8px 0;white-space:pre-wrap}\n.rc-media{position:fixed;inset:0;padding:12px;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#000c;color:#edf1f3}\n.rc-media-box{max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;background:#181c1f;border-radius:8px;padding:12px}\n.rc-media-stage{overflow:auto;max-height:calc(100dvh - 140px);max-width:100%}\n.rc-media[data-rc-swipe],.rc-media[data-rc-swipe] *{touch-action:pan-y pinch-zoom}\n.rc-media img{display:block;max-width:100%;max-height:calc(100dvh - 150px);object-fit:contain}\n.rc-media-toolbar{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}\n.rc-media button{background:#20272b;color:#edf1f3}\n.rc-error{color:#a51e22}\n@media(prefers-color-scheme:dark){.rc-error{color:#ffaaa6}}\n@media(max-width:600px){[data-rc-layout]{translate:0 0}.rc-pagebar{margin:4px 0}.rc-tools{gap:3px}}\n@media(pointer:coarse){[data-rc-owned] :is(button,input,select){min-height:36px}.rc-tools[data-rc-header-actions] .rc-action-items :is(button,a){min-height:44px}}\n/* Subtle motion: one short exponential ease-out per change, interruptible, and absent under reduced motion. */\n@media(prefers-reduced-motion:no-preference){\n.rc-rail-handle .rc-icon{transition:rotate .18s cubic-bezier(.16,1,.3,1)}\n.rc-tools[data-rc-header-actions] .rc-action-items{transition:opacity .14s cubic-bezier(.16,1,.3,1),translate .14s cubic-bezier(.16,1,.3,1)}\n@starting-style{.rc-tools[data-rc-header-actions] .rc-action-items:popover-open{opacity:0;translate:0 -4px}}\n[data-rc-compact-media-open]>[slot=\"post-media-container\"]{transition:opacity .18s cubic-bezier(.16,1,.3,1),translate .18s cubic-bezier(.16,1,.3,1)}\n@starting-style{[data-rc-compact-media-open]>[slot=\"post-media-container\"]{opacity:0;translate:0 -6px}}\n}\n@media(prefers-reduced-motion:reduce){[data-rc-owned],[data-rc-owned] *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}\n[data-rc-still] :is([data-rc-owned],[data-rc-owned] *,[data-rc-compact-media-open]>[slot=\"post-media-container\"]){scroll-behavior:auto!important;transition:none!important;animation:none!important}\n\n.rc-pagebar[data-rc-inline][data-rc-page-type=\"comments\"] select{field-sizing:content}\n\n[data-rc-new-body]{box-shadow:inset 2px 0 0 var(--rc-blue,#1768b5);padding-inline-start:8px}\n.rc-person{display:inline-block;flex:0 0 auto;margin-inline-start:6px;padding:0 6px;border-radius:4px;background:var(--color-neutral-background-hover,var(--rc-surface));color:var(--color-neutral-content-weak,inherit);font-size:12px;font-weight:400;line-height:18px;white-space:nowrap;max-width:24ch;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}\n.rc-float-nav{position:fixed;right:16px;bottom:122px;z-index:20;display:flex;flex-direction:column;gap:6px}\n.rc-float-nav[data-rc-lone]{bottom:80px}\n.rc-float-nav[hidden]{display:none}\n.rc-float-nav button{display:flex;align-items:center;justify-content:center;width:40px;height:34px;padding:0;border:1px solid var(--rc-line);border-radius:6px;background:var(--rc-bg);color:var(--rc-text);cursor:pointer}\n.rc-float-nav .rc-icon{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n.rc-float-nav [data-rc-icon=\"up\"] .rc-icon{rotate:180deg}\n.rc-media video{display:block;max-width:100%;max-height:calc(100dvh - 150px);background:#000}\n.rc-media iframe{display:block;border:0;width:min(960px,calc(100vw - 48px));aspect-ratio:16/9;max-height:calc(100dvh - 150px);background:#000}\n.rc-media button[hidden]{display:none}\n.rc-media button:disabled{opacity:.45}\n/* Reddit's hover cards (fixed, z-index 1) live inside the post; lift the post in use above Thread's layers in later posts (max 2) but under Reddit's fixed header (4). A hovered feed card wins over a focused one, and the post's own tools and compact preview drop under its card. */\nshreddit-post:has(faceplate-hovercard:is(:hover,:focus-within)){position:relative;z-index:3}\nhtml:has(:is(shreddit-post faceplate-hovercard,shreddit-comment [slot=\"commentMeta\"]):hover) shreddit-post:has(faceplate-hovercard:focus-within):not(:has(faceplate-hovercard:hover)){z-index:auto}\nshreddit-post:has(faceplate-hovercard:is(:hover,:focus-within)) :is(.rc-tools,.rc-compact-preview){z-index:0}\n/* A comment author's card opens from the comment's meta line and would sit under later comments' Thread tools (z-index 1, later in the page); the comment in use is lifted the same way, and its own tools drop under its card. A hovered post or comment card wins over any merely focused post or comment. */\nshreddit-comment:has([slot=\"commentMeta\"]:is(:hover,:focus-within)){position:relative;z-index:3}\nhtml:has(:is(shreddit-post faceplate-hovercard,shreddit-comment [slot=\"commentMeta\"]):hover) shreddit-comment:has([slot=\"commentMeta\"]:focus-within):not(:has([slot=\"commentMeta\"]:hover)){z-index:auto}\nshreddit-comment:has([slot=\"commentMeta\"]:is(:hover,:focus-within)) .rc-tools{z-index:0}\n/* The rail's full-height edge line sits above Reddit's sticky sidebar and would cross its hover cards; hide just the line while a card is in use. The handle and nav buttons stay usable. */\nhtml:has(faceplate-hovercard:is(:hover,:focus-within)) .rc-rail-handle::after{visibility:hidden}\n/* Reddit's chat window (fixed, z-index 1) docks 32px from the right edge, over the corner where the Top and comment arrows float and across the rail's edge line. While it is open, those controls go under it, and the corner buttons line up with its right edge so none peeks out beside it. Minimized, it is a short bar below them. */\nhtml:has(reddit-chat-host[data-chat-open]) :is(.rc-rail-handle,.rc-back-top,.rc-float-nav){z-index:0}\nhtml:has(reddit-chat-host[data-chat-open]) :is(.rc-back-top,.rc-float-nav){right:32px}"};
// Original local reading model. Copyright expDARE.
RC.Model=(()=>{
  const PREFIX='exp:v1:thread:';
  const defaults=Object.freeze({enabled:true,siteColors:'system',reduceMotion:false,hideDecorations:false,unblurSpoilers:false,unblurMature:false,updateNotifications:true,defaultView:'native',shortcuts:[],defaultSort:'native',rememberSort:false,rememberView:false,sortButtons:false,topRange:'day',autoPages:false,autoReplies:false,loadBudget:3,flair:true,awards:'show',highlights:false,recommendations:false,hover:false,author:true,selectText:false,expandText:false,saveVisibility:'native',trackRead:false,trackPosts:false,hideReadPosts:false,markScrolled:false,restoreFeed:false,readingFont:'native',lineHeight:0,paragraphGap:0,density:'compact',parentContext:true,keyboard:false,navButtons:true,scrollTop:true,inlineMedia:true,backgroundClose:true,backgroundNav:false,commentSort:'native',rememberCommentSort:false,commentSortButtons:false,related:false,stickyBar:false,shareContext:false,dimNegative:false,collapsePinned:false,collapseAutoMod:false,commentSave:true,collapseDepth:99,left:true,right:true,wide:false,feedWidth:800,commentWidth:800,offset:0,contentFont:14,uiFont:12,redirect:'off',simplifyProfile:false,historyCapacity:100,retentionDays:30,uiTheme:'system',nicknameMode:'both',nicknameMax:24,keys:{next:'j',previous:'k',open:'o',collapse:'',save:'',hide:'',upvote:'',downvote:''}});
  // Settings without a menu control keep one fixed behaviour; stored values for them are ignored.
  const fixed=Object.freeze({shortcuts:[],defaultSort:'native',sortButtons:false,topRange:'day',autoPages:false,autoReplies:false,loadBudget:3,hover:false,selectText:false,expandText:false,restoreFeed:true,density:'compact',parentContext:true,scrollTop:true,inlineMedia:true,backgroundClose:true,backgroundNav:false,commentSort:'native',commentSortButtons:false,stickyBar:false,shareContext:false,dimNegative:false,commentSave:true,left:true,wide:false,offset:0,uiFont:12,simplifyProfile:false,historyCapacity:100,retentionDays:30,nicknameMax:24});
  const enumValues={siteColors:['light','dark','system'],readingFont:['native','sans','serif'],defaultView:['native','cards','compact','grid'],defaultSort:['native','best','hot','new','top','rising'],topRange:['hour','day','week','month','year','all'],awards:['show','upvoted','collapse','off'],saveVisibility:['native','always','upvoted','off'],density:['standard','compact','mini'],commentSort:['native','confidence','top','new','controversial','old','qa'],redirect:['off','suggest','redirect'],uiTheme:['light','dark','system'],nicknameMode:['profile','nickname','both']};
  const ranges={lineHeight:[0,220],paragraphGap:[0,24],loadBudget:[1,5],collapseDepth:[0,99],feedWidth:[320,1600],commentWidth:[320,1600],offset:[-400,400],contentFont:[12,24],uiFont:[12,18],historyCapacity:[0,500],retentionDays:[1,90],nicknameMax:[4,40]};
  const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const text=(v,max=160)=>typeof v==='string'?v.slice(0,max):'';
  const validUser=v=>/^[A-Za-z0-9_-]{1,32}$/.test(v)&&!['deleted','unknown','automoderator','__proto__'].includes(v.toLowerCase());
  function settings(raw){const out=structuredClone(defaults);if(!plain(raw))return out;for(const k of Object.keys(defaults)){if(typeof defaults[k]==='boolean')out[k]=typeof raw[k]==='boolean'?raw[k]:defaults[k];else if(enumValues[k])out[k]=enumValues[k].includes(raw[k])?raw[k]:defaults[k];else if(ranges[k]){const [lo,hi]=ranges[k];out[k]=Number.isFinite(raw[k])?Math.min(hi,Math.max(lo,Math.round(raw[k]))):defaults[k];}}if(out.lineHeight>0)out.lineHeight=Math.max(100,out.lineHeight);if(raw.defaultView==='list')out.defaultView='compact';return combined(out);}
  // One menu control drives each group, so the grouped keys always agree with the first one.
  function combined(out){Object.assign(out,structuredClone(fixed));out.keys=structuredClone(defaults.keys);out.rememberCommentSort=out.rememberSort;out.keyboard=out.navButtons;out.collapsePinned=out.collapseAutoMod;out.commentWidth=out.feedWidth;out.recommendations=out.related=out.highlights;if(!out.trackPosts){out.hideReadPosts=false;out.markScrolled=false;}Object.assign(out,out.hideDecorations?{flair:false,awards:'off',author:false,saveVisibility:'off'}:{flair:true,awards:'show',author:true,saveVisibility:'native'});return out;}
  function rules(raw){if(!Array.isArray(raw))return [];return raw.slice(0,100).filter(plain).map((r,i)=>({id:String(i),field:['text','title','domain','community','author','flair'].includes(r.field)?r.field:'text',pattern:text(r.pattern,256),regex:r.regex===true,target:['post','comment','both'].includes(r.target)?r.target:'both',scope:text(r.scope,80).toLowerCase(),except:text(r.except,200).toLowerCase(),treatment:['hide','dim','blur'].includes(r.treatment)?r.treatment:'hide',...(r.exact===true?{exact:true}:{})})).filter(r=>r.pattern);}
  function person(raw){return {tag:text(raw?.tag,40),note:text(raw?.note,4000),nickname:text(raw?.nickname,40),ignore:raw?.ignore===true};}
  function prune(raw,cap,days){if(!Array.isArray(raw)||!cap)return [];const cutoff=Date.now()-days*86400000;return raw.filter(v=>plain(v)&&typeof v.id==='string'&&Number.isFinite(v.at)&&v.at>=cutoff).slice(-cap).map(v=>({id:text(v.id,120),at:v.at,reason:text(v.reason,100)}));}
  function literal(rule,item){const value=String(item[rule.field]||'').toLowerCase(),pattern=rule.pattern.toLowerCase();return rule.exact?value===pattern:value.includes(pattern);}
  function applies(rule,item){const community=String(item.community||'').toLowerCase();return (rule.target==='both'||rule.target===item.kind)&&(!rule.scope||rule.scope.split(',').map(s=>s.trim()).includes(community))&&!rule.except.split(',').map(s=>s.trim()).filter(Boolean).includes(community);}
  function validateImport(raw){if(!plain(raw)||raw.schema!==1||!plain(raw.settings)||!Array.isArray(raw.rules)||!plain(raw.people))throw Error('Expected a schema 1 companion export.');if(raw.library!==undefined&&!Array.isArray(raw.library))throw Error('Expected an array of local bookmarks.');const entries=Object.entries(raw.people);if(entries.length>10000)throw Error('Import exceeds 10,000 people.');if(entries.some(([u,p])=>!validUser(u)||!plain(p)))throw Error('Invalid people records.');if(raw.rules.length>100)throw Error('Import exceeds 100 rules.');return {...(raw.library===undefined?{}:{library:library(raw.library)}),settings:settings(raw.settings),rules:rules(raw.rules),people:Object.fromEntries(entries.map(([u,p])=>[u.toLowerCase(),person(p)]))};}
  // Nobody can add more than 500 bookmarks and 1,000 people. Several devices together may have more, and none of those is dropped.
  function library(raw){
    const entries=new Map();
    for(const item of (Array.isArray(raw)?raw:[]).slice(-5000)){
      if(!plain(item))continue;let url;
      try{url=new URL(item.url);if(url.protocol!=='https:'||url.username||url.password||url.port||!['www.reddit.com','sh.reddit.com','old.reddit.com'].includes(url.hostname)||!/^\/(?:r\/[^/]+\/|user\/[^/]+\/)?comments\/[^/]+(?:\/|$)/.test(url.pathname))continue;}catch{continue;}
      url.hostname='www.reddit.com';url.pathname=url.pathname.replace(/\/?$/,'/');url.search='';url.hash='';
      const parts=url.pathname.split('/'),index=parts.indexOf('comments'),key=(parts[index+1]+':'+(parts[index+3]||'')).toLowerCase();
      entries.set(key,{key,url:url.href,title:text(item.title,300)||'Saved discussion',collection:text(item.collection,40).trim()||'Read later',note:text(item.note,2000),at:Number.isFinite(item.at)?item.at:Date.now()});
    }
    return [...entries.values()];
  }
  function postReads(raw,days){
    const map=new Map();for(const row of prune(Array.isArray(raw)?raw.slice(-2000):[],1000,days))map.set(row.id,{id:row.id,at:row.at});return [...map.values()];
  }
  return {PREFIX,defaults,views:enumValues.defaultView,settings,rules,person,prune,literal,applies,validateImport,validUser,plain,library,postReads};
})();
RC.Store=class {
  // The count of Resets of version 0.8.3, for tabs that still run it. One thing outlives a Reset: the next feed gives Reddit
  // the layout back that a community's view had changed, and then forgets it.
  static COUNT=RC.Model.PREFIX+'resets';
  constructor(){this.keep=RC.Store.keep=ExpKeep.open('thread',{older:RC.Store.COUNT,stays:key=>key.endsWith(':redditLayout')});this.account='guest';this.error='';this.listeners=[];this.unread=new Set();}
  // After a Reset in another tab Core says why nothing is saved.
  failed(text){const reset=this.keep.outdated();this.error=reset?'Thread was reset. Reload this page to save again.':text;if(!reset)this.onError?.(text);return false;}
  key(name){return RC.Model.PREFIX+this.account+':'+name;}
  saved(name,fallback){const found=this.keep.sure(()=>[this.keep.read(this.key(name))]);if(!found)throw Error('Not read');return found[0]??fallback;}
  documentField(name){return ['settings','rules','people','library'].includes(name);}
  document(){const value=this.saved('account-data');if(value===undefined)return null;if(value?.schema!==1||!RC.Model.plain(value.data))throw Error('Invalid account data');return value;}
  // unread: what could not be read since the page last asked for everything (refreshSettings). Until it has done so again it is
  // not saved over, also when somebody else could read it meanwhile: the page's own copy was made without knowing it.
  get(name,fallback){
    try{
      const data=this.documentField(name)?this.document()?.data:null,v=data&&Object.hasOwn(data,name)?data[name]:this.saved(name,fallback);
      return v===undefined?fallback:structuredClone(v);
    }catch{this.keep.missed();this.unread.add(this.key(name));this.error='Local storage is unavailable. Changes are not saved.';return structuredClone(fallback);}
  }
  // Why it is not saved now: it could not be read, or ''.
  lost(name){return this.unread.has(this.key(name))?'Local storage is unavailable. Changes are not saved.':'';}
  set(name,value){
    const lost=this.lost(name);if(lost)return this.failed(lost);
    try{const saved=this.documentField(name)?this.document():null;if(saved?this.keep.set(this.key('account-data'),{schema:1,data:{...saved.data,[name]:value}}):this.keep.set(this.key(name),value)){this.error='';return true;}}catch{}
    return this.failed('Local storage is full or unavailable. Export or free space, then retry.');
  }
  importData(value,account){
    if(account!==this.account){this.error='Account changed. Validate the import again.';return false;}
    try{
      const saved=this.document(),data={};
      for(const name of ['settings','rules','people','library']){
        const current=saved?.data&&Object.hasOwn(saved.data,name)?saved.data[name]:this.saved(name);
        if(current!==undefined)data[name]=structuredClone(current);
      }
      // Backup failure leaves all live records intact. One verified document commits every imported field.
      if(this.keep.set(this.key('import-backup:'+Date.now()+':'+Math.random().toString(36).slice(2)),{schema:1,data})&&this.keep.set(this.key('account-data'),{schema:1,data:{...data,...value}})){this.pruneBackups(5);this.error='';return true;}
    }catch{}
    return this.failed('Import not confirmed. Saved records remain together; retry or export.');
  }
  pruneBackups(keep=5){
    const prefix=this.key('import-backup:');
    const keys=this.keep.names(prefix).sort((a,b)=>(Number(a.slice(prefix.length).split(':')[0])||0)-(Number(b.slice(prefix.length).split(':')[0])||0));
    for(const key of keys.slice(0,-keep))this.keep.remove(key);
  }
  remove(name){if(!this.keep.remove(this.key(name)))this.error='Could not delete local data.';}
  people(){const raw=this.get('people',{});return RC.Model.plain(raw)?Object.fromEntries(Object.entries(raw).filter(([user,value])=>RC.Model.validUser(user)&&RC.Model.plain(value)).slice(0,10000).map(([user,value])=>[user.toLowerCase(),RC.Model.person(value)])):{};}
  person(user){return RC.Model.person(this.people()[user.toLowerCase()]);}
  setPerson(user,value){if(!RC.Model.validUser(user))return false;const people=this.people();if(!Object.hasOwn(people,user.toLowerCase())&&Object.keys(people).length>=1000){this.error='People capacity reached (1,000). Export or remove a record.';return false;}const p=RC.Model.person(value);if(!p.tag&&!p.note&&!p.nickname&&!p.ignore)delete people[user.toLowerCase()];else people[user.toLowerCase()]=p;return this.set('people',people);}
  listen(fn){this.unlisten();if(typeof GM_addValueChangeListener==='function')for(const n of ['account-data','settings','rules','people','history','visits','sorts','views','collapse','library','postReads','feedPositions']){const id=GM_addValueChangeListener(this.keep.name(this.key(n)),(_k,_old,_new,remote)=>{if(remote)fn(n);});this.listeners.push(id);}}
  unlisten(){if(typeof GM_removeValueChangeListener==='function')this.listeners.forEach(id=>GM_removeValueChangeListener(id));this.listeners=[];}
};

// Each batch has its own disposable worker and wall-clock deadline. No arbitrary regex runs in the UI thread.
RC.Regex=class {
  constructor(){this.pending=new Set();}
  evaluate(pattern,texts,timeout=90){
    if(pattern.length>256||texts.length>250)return Promise.resolve({error:'Regex batch exceeds limits.'});
    return new Promise(resolve=>{
      let worker,url,timer,done=false;
      const finish=value=>{if(done)return;done=true;clearTimeout(timer);worker?.terminate();if(url)URL.revokeObjectURL(url);this.pending.delete(cancel);resolve(value);};
      const cancel=()=>finish({error:'Regex cancelled.'});this.pending.add(cancel);
      try{
        url=URL.createObjectURL(new Blob(['onmessage=e=>{try{const r=new RegExp(e.data.pattern,"iu");postMessage({matches:e.data.texts.map(t=>r.test(t))});}catch{postMessage({error:"Invalid regex. Edit or remove this rule."});}};postMessage("ready")'],{type:'text/javascript'}));
        // The time limit starts when the worker runs, which a busy device can take longer for than the rule itself. The second,
        // empty wait lets an answer in that arrived while the page was busy.
        const unavailable='Regex worker unavailable (browser policy). Literal rules still work.',limit=(time,error)=>{clearTimeout(timer);timer=setTimeout(()=>{timer=setTimeout(()=>finish({error}));},time);};
        worker=new Worker(url);limit(3000,unavailable);
        worker.onmessage=e=>{if(e.data!=='ready')return finish(e.data);limit(timeout,'Regex exceeded its time limit. Simplify or remove this rule.');worker.postMessage({pattern,texts:texts.map(t=>String(t).slice(0,4000))});};
        worker.onerror=()=>finish({error:unavailable});
      }catch{finish({error:'Regex isolation unavailable. Literal rules still work.'});}
    });
  }
  dispose(){[...this.pending].forEach(cancel=>cancel());}
};

// Modern Reddit adapter: native light DOM and accessible open shadow controls only.
// Native header identity and feed wrappers checked against the current desktop DOM.
RC.Adapter=(()=>{
  const selector='shreddit-post,shreddit-comment';
  const owned=n=>!!n?.closest?.('[data-rc-owned],#exp-thread-root');
  function nodes(root=document,query=selector){return [...root.querySelectorAll(query)].filter(n=>!owned(n));}
  function own(node,query){return [...node.querySelectorAll(query)].filter(n=>!owned(n)&&n.closest(selector)===node);}
  function visible(n){const r=n.getBoundingClientRect();return !!n.getClientRects().length&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(n).visibility!=='hidden';}
  function nearby(n){const r=n.getBoundingClientRect();return n.isConnected&&r.bottom> -1800&&r.top<innerHeight+1800;}
  function link(raw){try{const u=new URL(raw,location.href);return u.protocol==='https:'&&['www.reddit.com','sh.reddit.com','old.reddit.com'].includes(u.hostname)?u:null;}catch{return null;}}
  const ACCOUNTS_KEY='exp:v1:thread:accounts';
  // told: what Reddit has said about an account's ID since the page loaded: shown, the name it has now, and name, the one its records are
  // under; both empty when somebody else is signed in; and names, those the page showed then. asked: for which page and names it was
  // asked last. met: the name the page showed first with an ID.
  const told=new Map(),inFlight=new Set(),asked=new Map(),met=new Map();
  let accountNotify=null;
  const cleanUser=v=>typeof v==='string'&&RC.Model.validUser(v)&&!['me','undefined','null'].includes(v.toLowerCase())?v.toLowerCase():'';
  const cleanNames=values=>[...new Set(values.map(cleanUser).filter(Boolean))];
  // Signed out, records are kept under "guest", and before the account is known under "unverified". A Reddit user of
  // that name gets one no user can have.
  const signedIn=name=>['guest','unverified'].includes(name)?name+'.':name;
  function readAccounts(){const raw=RC.Store.keep?.read(ACCOUNTS_KEY,{});return RC.Model.plain(raw)?raw:{};}
  function cacheAccount(id,name,keep){
    const user=cleanUser(name);if(!id||!user)return '';
    const current=readAccounts();if(cleanUser(current[id])===user)return user;
    const entries=Object.entries(current).filter(([k,v])=>/^t2_[A-Za-z0-9_]+$/.test(k)&&cleanUser(v)).slice(-19);
    entries.push([id,user]);
    keep?.set(ACCOUNTS_KEY,Object.fromEntries(entries));
    return user;
  }
  function lookupAccount(id,names){
    const about=[location.pathname+location.search,...names].join(' '),keep=RC.Store.keep;
    if(inFlight.has(id)||asked.get(id)===about)return;
    asked.set(id,about);if(typeof fetch!=='function')return;
    inFlight.add(id);
    fetch('/api/me.json',{credentials:'include'}).then(r=>r&&r.ok?r.json():null).then(body=>{
      inFlight.delete(id);if(!body?.data?.id)return;
      // An account that has got a new name keeps its records under the one it had.
      const shown='t2_'+body.data.id===id?cleanUser(body.data.name):'',name=shown&&(cleanUser(readAccounts()[id])||shown);
      // The records are those of the time it asked: after a Reset since then the name is used, but not kept.
      told.set(id,{name,shown,names:names.join()});if(name)cacheAccount(id,name,keep);accountNotify?.();
    }).catch(()=>{inFlight.delete(id);});
  }
  // As long as Reddit has not said whose an ID is, a name on the page counts for it, unless the page has shown one of the two with another
  // partner or the name is kept for another ID: while somebody else signs in, the ID and the name change one after the other.
  function belongs(id,name){
    const others=[...Object.entries(readAccounts()),...[...told].flatMap(([one,row])=>[[one,row.name],[one,row.shown]]),...met].some(([one,other])=>one!==id&&cleanUser(other)===name);
    if(others||(met.get(id)??name)!==name)return false;
    met.set(id,name);return true;
  }
  function guestOrNull(){
    const header=document.querySelector('header')||document;
    if([...header.querySelectorAll('a[href]')].some(a=>!owned(a)&&!a.closest(selector)&&link(a.getAttribute('href'))?.pathname==='/login'))return 'guest';
    return null;
  }
  function account(onResolve){
    if(typeof onResolve==='function')accountNotify=onResolve;
    if(location.hostname==='old.reddit.com'){
      const values=[];
      for(const anchor of document.querySelectorAll('header a[href], #header a[href], [data-testid="user-menu"] a[href]')){
        if(owned(anchor)||anchor.closest(selector))continue;
        const match=link(anchor.getAttribute('href'))?.pathname.match(/^\/user\/([^/]+)\/?$/);
        if(match)values.push(match[1]);
      }
      const names=cleanNames(values);
      if(names.length===1)return signedIn(names[0]);
      if(names.length>1)return null;
      return guestOrNull();
    }
    const app=document.querySelector('shreddit-app');
    const loggedIn=app?.getAttribute('user-logged-in');
    if(app?.hasAttribute('user-logged-in')&&loggedIn!=='true')return guestOrNull();
    const rawId=loggedIn==='true'?(app?.getAttribute('logged-in-user-id')||'').trim():'';
    const userId=/^t2_[A-Za-z0-9_]+$/.test(rawId)?rawId:'';
    const values=[app?.getAttribute('user-name'),app?.getAttribute('username')];
    for(const anchor of document.querySelectorAll('#user-drawer-content a[href^="/user/"]')){
      if(owned(anchor)||anchor.closest(selector))continue;
      const match=link(anchor.getAttribute('href'))?.pathname.match(/^\/user\/([^/]+)\/?$/);
      if(match)values.push(match[1]);
    }
    const names=cleanNames(values);
    if(userId){
      const known=told.get(userId),name=known?known.name:cleanUser(readAccounts()[userId]);
      // Every name on the page has to be the one of this ID. Else nobody is known until Reddit has said whose it is, and that again each
      // time the names change: the page may take over another account bit by bit.
      if(name&&(names.every(one=>one===(known?.shown||name))||known?.names===names.join()))return signedIn(name);
      lookupAccount(userId,names);
      if(known||name||names.length===1&&!belongs(userId,names[0]))return null;
    }
    if(names.length===1)return signedIn(names[0]);
    if(names.length>1)return null;
    if(loggedIn==='true')return null;
    return guestOrNull();
  }
  // Media the reader has not chosen to see. Reddit puts a cover over a spoiler; once revealed, the cover stays and shows its "revealed" part.
  // That part is the only sign that counts: a cover that is still loading says nothing yet. Mature posts are left as they are.
  function covered(node){
    const covers=own(node,'shreddit-blurred-container'),open=cover=>cover.getAttribute('reason')==='spoiler'&&!cover.hasAttribute('blurred')&&!!cover.shadowRoot?.querySelector('slot[name="revealed"]');
    if(own(node,'[data-testid="nsfw-gate"],[data-testid="spoiler-gate"]').length||node.hasAttribute('nsfw')||node.hasAttribute('is-nsfw'))return true;
    return covers.length?!covers.every(open):node.hasAttribute('spoiler');
  }
  function item(node){
    const kind=node.localName==='shreddit-comment'?'comment':'post';
    const attr=(...names)=>names.map(n=>node.getAttribute(n)).find(Boolean)||'';
    const author=attr('author')||own(node,'a[href*="/user/"]')[0]?.getAttribute('href')?.split('/user/')[1]?.split('/')[0]||'';
    const href=attr('permalink','content-href')||own(node,'a[href*="/comments/"]')[0]?.getAttribute('href')||'';
    const url=link(href);
    const blocks=own(node,'[slot="comment"],[slot="text-body"],[slot="title"],h1,h2,h3,p');
    // Slot containers already include their paragraphs; reading both repeats the parent preview.
    const copy=blocks.filter(n=>!blocks.some(parent=>parent!==n&&parent.contains(n))).map(n=>n.textContent.replace(/\s+/g,' ').trim()).join('\n\n').slice(0,4000);
    const community=attr('subreddit-prefixed-name','subreddit-name').replace(/^r\//,'')||location.pathname.match(/^\/r\/([^/]+)/)?.[1]||'';
    const outbound=own(node,'a[href]') .map(a=>{try{return new URL(a.href);}catch{return null;}}).find(u=>u&&u.protocol==='https:'&&!u.hostname.endsWith('reddit.com'));
    return {node,kind,id:attr('thingid','thing-id','id')||url?.pathname||'',author:author==='[deleted]'?'[deleted]':author||'[unknown]',community,text:copy,title:attr('post-title')||own(node,'[slot="title"],h1,h2,h3')[0]?.textContent||'',domain:outbound?.hostname||'',flair:(own(node,'[slot="post-flair"],[data-testid="post-flair"]')[0]?.textContent||'').replace(/\s+/g,' ').trim(),url:url?.href||'',parent:attr('parentid','parent-id'),depth:Math.min(99,Math.max(0,Number(attr('depth'))||0)),score:Number(attr('score'))||0,op:node.hasAttribute('is-op'),mod:attr('distinguished')==='moderator',pinned:node.hasAttribute('stickied')||node.hasAttribute('is-stickied'),gated:node.hasAttribute('spoiler')||node.hasAttribute('nsfw')||node.hasAttribute('is-nsfw'),covered:covered(node),created:Date.parse(attr('created','created-timestamp'))||0};
  }
  function controls(root){const result=[];const walk=(r,depth)=>{if(depth>3)return;for(const n of r.querySelectorAll('button,a,[role="button"]'))if(!owned(n))result.push(n);for(const n of [...r.querySelectorAll('*')].slice(0,800))if(n.shadowRoot)walk(n.shadowRoot,depth+1);};walk(root,0);return result;}
  function action(item,name){
    const labels={save:['save','save comment','save post'],unsave:['unsave','unsave comment','unsave post'],upvote:['upvote'],downvote:['downvote'],collapse:['collapse comment','expand comment']};
    const names=labels[name]||[];
    return controls(item.node).find(n=>{const label=(n.getAttribute('aria-label')||n.textContent||'').trim().toLowerCase();let owner=n.closest(selector),root=n.getRootNode();for(let depth=0;!owner&&root?.host&&depth<4;depth++){owner=root.host.closest(selector);root=root.host.getRootNode();}return names.includes(label)&&!n.disabled&&owner===item.node;});
  }
  // Sort links for this page only: a link inside a post or comment to another thread or feed is never taken.
  const sortBase=path=>path.replace(/\/(best|hot|new|top|rising)\/?$/,'').replace(/\/$/,'');
  // The thread's own page (/comments/<id>/ and an optional title), never one reply's permalink.
  const THREAD_PAGE=/\/comments\/[a-z0-9]+(\/[^/]+)?\/?$/i;
  const threadId=path=>path.match(/\/comments\/([a-z0-9]+)/i)?.[1]?.toLowerCase();
  const sortsThisPage=(u,comment)=>comment?u.searchParams.has('sort')&&u.pathname.includes('/comments/')&&threadId(u.pathname)===threadId(location.pathname)&&THREAD_PAGE.test(u.pathname):!u.pathname.includes('/comments/')&&/\/(best|hot|new|top|rising)\/?$/.test(u.pathname)&&sortBase(u.pathname)===sortBase(location.pathname);
  function sortLinks(comment=false){return [...document.querySelectorAll('a[href]')].filter(n=>!owned(n)).map(a=>({a,u:link(a.getAttribute('href'))})).filter(({u})=>u&&sortsThisPage(u,comment));}
  function sortUrl(sort,comment,range){const match=sortLinks(comment).find(({u})=>comment?u.searchParams.get('sort')===sort:u.pathname.replace(/\/$/,'').endsWith('/'+sort));if(!match)return null;const u=new URL(match.u);if(sort==='top'&&!comment)u.searchParams.set('t',range);return u;}
  // Hosts Reddit's own page policy lets a frame load; anything else stays on the native post.
  const EMBEDS=['www.youtube.com','www.youtube-nocookie.com','player.vimeo.com','streamable.com','redgifs.com','www.redgifs.com'];
  const reddit=u=>u.protocol==='https:'&&(u.hostname==='redd.it'||u.hostname.endsWith('.redd.it'));
  // Video and embed sources are read from Reddit's own player elements; no address is constructed or guessed.
  function players(item){
    const out=[];
    for(const p of own(item.node,'shreddit-player,shreddit-player-2')){
      let src='';
      try{const rows=JSON.parse(p.getAttribute('packaged-media-json')||'{}')?.playbackMp4s?.permutations||[];const usable=rows.map(r=>r?.source).filter(r=>r?.url&&reddit(new URL(r.url))&&(r.dimensions?.height||0)<=1080);const pick=list=>list.sort((a,b)=>(b.dimensions?.height||0)-(a.dimensions?.height||0))[0];src=(pick(usable.filter(r=>r.videoCodec==='H264'))||pick(usable))?.url||'';}catch{}
      // A stream manifest cannot play in a plain video element here, and the silent thumbnail-sized preview is no substitute: such posts keep Reddit's player.
      for(const name of src?[]:['src']){try{const u=new URL(p.getAttribute(name));if(reddit(u)&&!/\.(m3u8|mpd)$/i.test(u.pathname)){src=u.href;break;}}catch{}}
      if(!src)continue;let poster='';try{const u=new URL(p.getAttribute('poster'));if(u.protocol==='https:')poster=u.href;}catch{}
      out.push({kind:'video',src,poster,loop:p.hasAttribute('gif'),alt:'Post video'});
    }
    for(const e of own(item.node,'shreddit-embed')){
      try{const u=new URL((e.getAttribute('html')||'').match(/<iframe[^>]*\ssrc="([^"]+)"/i)?.[1].replace(/&amp;/g,'&'));if(u.protocol==='https:'&&EMBEDS.includes(u.hostname))out.push({kind:'embed',src:u.href,alt:(e.getAttribute('providername')||'Embedded')+' player'});}catch{}
    }
    return out.slice(0,4);
  }
  function media(item){
    if(item.media)return item.media;
    if(item.covered)return item.media=[];
    const loaded=n=>n.complete&&n.naturalWidth>0;
    const source=n=>{try{const u=new URL(n.currentSrc||n.getAttribute('src')||n.getAttribute('data-lazy-src'));return u.protocol==='https:'&&['i.redd.it','preview.redd.it'].includes(u.hostname)?{src:u.href,alt:n.alt||'Post image',ok:loaded(n)}:null;}catch{return null;}};
    // A revealed cover still holds the blurred copy of its picture.
    const blurred=n=>!!n.closest('[slot="blurred"]');
    const galleries=own(item.node,'gallery-carousel').filter(g=>!blurred(g));
    if(galleries.length){
      // A slide includes a decorative backdrop, a preview and a lightbox original.
      // Preserve slide order and do not mix feed thumbnails into the gallery.
      return item.media=galleries.flatMap(g=>[...g.querySelectorAll('ul > li')].flatMap(slide=>{
        const candidates=[...slide.querySelectorAll('zoomable-img img,figure img')].map(source).filter(Boolean);
        const image=candidates.find(i=>new URL(i.src).hostname==='i.redd.it')||candidates[0];
        // An image the page has already loaded shows at once while the original downloads.
        return image?[{src:image.src,alt:image.alt,low:candidates.find(i=>i.ok)?.src}]:[];
      })).slice(0,20);
    }
    // A post that Reddit renders with a player or an embed is that one item; its thumbnails are not separate media.
    const played=item.kind==='post'?players(item):[];
    if(played.length)return item.media=played;
    const images=new Map();
    for(const n of own(item.node,'img')){
      if(blurred(n)||n.closest('button,a[href*="/user/"],[slot="author"],[slot="commentAvatar"],[data-testid*="avatar"]')||n.hasAttribute('hidden'))continue;
      try{const u=new URL(n.currentSrc||n.src);if(u.protocol!=='https:'||!['i.redd.it','preview.redd.it'].includes(u.hostname))continue;
        // Reddit renders several preview sizes plus an original for the same asset.
        const key=u.pathname.split('/').pop().replace(/^.*-v\d+-/,'').replace(/\.[^.]+$/,'');
        const low=images.get(key)?.low||(loaded(n)?u.href:undefined);
        if(key&&(!images.has(key)||u.hostname==='i.redd.it'))images.set(key,{src:u.href,alt:n.alt||'Post image',low});else if(key&&low&&!images.get(key).low)images.get(key).low=low;
      }catch{}
    }
    // A link post that points straight at an image file on another site (i.imgur.com/….jpg) is that image. It loads only
    // when opened, without a referrer: fetching it ahead would tell that site who scrolled past.
    if(item.kind==='post'&&!images.size){try{const u=new URL(item.node.getAttribute('content-href'));if(u.protocol==='https:'&&!u.hostname.endsWith('reddit.com')&&/\.(jpe?g|png|gif|webp|avif)$/i.test(u.pathname))images.set(u.href,{src:u.href,alt:item.title||'Linked image',offsite:true});}catch{}}
    return item.media=[...images.values()].slice(0,20);
  }
  return {selector,nodes,own,owned,visible,nearby,link,account,item,covered,action,controls,sortsThisPage,sortLinks,sortUrl,media};
})();

RC.Runtime=class {
  constructor(store){
    this.store=store;store.onError=text=>this.notify(text);this.regex=new RC.Regex();this.items=new Map();this.dirtyNodes=new WeakSet();this.regexCache=new Map();this.revealed=new Set();this.manual=new Map();this.readTimers=new Map();this.regexErrors=new Map();this.collapsed=new Set();this.selected='';this.scope='all';this.route='';this.epoch=0;this.timer=0;this.destroyed=false;this.overlay=null;this.bar=null;this.account=null;this.verified=false;this.routeObserver=null;this.resize=()=>{this.layout();for(const record of this.items.values())this.positionHeaderMenu(record);};
    this.scroll=()=>{this.schedule();};this.key=e=>this.onKey(e);this.dismissMenus=e=>this.dismissHeaderMenus(e);this.click=e=>{this.dismissHeaderMenus(e);this.onClick(e);};this.layoutClick=e=>this.followNativeLayout(e);
    this.style=document.createElement('style');this.style.dataset.rcOwned='style';this.style.textContent=RC.CSS;document.head.append(this.style);
    this.readObserver=new IntersectionObserver(entries=>this.observeRead(entries),{threshold:[0,.6]});
    this.onMutations=records=>{let hit=false;for(const r of records){if(RC.Adapter.owned(r.target))continue;const addedOrRemoved=[...r.addedNodes,...r.removedNodes].filter(n=>n.nodeType===1&&!RC.Adapter.owned(n)&&!n.hasAttribute('data-rc-owned'));if((r.type==='attributes'&&(r.attributeName!=='href'||r.target.closest('header,#user-drawer-content,[data-testid="user-menu"]')))||addedOrRemoved.length){hit=true;const owner=r.target.closest?.(RC.Adapter.selector);if(owner)this.dirtyNodes.add(owner);for(const n of addedOrRemoved){if(n.matches?.(RC.Adapter.selector))this.dirtyNodes.add(n);for(const c of n.querySelectorAll?.(RC.Adapter.selector)||[])this.dirtyNodes.add(c);}}}return hit;};
    this.observer=new MutationObserver(records=>{if(this.onMutations(records))this.schedule();});
    this.observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['author','score','user-name','username','user-logged-in','logged-in-user-id','href','permalink','thingid','thing-id','is-op','distinguished','spoiler','nsfw','is-nsfw','stickied','is-stickied','post-title','subreddit-prefixed-name','subreddit-name','comment-count','src','srcset','data-lazy-src','data-lazy-srcset','hidden','blurred']});
    // exp-core-allow: dismissHeaderMenus closes Thread's own header-action popovers, not a Core menu, so Core's outside-press close does not cover them.
    addEventListener('scroll',this.scroll,{passive:true});addEventListener('resize',this.resize,{passive:true});document.addEventListener('keydown',this.key);document.addEventListener('click',this.click);document.addEventListener('click',this.layoutClick,true);document.addEventListener('pointerdown',this.dismissMenus,true);
    this.routeObserver=ExpPage.onAddress(()=>this.schedule());
    this.schedule();
  }
  canRun(){return !this.destroyed&&!!this.settings?.enabled;}
  pausePage(){this.epoch++;clearTimeout(this.timer);this.timer=0;this.regex.dispose();this.regexCache?.clear();this.siteColors?.clear();this.readObserver.disconnect();this.clearNodes();this.readTimers.forEach(clearTimeout);this.readTimers.clear();this.bar?.remove();this.bar=null;this.barState='';this.topButton?.remove();this.topButton=null;this.floatNav?.remove();this.floatNav=null;this.preloadObserver?.disconnect();this.preloadObserver=null;this.preloadQueue=[];this.preloadCount=0;this.railHandle?.remove();this.railHandle=null;this.railProbe=null;this.closeOverlay();}
  notify(text){this.message=text;this.ui?.status(text);}
  refreshSettings(){const missed=this.store.unread.size;this.store.unread.clear();this.settings=RC.Model.settings(this.store.get('settings',{}));this.rules=RC.Model.rules(this.store.get('rules',[]));this.history=RC.Model.prune(this.store.get('history',[]),this.settings.historyCapacity,this.settings.retentionDays);this.visits=this.cleanVisits(this.store.get('visits',{}));this.people=this.store.people();this.readingState();if(missed&&!this.store.unread.size)this.store.error='';}
  cleanVisits(raw){if(!RC.Model.plain(raw))return {};return Object.fromEntries(Object.entries(raw).filter(([k,v])=>k.length<160&&RC.Model.plain(v)&&Number.isFinite(v.at)&&v.at>Date.now()-(this.settings?.retentionDays||30)*86400000).sort((a,b)=>b[1].at-a[1].at).slice(0,100).map(([k,v])=>[k,{at:v.at,read:Array.isArray(v.read)?v.read.filter(id=>typeof id==='string').slice(-500):[],count:Number.isFinite(v.count)?Math.max(0,v.count):0,last:typeof v.last==='string'?v.last.slice(0,120):'',...(RC.Model.plain(v.before)&&Number.isFinite(v.before.at)&&Number.isFinite(v.before.count)?{before:{at:v.before.at,count:Math.max(0,v.before.count)}}:{})}]));}
  accountCheck(){const next=RC.Adapter.account(()=>this.schedule());if(next===this.account&&this.initialized)return false;this.clearRoute();this.postReadUndo=null;this.libraryUndo=null;this.route='';this.initialized=true;this.account=next;this.verified=!!next;this.store.unlisten();this.store.account=next||'unverified';this.refreshSettings();if(!next){this.people={};this.rules=[];this.visits={};this.history=[];}
    this.store.listen(name=>{const quiet=RC.Runtime.QUIET_KEYS.has(name);if(!quiet)this.closeOverlay();this.refreshSettings();if(!this.verified){this.people={};this.rules=[];this.visits={};this.history=[];}this.epoch++;this.schedule();if(!quiet)this.ui?.refresh();});this.ui?.forget();return true;
  }
  schedule(){if(this.timer||this.destroyed)return;this.timer=setTimeout(()=>{this.timer=0;this.scan().catch(()=>this.notify('Page adaptation paused after an error. Reload or disable companion.'));},160);}
  async scan(){
    if(this.destroyed)return;this.onMutations?.(this.observer?.takeRecords?.()||[]);const changed=this.accountCheck();if(this.store.unread.size)this.refreshSettings();if(changed&&this.account)this.ui?.accountKnown();const route=location.pathname+location.search;
    if(!this.canRun()){this.pausePage();return;}
    const moved=this.route!==route;if(moved){this.clearRoute();this.route=route;this.layoutPending=null;this.refreshSettings();if(!this.verified){this.people={};this.rules=[];this.visits={};}this.openVisit(route);this.sortDefault();}
    if(changed||moved&&this.settings.rememberView)this.ui?.refresh();if(location.hostname==='old.reddit.com')return;
    const epoch=++this.epoch;
    if(!this.canRun()){this.pausePage();return;}
    this.attr(document.documentElement,'data-rc-still',this.settings.reduceMotion?'1':null);this.pageBar();this.layout();
    const all=RC.Adapter.nodes().slice(0,2000),readHidden=this.filterReadPosts(all);const nodes=all.filter(n=>!readHidden.has(n)&&RC.Adapter.nearby(n)).slice(0,250);const keep=new Set(nodes);
    for(const [node,record]of this.items)if(!keep.has(node))this.release(node,record);
    for(const node of readHidden)this.attr(node,'data-rc-post-read-hidden','1');
    const batch=nodes.map(node=>{const record=this.items.get(node);if(record&&!this.dirtyNodes?.has(node)){delete record.item.media;if(record.item.covered)record.item.covered=RC.Adapter.covered(node);return record.item;}this.dirtyNodes?.delete(node);return RC.Adapter.item(node);}).filter(item=>item.id);
    const regexResults=new Map();this.regexErrors.clear();
    for(const rule of this.rules.filter(r=>r.regex)){
      const texts=batch.map(item=>RC.Model.applies(rule,item)?item[rule.field]||'':'');
      const cacheKey=rule.pattern+'\0'+texts.join('\0');
      let result=this.regexCache?.get(cacheKey);
      if(!result){
        result=await this.regex.evaluate(rule.pattern,texts);
        if(epoch!==this.epoch||this.destroyed)return;
        if(!result.error&&this.regexCache){if(this.regexCache.size>=100)this.regexCache.clear();this.regexCache.set(cacheKey,result);}
      }
      if(result.error)this.regexErrors.set(rule.id,result.error);else regexResults.set(rule.id,result.matches);
    }
    if(epoch!==this.epoch||this.destroyed)return;
    const rawCollapse=this.store.get('collapse',{});const collapseMemory=RC.Model.plain(rawCollapse)?rawCollapse:{};this.currentRead=new Set(this.visits[this.threadKey()]?.read||[]);
    for(let i=0;i<batch.length;i++){
      const item=batch[i],node=item.node;
      let record=this.items.get(node);if(!record){record={item,tools:null,signature:''};this.items.set(node,record);this.readObserver.observe(node);}record.item=item;
      const person=this.people[item.author.toLowerCase()]||{};
      const rule=this.rules.find(r=>RC.Model.applies(r,item)&&(r.regex?regexResults.get(r.id)?.[i]:RC.Model.literal(r,item)));
      const treatment=this.manual.get(item.id)||(person.ignore?'hide':rule?.treatment);const reason=this.manual.has(item.id)?'Hidden Manually':person.ignore?'Local Ignore':rule?'Filter: '+rule.pattern:'';
      this.attr(node,'data-rc-treatment',treatment&&!this.revealed.has(item.id)?treatment:null);
      const shouldCollapse=this.collapsed.has(item.id)||(Array.isArray(collapseMemory[this.threadKey()])?collapseMemory[this.threadKey()]:[]).includes(item.id)||(item.kind==='comment'&&(item.depth>this.settings.collapseDepth||this.settings.collapsePinned&&item.pinned||this.settings.collapseAutoMod&&item.author.toLowerCase()==='automoderator'));
      this.attr(node,'data-rc-collapsed',shouldCollapse&&!this.revealed.has('collapse:'+item.id)?'1':null);
      this.attr(node,'data-rc-density',this.settings.density==='standard'?null:this.settings.density);
      this.attr(node,'data-rc-font','1');node.style.setProperty('--rc-content-font',this.settings.contentFont+'px');
      this.attr(node,'data-rc-read',this.settings.trackRead&&this.currentRead.has(item.id)?'1':null);
      this.markNew(item);this.personChip(item);
      for(const [name,on]of Object.entries({select:this.settings.selectText,expand:this.settings.expandText,hover:this.settings.hover,'hide-author':!this.settings.author,'hide-flair':!this.settings.flair,'hide-awards':this.settings.awards==='off'||this.settings.awards==='upvoted'&&node.getAttribute('vote-state')!=='UP','awards-collapsed':this.settings.awards==='collapse','hide-save':item.kind==='comment'?!this.settings.commentSave:this.settings.saveVisibility==='off'||this.settings.saveVisibility==='upvoted'&&node.getAttribute('vote-state')!=='UP'}))this.attr(node,'data-rc-'+name,on?'1':null);
      this.attr(node,'data-rc-negative',item.kind==='comment'&&this.settings.dimNegative&&item.score<0?'1':null);
      const signature=JSON.stringify([reason,treatment,this.revealed.has(item.id),shouldCollapse,this.revealed.has('collapse:'+item.id),person,this.settings.parentContext,this.settings.inlineMedia,this.settings.inlineMedia&&RC.Adapter.media(item).length>0,this.settings.nicknameMode,this.settings.nicknameMax,this.settings.trackRead,this.currentRead.has(item.id),this.settings.commentSave,this.settings.saveVisibility,this.isSaved(item),this.settings.trackPosts,this.postIsRead(item.id),item.flair]);
      if(signature!==record.signature){record.signature=signature;this.tools(record,reason,treatment,shouldCollapse,person);}
      if(treatment&&!this.revealed.has(item.id)&&this.verified&&item.kind==='post')this.recordHidden(item,reason);
    }
    this.contentView();this.readingPass();this.unblur();this.pruneTransient();
    if(this.regexErrors.size)this.notify([...this.regexErrors.values()][0]);
  }
  attr(n,k,v){if(v===null){if(n.hasAttribute(k))n.removeAttribute(k);}else if(n.getAttribute(k)!==v)n.setAttribute(k,v);}
  nativeCommentCount(){const raw=document.querySelector('shreddit-post[comment-count]')?.getAttribute('comment-count');return raw!==null&&raw!==undefined&&Number.isFinite(Number(raw))?Math.max(0,Number(raw)):null;}
  threadKey(){return location.pathname.match(/\/comments\/[^/]+/)?.[0]||location.pathname.slice(0,120);}
  // Another sort or a single comment of the discussion this tab just showed is the same visit: what counts as new since
  // the last visit stays. Loading the same address again, or coming back from another page, starts a new one.
  openVisit(route){
    const key=this.threadKey(),visit=this.visits[key]||null;
    // Looked up once for each address, because the account may be recognized only after the page has loaded.
    if(this.visitRoute!==route){
      let last=null;try{last=JSON.parse(sessionStorage.getItem('rc-last-page'));sessionStorage.setItem('rc-last-page',JSON.stringify({key,route}));}catch{}
      this.visitRoute=route;this.visitGoesOn=last?.key===key&&last.route!==route;this.visitCounted=null;
    }
    const same=!!visit&&(this.visitGoesOn||this.visitCounted===this.account);
    this.previousVisit=same?visit.before||null:visit;
    if(!this.settings.trackRead||!this.verified||!location.pathname.includes('/comments/'))return;
    this.visitCounted=this.account;
    const old=visit||{read:[],last:'',count:0},before=same?visit.before:visit&&{at:visit.at,count:visit.count};
    this.visits[key]={...old,at:Date.now(),count:this.nativeCommentCount()??old.count,...(before?{before}:{})};this.store.set('visits',this.visits);
  }
  savedHistory(){const raw=this.store.get('history',[]);return Array.isArray(raw)?raw:[];}
  recordHidden(item,reason){if(!this.settings.historyCapacity)return;if(this.history.some(v=>v.id===item.id))return;this.history=RC.Model.prune([...this.savedHistory(),{id:item.id,at:Date.now(),reason}],this.settings.historyCapacity,this.settings.retentionDays);this.store.set('history',this.history);}
  tools(record,reason,treatment,collapsed,person){
    const {item}=record;const previous=record.tools;const focused=previous?.contains(document.activeElement)?document.activeElement?.textContent:null;
    delete record.discussionFocus;
    const bar=RC.el('div',{class:'rc-tools','data-rc-owned':'tools'});bar.style.setProperty('--rc-ui-font',this.settings.uiFont+'px');
    this.guardToolEvents(bar);
    if(item.kind==='comment'){bar.addEventListener('focusin',e=>{record.discussionFocus=e.target;});bar.addEventListener('focusout',()=>{queueMicrotask(()=>{if(bar.isConnected&&!bar.contains(document.activeElement))delete record.discussionFocus;});});}
    const button=(label,fn)=>{const b=RC.button(label,fn);bar.append(b);return b;};
    if(treatment){bar.append(RC.el('small',{},this.revealed.has(item.id)?'Revealed · '+reason:reason));button(this.revealed.has(item.id)?'Apply Treatment':'Reveal',()=>{if(this.revealed.has(item.id))this.revealed.delete(item.id);else this.revealed.add(item.id);this.schedule();});}
    if(collapsed)button('Reveal Collapsed Content',()=>{this.revealed.add('collapse:'+item.id);this.collapsed.delete(item.id);this.saveCollapse(item.id,false);this.schedule();});
    if(RC.Model.validUser(item.author))button(person.tag?'Tag: '+person.tag:'Tag / note',()=>this.editPerson(item));
    if(person.nickname&&this.settings.nicknameMode!=='profile')bar.append(RC.el('small',{},(this.settings.nicknameMode==='both'?item.author+' · ':'')+person.nickname.slice(0,this.settings.nicknameMax)));
    if(person.note)button('Read Private Note',()=>this.popover('Private Note',RC.el('p',{},person.note)));
    if(this.settings.trackRead&&item.kind==='comment')bar.append(RC.el('small',{},this.currentRead?.has(item.id)?'Read':'Unread · loaded'));
    if(item.kind==='comment'&&this.settings.parentContext){const b=button('Parent Context',()=>this.parent(item,true));b.addEventListener('focus',()=>{if(!this.overlay&&!this.suppressContext)this.parent(item,false);});b.addEventListener('mouseenter',()=>{clearTimeout(record.hoverTimer);if(!this.overlay)record.hoverTimer=setTimeout(()=>{if(b.isConnected&&!this.overlay)this.parent(item,false);},350);});b.addEventListener('mouseleave',()=>clearTimeout(record.hoverTimer));}
    button(collapsed?'Keep Collapsed':'Collapse Locally',()=>{this.collapsed.add(item.id);this.revealed.delete('collapse:'+item.id);this.saveCollapse(item.id,true);this.schedule();});
    if(this.verified&&this.savedItem(item))button(this.isSaved(item)?'Edit Local Bookmark':'Save to Collection',()=>this.saveToCollection(item));
    if(item.kind==='post'&&this.settings.trackPosts&&this.verified){button(this.postIsRead(item.id)?'Mark Unread':'Mark Read',()=>this.markPostRead(item,!this.postIsRead(item.id)));if(!location.pathname.includes('/comments/'))button('Mark Above Read',()=>this.markAboveRead(item));}
    if(item.kind==='comment')button('Collapse / expand loaded replies',()=>this.foldReplies(item));
    button('Hide Locally',()=>{this.manual.set(item.id,'hide');this.revealed.delete(item.id);this.schedule();});
    if((item.kind==='comment'&&this.settings.commentSave)||(item.kind==='post'&&this.settings.saveVisibility==='always'))button('Reddit Save',()=>this.native(item,'save'));
    if(item.kind==='post'&&item.community&&this.verified)button('Filter r/'+item.community,()=>this.communityFilter(item.community));
    if(item.kind==='post'&&item.community&&item.flair&&this.verified)button('Filter Flair: '+(item.flair.length>28?item.flair.slice(0,27).trim()+'…':item.flair),()=>this.flairFilter(item.flair,item.community));
    if(this.settings.inlineMedia&&!item.node.hasAttribute('data-rc-collapsed')&&!['hide','blur'].includes(item.node.getAttribute('data-rc-treatment'))&&RC.Adapter.media(item).length)button('View Media',()=>this.media(item));
    if(previous)previous.replaceWith(bar);else item.node.prepend(bar);record.tools=bar;
    if(focused==='Thread Actions')record.compactSummaryFocus=true;
    if(focused)[...bar.querySelectorAll('button')].find(b=>b.textContent===focused)?.focus();
  }
  // One exact community rule per community; the feed list and the post menu edit the same rule.
  communityFilter(name){
    const rule=this.rules.find(r=>r.exact&&r.field==='community'&&r.pattern.toLowerCase()===name.toLowerCase()),panel=RC.el('div',{class:'rc-reading-controls'});
    for(const treatment of ['hide','dim','blur'])panel.append(RC.button((rule?.treatment===treatment?'Keep ':'')+treatment[0].toUpperCase()+treatment.slice(1)+' r/'+name,()=>{this.setCommunityFilter(name,treatment);this.closeOverlay();}));
    if(rule)panel.append(RC.button('Stop filtering r/'+name,()=>{this.setCommunityFilter(name,null);this.closeOverlay();}));
    this.popover('Filter r/'+name,panel);
  }
  setCommunityFilter(name,treatment){
    if(!this.verified)return this.notify('Account identity is unverified; private rules are paused.');
    const others=this.rules.filter(r=>!(r.exact&&r.field==='community'&&r.pattern.toLowerCase()===name.toLowerCase()));
    if(treatment&&others.length>=100)return this.notify('Rule capacity reached (100). Remove a rule first.');
    this.rules=RC.Model.rules(treatment?[...others,{field:'community',pattern:name,target:'post',treatment,exact:true}]:others);this.store.set('rules',this.rules);this.schedule();this.ui?.refresh();
  }
  // One exact rule for a flair in one community, listed with the other rules in Filters.
  flairFilter(flair,community){
    const mine=r=>r.exact&&!r.regex&&r.field==='flair'&&r.pattern.toLowerCase()===flair.slice(0,256).toLowerCase()&&r.scope===community.toLowerCase(),rule=this.rules.find(mine),panel=RC.el('div',{class:'rc-reading-controls'});
    const choose=treatment=>{
      if(!this.verified)return this.notify('Account identity is unverified; private rules are paused.');
      const others=this.rules.filter(r=>!mine(r));if(treatment&&others.length>=100)return this.notify('Rule capacity reached (100). Remove a rule first.');
      this.rules=RC.Model.rules(treatment?[...others,{field:'flair',pattern:flair,target:'post',scope:community,treatment,exact:true}]:others);this.store.set('rules',this.rules);this.closeOverlay();this.schedule();this.ui?.refresh();
    };
    for(const treatment of ['hide','dim','blur'])panel.append(RC.button((rule?.treatment===treatment?'Keep ':'')+treatment[0].toUpperCase()+treatment.slice(1)+' Flair',()=>choose(treatment)));
    if(rule)panel.append(RC.button('Stop Filtering',()=>choose(null)));
    this.popover(flair+' in r/'+community,panel);
  }
  // Reddit's own reveal control, pressed once per blur: spoilers always; mature media only for a recognized account,
  // where Reddit has already delivered it. Signed-out age gates are left alone.
  unblur(){
    const s=this.settings;if(!s.unblurSpoilers&&!s.unblurMature)return;this.unblurred??=new WeakSet();
    for(const {item} of this.items.values()){if(item.kind!=='post')continue;for(const blur of item.node.querySelectorAll('shreddit-blurred-container[blurred]')){
      if(this.unblurred.has(blur))continue;const reason=blur.getAttribute('reason');
      if(!(reason==='spoiler'&&s.unblurSpoilers||reason==='nsfw'&&s.unblurMature&&this.verified&&this.account!=='guest'))continue;
      const reveal=blur.shadowRoot?.querySelector('.overlay button');if(!reveal)continue;this.unblurred.add(blur);reveal.click();
    }}
  }
  saveCollapse(id,on){if(!this.verified)return;const raw=this.store.get('collapse',{});const entries=RC.Model.plain(raw)?Object.entries(raw).slice(-99):[];const data=Object.fromEntries(entries);const ids=new Set(Array.isArray(data[this.threadKey()])?data[this.threadKey()]:[]);on?ids.add(id):ids.delete(id);data[this.threadKey()]=[...ids].slice(-500);this.store.set('collapse',data);}
  native(item,action){const n=RC.Adapter.action(item,action);if(!n&&action==='save'&&RC.Adapter.action(item,'unsave'))return this.notify('Reddit has this saved already.');if(!n)return this.notify('Native '+action+' control unavailable. Use Reddit’s own menu.');n.click();}
  observeRead(entries){this.observePostReads(entries);for(const e of entries){const node=e.target,record=this.items.get(node);if(!record)continue;clearTimeout(this.readTimers.get(node));this.readTimers.delete(node);if(!this.canRun()||!this.settings.trackRead||!this.verified||this.overlay||document.visibilityState!=='visible'||e.intersectionRatio<.6||node.hasAttribute('data-rc-treatment')||node.hasAttribute('data-rc-collapsed')||record.item.kind!=='comment')continue;const generation=this.readGeneration;this.readTimers.set(node,setTimeout(()=>{this.readTimers.delete(node);if(!this.canRun()||!node.isConnected||this.readGeneration!==generation||this.overlay||!RC.Adapter.visible(node)||document.visibilityState!=='visible')return;const key=this.threadKey(),visits=this.cleanVisits(this.store.get('visits',{}));const visit=visits[key]||{at:Date.now(),read:[],count:0,last:''};const ids=new Set(visit.read);ids.add(record.item.id);const nativeCount=this.nativeCommentCount();visits[key]={...visit,at:Date.now(),read:[...ids].slice(-500),count:Number.isFinite(nativeCount)?Math.max(0,nativeCount):visit.count,last:record.item.id};this.visits=this.cleanVisits(visits);this.store.set('visits',this.visits);this.attr(node,'data-rc-read','1');},1200));}}
  pageBar(){const main=document.querySelector('main');if(!main)return;if(!this.bar)this.bar=RC.el('div',{'data-rc-owned':'pagebar',class:'rc-pagebar'});const comment=location.pathname.includes('/comments/');this.bar.dataset.rcPageType=comment?'comments':'feed';
    // Feed controls join Reddit's sort row so the feed starts where it natively does; other pages keep the strip.
    // Feeds without a sort loader (Home) join the row that holds Reddit's View menu instead, just before that menu.
    let sortLoader=!comment&&main.querySelector('shreddit-async-loader[bundlename="shreddit_sort_dropdown"]'),before=false;
    // Comment pages join Reddit's own comment row, after its Sort by control.
    if(comment)sortLoader=main.querySelector('comment-body-header shreddit-comments-sort-dropdown');
    if(!comment&&!sortLoader){let n=main.querySelector('shreddit-sort-dropdown');while(n&&n.parentElement!==main&&[...n.parentElement.children].filter(c=>c!==this.bar).length===1)n=n.parentElement;if(n&&n.parentElement!==main){sortLoader=n;before=true;}}
    const row=sortLoader?.parentElement;
    if(row){if(before){if(this.bar.nextElementSibling!==sortLoader)sortLoader.before(this.bar);}else if(this.bar.previousElementSibling!==sortLoader)sortLoader.after(this.bar);}else if(main.firstElementChild!==this.bar)main.prepend(this.bar);
    for(const n of document.querySelectorAll('[data-rc-sort-row]'))if(n!==row)n.removeAttribute('data-rc-sort-row');if(row)this.attr(row,'data-rc-sort-row','1');this.attr(this.bar,'data-rc-inline',row?'1':null);const state=JSON.stringify([this.settings,comment,this.verified,this.nativeCommentCount(),!!this.visits[this.threadKey()]?.last,this.library.length,this.postReads.length,this.postReadUndo?.at]);if(this.barState===state||this.bar.querySelector('[data-rc-bar-menu] details[open]'))return;this.barState=state;const focused=this.bar.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;this.bar.replaceChildren();this.barMenu=null;
    const button=(label,fn)=>this.bar.append(RC.button(label,fn));
    if(comment&&this.settings.navButtons){if(this.scope==='unread'&&(!this.settings.trackRead||!this.verified))this.scope='all';const select=RC.select('Jump Between Loaded Comments',this.scope,[['all','All Comments'],['roots','Top-Level Comments'],['op','OP Comments'],['moderator','Moderator Comments'],['tagged','Tagged Authors'],['unread','Unread Comments'],['new','New Since Last Visit']],v=>{this.scope=v;});select.querySelector('[value="unread"]').disabled=!this.settings.trackRead||!this.verified;select.querySelector('[value="new"]').disabled=!this.settings.trackRead||!this.verified||!this.previousVisit;this.bar.append(select);for(const [label,step] of [['Previous Comment',-1],['Next Comment',1]]){const b=RC.button('',()=>this.navigate(step));b.setAttribute('aria-label',label);b.title=label;b.dataset.rcIcon=step<0?'up':'down';b.append(RC.icon('chevron'));this.bar.append(b);}}
    if(this.verified&&!comment)button('Local Collections',()=>this.collections());
    // Less-used comment tools sit behind one native-sized "more" button.
    let more=null;const tool=(label,fn)=>{if(!more){const host=RC.el('div',{class:'rc-tools','data-rc-header-actions':'1','data-rc-bar-menu':'1'}),details=RC.el('details',{class:'rc-compact-actions'}),summary=RC.el('summary',{title:'More Comment Tools','aria-label':'More Comment Tools'}),panel=RC.el('div',{class:'rc-action-items'});summary.append(RC.icon('more'));details.append(summary,panel);host.append(details);const record={tools:host};this.barMenu=record;details.addEventListener('toggle',()=>{this.positionHeaderMenu(record);if(!details.open)this.schedule();});host.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){e.preventDefault();e.stopPropagation();details.open=false;this.positionHeaderMenu(record);summary.focus({preventScroll:true});}});more={host,details,panel,record};}more.panel.append(RC.button(label,()=>{more.details.open=false;this.positionHeaderMenu(more.record);more.details.querySelector('summary').focus({preventScroll:true});fn();}));};
    if(!comment&&this.settings.trackPosts&&this.verified){button(this.settings.hideReadPosts?'Show Read Posts':'Hide Read Posts',()=>this.update({hideReadPosts:!this.settings.hideReadPosts}));if(this.postReadUndo?.account===this.account)button('Undo Read Change',()=>this.undoPostRead());}
    if(comment&&this.settings.navButtons){tool('Next Top-Level Thread',()=>this.navigateThread('roots'));tool('Next Sibling Comment',()=>this.navigateThread('siblings'));}
    if(comment)tool('Search Loaded Comments',()=>this.searchLoadedComments());
    if(comment){tool('Collapse Depth',()=>{const panel=RC.el('div');panel.append(RC.select('Collapse After Depth',String(this.settings.collapseDepth),['0','1','2','3','99'],v=>this.update({collapseDepth:Number(v)})));this.popover('Loaded Comment Depth',panel,true,true);});if(this.visits[this.threadKey()]?.last)tool('Resume Loaded Comment',()=>{const item=this.loadedComment(this.visits[this.threadKey()]?.last);item?this.focusItem(item):this.notify('Resume comment is not loaded. Use native context or load more replies.');});if(this.previousVisit){const count=this.nativeCommentCount();if(Number.isFinite(count))more.panel.append(RC.el('small',{},Math.max(0,count-this.previousVisit.count)+' new comments · count estimate'));}}
    if(more)this.bar.append(more.host);
    if(focused)[...this.bar.querySelectorAll('[aria-label]')].find(n=>n.getAttribute('aria-label')===focused)?.focus({preventScroll:true});
  }
  community(){return location.pathname.match(/^\/r\/([^/]+)/)?.[1].toLowerCase()||'';}
  sortKey(comment){return (comment?'comment:':'feed:')+(this.community()||location.pathname.replace(/\/(best|hot|new|top|rising)\/?$/,'')||'/').slice(0,120);}
  savedSorts(){const raw=this.store.get('sorts',{});return RC.Model.plain(raw)?Object.fromEntries(Object.entries(raw).slice(-100).map(([key,sort])=>[key.toLowerCase(),sort])):{};}
  sortDefault(){if(!this.canRun())return;if(location.hostname==='old.reddit.com'){if(this.settings.redirect==='redirect'){const u=new URL(location.href);u.hostname='www.reddit.com';location.replace(u.href);}return;}
    const comment=location.pathname.includes('/comments/');if(comment?new URL(location.href).searchParams.has('sort'):/\/(best|hot|new|top|rising)\/?$/.test(location.pathname))return;
    const sort=(this.verified&&(comment?this.settings.rememberCommentSort:this.settings.rememberSort)?this.savedSorts()[this.sortKey(comment)]:null)||(comment?this.settings.commentSort:this.settings.defaultSort);if(sort==='native'||!sort)return;const url=RC.Adapter.sortUrl(sort,comment,this.settings.topRange);if(url&&url.href!==location.href)location.replace(url.href);
  }
  layout(){if(!this.canRun())return;const s=this.settings;this.applySiteColors();for(const n of document.querySelectorAll('#right-sidebar-container')){this.attr(n,'data-rc-sidebar-hidden',s.right?null:'1');if(n.parentElement?.matches('.main-container'))this.attr(n.parentElement,'data-rc-fill',s.right?null:'1');}this.sidebarHandle();
    const header=document.querySelector('header');const top=header?Math.max(0,Math.min(160,header.getBoundingClientRect().bottom)):0;if(this.bar)this.bar.style.setProperty('--rc-sticky-top',top+'px');
    if(s.scrollTop){if(!this.topButton){this.topButton=RC.button('Top',()=>scrollTo({top:0,behavior:'instant'}));this.topButton.className='rc-back-top';this.topButton.dataset.rcOwned='back-top';this.topButton.setAttribute('aria-label','Back to Top');document.body.append(this.topButton);}this.topButton.hidden=scrollY<300;}else{this.topButton?.remove();this.topButton=null;}
    // Previous and next comment arrows follow the reader down a thread, stacked above Top.
    if(s.navButtons&&location.pathname.includes('/comments/')){if(!this.floatNav){this.floatNav=RC.el('div',{class:'rc-float-nav','data-rc-owned':'float-nav'});for(const [label,step] of [['Previous Comment',-1],['Next Comment',1]]){const b=RC.button('',()=>this.navigate(step));b.setAttribute('aria-label',label);b.title=label;b.dataset.rcIcon=step<0?'up':'down';b.append(RC.icon('chevron'));this.floatNav.append(b);}document.body.append(this.floatNav);}this.floatNav.hidden=scrollY<300;this.attr(this.floatNav,'data-rc-lone',s.scrollTop?null:'1');}else{this.floatNav?.remove();this.floatNav=null;}
    const main=document.querySelector('main');if(main){this.attr(main,'data-rc-layout',s.wide||s.feedWidth!==800||s.commentWidth!==800||s.offset?'1':null);const width=s.wide?Math.max(320,innerWidth-32):(location.pathname.includes('/comments/')?s.commentWidth:s.feedWidth);main.style.setProperty('--rc-width',width+'px');main.style.setProperty('--rc-offset',Math.max(-Math.max(0,(innerWidth-width-32)/2),Math.min(s.offset,Math.max(0,(innerWidth-width-32)/2)))+'px');}
    const groups=[['shreddit-community-highlights',s.highlights],['[data-testid="recommendations"]',s.recommendations],['[data-testid="related-posts"]',s.related],['shreddit-post-sticky-header',s.stickyBar]];
    for(const [query,hidden]of groups)for(const n of document.querySelectorAll(query))this.attr(n,'data-rc-secondary-hidden',hidden?'1':null);
    for(const n of document.querySelectorAll('[data-testid="profile-menu"]'))this.attr(n,'data-rc-profile-simple',s.simplifyProfile?'1':null);
  }
  // Site colors recolor Reddit through its own colour variables, which reach inside post components. Reddit redeclares
  // them on its theme containers, so the override covers those too. Brand, vote and status colours stay native.
  applySiteColors(){
    this.siteColors??=ExpSiteColors.createSiteColors({product:'thread',css:RC.siteColorCss});
    this.siteColors.apply(this.settings.siteColors);
  }
  // A handle on the right rail mirroring Reddit's left navigation collapse control; the choice persists.
  sidebarHandle(){
    const rail=document.querySelector('#right-sidebar-container'),width=document.documentElement.clientWidth;let shown=false;
    if(rail){
      if(this.settings.right){shown=getComputedStyle(rail).display!=='none';this.railProbe={rail,width,shown};}
      else if(this.railProbe&&this.railProbe.rail===rail&&this.railProbe.width===width)shown=this.railProbe.shown;
      else{rail.removeAttribute('data-rc-sidebar-hidden');shown=getComputedStyle(rail).display!=='none';rail.setAttribute('data-rc-sidebar-hidden','1');this.railProbe={rail,width,shown};}
    }else this.railProbe=null;
    if(!shown){this.railHandle?.remove();this.railHandle=null;return;}
    if(!this.railHandle){this.railHandle=RC.button('',()=>this.update({right:!this.settings.right}));this.railHandle.className='rc-rail-handle';this.railHandle.dataset.rcOwned='rail-handle';this.railHandle.append(RC.icon('chevron'));document.body.append(this.railHandle);}
    const open=this.settings.right,label=open?'Collapse Right Sidebar':'Expand Right Sidebar',handle=this.railHandle;
    if(handle.getAttribute('aria-label')!==label){handle.setAttribute('aria-label',label);handle.title=label;}
    if(handle.getAttribute('aria-expanded')!==String(open))handle.setAttribute('aria-expanded',String(open));
    if(handle.dataset.rcOpen!==(open?'1':'0'))handle.dataset.rcOpen=open?'1':'0';
    const header=Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom||0);
    const top=Math.round(header+16)+'px',left=Math.round(open?rail.getBoundingClientRect().left-16:width-40)+'px';
    if(handle.style.top!==top)handle.style.top=top;
    if(handle.style.left!==left)handle.style.left=left;
  }
  // Every comment Reddit has loaded. scan() keeps records only of those near the screen.
  loadedComments(){return RC.Adapter.nodes(document,'shreddit-comment').slice(0,2000).map(node=>this.items.get(node)?.item||RC.Adapter.item(node)).filter(item=>item.id);}
  loadedComment(id){return id?this.loadedComments().find(item=>item.id===id):undefined;}
  readingTop(){return (this.bar?.getBoundingClientRect().bottom||document.querySelector('header')?.getBoundingClientRect().bottom||0)+8;}
  navigate(direction){let list=location.pathname.includes('/comments/')?this.loadedComments().filter(i=>i.node.getClientRects().length):[...this.items.values()].map(r=>r.item).filter(i=>i.node.isConnected);list=list.filter(i=>!i.node.hasAttribute('data-rc-treatment'));const from=list.find(i=>i.id===this.selected&&RC.Adapter.visible(i.node));list=list.filter(i=>this.scope==='all'||this.scope==='roots'&&i.depth===0||this.scope==='op'&&i.op||this.scope==='moderator'&&i.mod||this.scope==='tagged'&&this.people[i.author.toLowerCase()]?.tag||this.scope==='unread'&&!this.currentRead?.has(i.id)||this.scope==='new'&&this.isNew(i));const current=list.findIndex(i=>i.id===this.selected&&RC.Adapter.visible(i.node));let next=current+direction;if(current<0){const top=from?from.node.getBoundingClientRect().top+(direction>0?1:0):this.readingTop(),below=list.findIndex(i=>i.node.getBoundingClientRect().top>=top);next=direction>0?below:(below<0?list.length:below)-1;if(direction>0&&below<0)next=from?NaN:list.length-1;else if(from&&next<0)next=NaN;}next=Math.max(0,Math.min(list.length-1,next));if(list[next])this.focusItem(list[next]);else this.notify('No matching loaded content. Unloaded comments have not been searched.');}
  focusItem(item){for(const n of document.querySelectorAll('[data-rc-selected]'))n.removeAttribute('data-rc-selected');this.selected=item.id;item.node.setAttribute('data-rc-selected','1');if(!item.node.hasAttribute('tabindex')){item.node.tabIndex=-1;item.node.dataset.rcTabindex='1';}item.node.scrollIntoView({block:'center',behavior:'instant'});item.node.focus({preventScroll:true});}
  onKey(e){if(!e.isTrusted||!this.canRun()||!this.settings.keyboard||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||this.overlay)return;const path=e.composedPath();if(path.some(n=>n?.matches?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],dialog,[role="dialog"],[role="menu"]')||n?.id==='exp-thread-root'))return;if(document.querySelector('dialog[open],[aria-modal="true"]'))return;const action=Object.entries(this.settings.keys).find(([,key])=>key&&key===e.key.toLowerCase())?.[0];if(!action)return;e.preventDefault();if(action==='next'||action==='previous')return this.navigate(action==='next'?1:-1);const item=[...this.items.values()].find(r=>r.item.id===this.selected)?.item;if(!item)return;if(action==='open'&&item.url){if(item.kind==='post')this.markPostRead(item);this.captureFeedAnchor();this.saveFeedPosition();location.assign(item.url);}else if(action==='hide'){this.manual.set(item.id,'hide');this.schedule();}else if(action==='collapse'){this.collapsed.add(item.id);this.saveCollapse(item.id,true);this.schedule();}else if(['save','upvote','downvote'].includes(action))this.native(item,action);}
  onClick(e){if(!this.canRun()||e.defaultPrevented)return;this.pendingFeedRestore=null;const anchor=e.composedPath().find(n=>n?.localName==='a');if(!anchor||RC.Adapter.owned(anchor))return;const u=RC.Adapter.link(anchor.getAttribute('href'));if(!u)return;const comment=u.pathname.includes('/comments/');if(comment){const post=anchor.closest('shreddit-post'),record=post&&this.items.get(post);if(record){this.captureFeedAnchor();this.saveFeedPosition();this.markPostRead(record.item);}}const sort=comment?u.searchParams.get('sort'):u.pathname.match(/\/(best|hot|new|top|rising)\/?$/)?.[1];if(sort&&this.verified&&(comment?this.settings.rememberCommentSort:this.settings.rememberSort)&&RC.Adapter.sortsThisPage(u,comment)){const sorts=this.savedSorts();delete sorts[this.sortKey(comment)];this.store.set('sorts',{...Object.fromEntries(Object.entries(sorts).slice(-99)),[this.sortKey(comment)]:sort});}}
  // Choosing to hide read posts hides all of them, also those that scrolling just marked.
  update(patch){if('hideReadPosts' in patch)this.scrolledIn=null;this.settings=RC.Model.settings({...this.settings,...patch});this.store.set('settings',this.settings);this.history=RC.Model.prune(this.savedHistory(),this.settings.historyCapacity,this.settings.retentionDays);if(this.verified)this.store.set('history',this.history);this.epoch++;this.barState='';this.closeOverlay();this.regex.dispose();this.regexCache?.clear();this.schedule();this.ui?.refresh();}
  // What a form starts with, or null when it can't be read: the form would show nothing, and later save that over what is there.
  forForm(name,read){if(this.store.unread.size)this.refreshSettings();const found=read(),lost=this.store.lost(name);if(lost)this.notify(lost);return lost?null:found;}
  editPerson(item){if(!this.verified)return this.notify('Personal records are paused until the native account or logged-out state is identifiable.');if(!RC.Model.validUser(item.author))return;const p=this.forForm('people',()=>this.store.person(item.author));if(!p)return;const panel=RC.el('div');const fields={};for(const [key,title,max]of [['tag','Local Tag',40],['nickname','Nickname',40],['note','Private Note',4000]]){const input=RC.el(key==='note'?'textarea':'input',{maxlength:String(max),value:p[key]||'','aria-label':title});fields[key]=input;const label=RC.el('label',{},title);label.append(input);panel.append(label);}const ignore=RC.switch('Ignore Locally',p.ignore,v=>p.ignore=v);panel.append(ignore);const done=()=>{this.people=this.store.people();this.closeOverlay();this.schedule();this.ui?.refresh();};const original=JSON.stringify([p.tag||'',p.nickname||'',p.note||'',!!p.ignore]),save=()=>{if(this.store.setPerson(item.author,{...p,...Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,n.value]))}))done();else this.notify(this.store.error);};panel.append(RC.button('Save Local Record',save));panel.append(RC.button('Remove Record',()=>{if(this.store.setPerson(item.author,{}))done();else this.notify(this.store.error);}));this.popover('Local record · '+item.author,panel);this.overlay.outside=()=>{if(JSON.stringify([fields.tag.value,fields.nickname.value,fields.note.value,!!p.ignore])===original)this.closeOverlay();else save();};}
  parent(item,focus=false){const parent=this.loadedComment(item.parent);const content=RC.el('div');content.append(RC.el('p',{},parent?parent.text:'Parent is removed, unavailable or not loaded.'));if(parent?.url||item.url)content.append(RC.el('a',{href:parent?.url||item.url},'Open Native Context'));this.popover('Parent Context',content,focus);}
  // Panels open like Reddit's own menus: attached under the control that opened them (the actions icon for a menu item) and scrolling with it.
  // Without a visible opener (the gem menu) the panel keeps its fixed corner.
  // A reading panel stays on the screen while the page scrolls, so its results can be stepped through.
  anchorPopover(panel,from,stay){
    const origin=from?.closest?.('.rc-tools[data-rc-header-actions]')?.querySelector('summary')||from,r=origin&&origin!==document.body&&origin.getClientRects?.().length?origin.getBoundingClientRect():null;
    if(!r||!r.width)return;
    panel.dataset.rcAnchored=stay?'stay':'1';
    const vw=document.documentElement.clientWidth,w=panel.offsetWidth,h=panel.offsetHeight,below=r.bottom+8,above=r.top-8-h;
    if(stay){
      // Measured from the window's edges, so the panel still fits after an iPad is turned.
      const room=innerHeight-12-below,over=r.top-20,up=h>room&&over>room,limit=Math.round(up?over:Math.max(room,240)),height=Math.min(h,limit);
      const left=Math.round(Math.max(12,Math.min(r.left+r.width/2>vw/2?r.right-w:r.left,vw-w-12))),top=Math.round(up?r.top-8-height:Math.min(below,innerHeight-12-height));
      panel.style.left=`min(${left}px,calc(100vw - ${w+12}px))`;panel.style.top=`min(${top}px,calc(100dvh - 252px))`;panel.style.maxHeight=`max(240px,min(${limit}px,calc(100dvh - ${top+12}px)))`;return;
    }
    panel.style.left=Math.round(Math.max(12,Math.min(r.left+r.width/2>vw/2?r.right-w:r.left,vw-w-12))+scrollX)+'px';panel.style.top=Math.round(Math.max(12,below+h<=innerHeight-12||above<12?below:above)+scrollY)+'px';
  }
  popover(title,content,focus=true,stay=false){let from=document.activeElement;const menu=from?.closest?.('.rc-tools[data-rc-header-actions] details');if(menu?.open){from=menu.querySelector('summary');menu.open=false;}this.closeOverlay();this.suspendHeaderMenus();const panel=RC.el('section',{'data-rc-owned':'popover',class:'rc-popover',role:'region','aria-label':title});const close=RC.button('Close',()=>this.closeOverlay());panel.append(RC.el('h2',{},title),close,content);document.body.append(panel);this.anchorPopover(panel,from,stay);const key=e=>{if(e.isTrusted&&e.key==='Escape'){e.stopPropagation();this.closeOverlay();}};document.addEventListener('keydown',key,true);
    // A press outside the panel behaves like Reddit's menus: a form saves through its own handler, an untouched panel closes,
    // and a panel holding unsaved typing with no handler stays open.
    let dirty=false;panel.addEventListener('input',()=>{dirty=true;});
    const overlay={node:panel,from,outside:undefined,cleanup:()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('pointerdown',press,true);}};
    const press=e=>{if(!e.isTrusted||this.overlay!==overlay)return;const path=e.composedPath();if(path.includes(panel)||path.some(n=>n?.id==='exp-thread-root'||n?.dataset?.rcOwned==='media'))return;if(overlay.outside===null)return;if(overlay.outside)overlay.outside();else if(!dirty)this.closeOverlay();};
    document.addEventListener('pointerdown',press,true);this.overlay=overlay;if(focus)close.focus();}
  // The viewer shows what Reddit's own page already holds: images, Reddit-hosted video and GIF files, and embeds from providers Reddit itself frames.
  media(item){
    const media=RC.Adapter.media(item);if(!media.length)return this.notify('Native media unavailable or gated. Reveal it using Reddit’s controls.');
    const from=document.activeElement;this.closeOverlay();this.suspendHeaderMenus();
    const overlay=RC.el('div',{'data-rc-owned':'media',class:'rc-media',role:'dialog','aria-modal':'true','aria-label':'Post Media'});
    const box=RC.el('div',{class:'rc-media-box'}),toolbar=RC.el('div',{class:'rc-media-toolbar'}),stage=RC.el('div',{class:'rc-media-stage'}),count=RC.el('span');
    let index=0,zoom=1,shown=-1,node=null;
    const fail=()=>this.notify('Media could not load. Close or try the native post.');
    const clear=()=>{if(node?.localName==='video'){node.pause();node.removeAttribute('src');node.load();}else node?.removeAttribute('src');node?.remove();node=null;};
    const warm=i=>{const m=media[(i+media.length)%media.length];if(m&&(m.kind||'image')==='image')this.preloadImage(m);};
    const paint=()=>{
      const m=media[index],kind=m.kind||'image';
      if(shown!==index){
        shown=index;clear();
        if(kind==='video'){node=RC.el('video',{controls:'',playsinline:'',preload:'auto'});if(m.loop){node.loop=true;node.muted=true;}if(m.poster)node.poster=m.poster;node.autoplay=true;node.addEventListener('error',fail);node.src=m.src;}
        else if(kind==='embed'){node=RC.el('iframe',{title:m.alt,allow:'autoplay; fullscreen; picture-in-picture; encrypted-media',allowfullscreen:'',referrerpolicy:'strict-origin-when-cross-origin'});node.src=m.src;}
        else{const img=node=RC.el('img');if(m.offsite)img.referrerPolicy='no-referrer';img.addEventListener('error',fail);if(m.low&&m.low!==m.src&&!m.ready){img.src=m.low;const full=new Image();full.src=m.src;const swap=()=>{if(this.overlay?.node===overlay&&node===img)img.src=m.src;};full.decode().then(swap,swap);}else img.src=m.src;if(media.length>1){warm(index+1);warm(index-1);}}
        stage.append(node);
      }
      if(kind==='image'){node.alt=m.alt;node.style.maxWidth=zoom===1?'100%':'none';node.style.maxHeight=zoom===1?'calc(100dvh - 150px)':'none';node.style.width=zoom===1?'auto':(Math.max(1,node.naturalWidth||800)*zoom)+'px';}
      swipeable();zoomIn.hidden=fit.hidden=kind!=='image';previous.hidden=next.hidden=media.length<2;
      count.textContent=(media.length>1?(index+1)+'/'+media.length:'')+(kind==='image'?(media.length>1?' · ':'')+Math.round(zoom*100)+'%':'');
    };
    const move=d=>{if(media.length<2)return;index=(index+d+media.length)%media.length;zoom=1;paint();};
    // A sideways swipe with one finger turns the page of a gallery. Zoomed in, by button or by pinching, the finger moves the picture instead.
    let swipe=null;const swipes=()=>media.length>1&&zoom===1&&(media[index].kind||'image')==='image'&&!((window.visualViewport?.scale||1)>1.01),swipeable=()=>this.attr(overlay,'data-rc-swipe',swipes()?'1':null);
    window.visualViewport?.addEventListener('resize',swipeable);
    overlay.addEventListener('touchstart',e=>{const t=e.touches[0];swipe=e.touches.length===1&&swipes()&&!e.target.closest?.('.rc-media-toolbar')?{x:t.clientX,y:t.clientY}:null;},{passive:true});
    overlay.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
    overlay.addEventListener('touchend',e=>{const from=swipe,t=e.changedTouches[0];swipe=null;if(!from||e.touches.length||!swipes())return;const x=t.clientX-from.x,y=t.clientY-from.y;if(Math.abs(x)>=48&&Math.abs(x)>Math.abs(y)*1.5)move(x<0?1:-1);},{passive:true});
    const previous=RC.button('Previous',()=>move(-1)),next=RC.button('Next',()=>move(1)),zoomIn=RC.button('Zoom in',()=>{zoom=Math.min(4,zoom+.5);paint();}),fit=RC.button('Fit',()=>{zoom=1;paint();});
    toolbar.append(RC.button('Close',()=>this.closeOverlay()),previous,next,zoomIn,fit,count);box.append(toolbar,stage);overlay.append(box);document.body.append(overlay);paint();
    const inert=[...document.body.children,...document.querySelectorAll('[data-exp-product-launcher]')].filter(n=>n!==overlay&&!n.inert);inert.forEach(n=>n.inert=true);
    // The suite launcher floats above everything; it steps aside while the viewer is open.
    const core=document.getElementById('exp-thread-root'),coreVisibility=core?.style.visibility;if(core)core.style.visibility='hidden';
    const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeOverlay();}else if(e.key==='ArrowRight'&&media.length>1){e.preventDefault();move(1);}else if(e.key==='ArrowLeft'&&media.length>1){e.preventDefault();move(-1);}else if(e.key==='Tab'&&node?.localName==='img'){const buttons=[...toolbar.querySelectorAll('button:not([hidden])')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
    document.addEventListener('keydown',key,true);
    overlay.addEventListener('click',e=>{if(e.target!==overlay)return;if(this.settings.backgroundNav&&(e.clientX<innerWidth*.22||e.clientX>innerWidth*.78))move(e.clientX<innerWidth*.22?-1:1);else if(this.settings.backgroundClose)this.closeOverlay();});
    this.overlay={node:overlay,from,cleanup:()=>{document.removeEventListener('keydown',key,true);window.visualViewport?.removeEventListener('resize',swipeable);clear();if(core)core.style.visibility=coreVisibility||'';inert.forEach(n=>{if(n.isConnected)n.inert=false;});}};toolbar.querySelector('button').focus();
  }
  // Full-size images of posts near the screen are fetched ahead, two at a time and at most 60 per page, so the viewer opens sharp.
  preloadImage(m){if(!m||m.offsite||m.ready||m.loading||(m.kind||'image')!=='image')return;m.loading=true;const im=new Image();im.decoding='async';try{im.fetchPriority='low';}catch{}const done=ok=>{m.loading=false;if(ok)m.ready=true;this.preloading=Math.max(0,(this.preloading||0)-1);this.pumpPreload();};im.onload=()=>done(true);im.onerror=()=>done(false);this.preloading=(this.preloading||0)+1;im.src=m.src;}
  pumpPreload(){while((this.preloading||0)<2&&this.preloadQueue?.length){const m=this.preloadQueue.shift();if(!m.ready&&!m.loading)this.preloadImage(m);}}
  watchPreload(record){
    if(!this.settings.inlineMedia||record.item.kind!=='post'||record.preloadWatched)return;record.preloadWatched=true;
    this.preloadQueue??=[];this.preloadCount??=0;
    this.preloadObserver??=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;this.preloadObserver.unobserve(e.target);const r=this.items.get(e.target);if(!r||!this.canRun()||this.preloadCount>=60)continue;const m=RC.Adapter.media(r.item)[0];if(m&&!m.offsite&&(m.kind||'image')==='image'&&m.low!==m.src&&!m.ready&&!m.loading&&!this.preloadQueue.includes(m)){this.preloadCount++;this.preloadQueue.push(m);}}this.pumpPreload();},{rootMargin:'400px 0px'});
    this.preloadObserver.observe(record.item.node);
  }
  // A comment written after the previous visit to this thread, and not read then, is new.
  isNew(item){const v=this.previousVisit;return !!(this.settings.trackRead&&this.verified&&v&&item.kind==='comment'&&item.created>v.at&&!v.read?.includes(item.id));}
  // The marker goes on the comment's own text block; nested replies sit inside the same element and must not inherit it.
  markNew(item){
    const node=item.node,on=this.isNew(item);this.newBodies??=new WeakMap();let body=this.newBodies.get(node);
    this.attr(node,'data-rc-new',on?'1':null);
    if(on&&!body?.isConnected){body=[...node.querySelectorAll('[slot="comment"]')].find(n=>n.closest('shreddit-comment')===node);if(body)this.newBodies.set(node,body);}
    if(body)this.attr(body,'data-rc-new-body',on?'1':null);if(!on)this.newBodies.delete(node);
  }
  // The local tag and nickname sit beside the author's name on the page, where Reddit puts its own flair.
  personChip(item){
    this.chips??=new WeakMap();const node=item.node,p=this.verified?this.people[String(item.author).toLowerCase()]:null;
    const text=p?[p.tag,this.settings.nicknameMode!=='profile'&&p.nickname?p.nickname.slice(0,this.settings.nicknameMax):''].filter(Boolean).join(' · '):'';
    let chip=this.chips.get(node);
    if(!text){chip?.remove();this.chips.delete(node);return;}
    const anchor=[...node.querySelectorAll('a[href*="/user/"]')].find(a=>!RC.Adapter.owned(a)&&a.closest('shreddit-post,shreddit-comment')===node&&a.closest('[slot="commentMeta"],[slot="authorName"],[slot="credit-bar"]')&&a.textContent.trim());
    if(!anchor){chip?.remove();this.chips.delete(node);return;}
    if(!chip){chip=RC.el('span',{class:'rc-person','data-rc-owned':'person'});this.chips.set(node,chip);}
    if(chip.textContent!==text)chip.textContent=text;const host=anchor.closest('faceplate-tracker')||anchor;if(chip.previousElementSibling!==host)host.after(chip);
  }
  closeOverlay(){if(!this.overlay)return;const {node,from,cleanup}=this.overlay;this.overlay=null;cleanup();node.remove();if(this.canRun()&&this.settings?.trackRead){for(const item of this.items.keys()){this.readObserver.unobserve(item);this.readObserver.observe(item);}}for(const record of this.menuRecords())this.positionHeaderMenu(record);if(from?.isConnected){this.suppressContext=true;from.focus({preventScroll:true});this.suppressContext=false;}}
  pruneTransient(){const ids=new Set([...this.items.values()].map(r=>r.item.id));for(const set of [this.revealed,this.collapsed])if(set.size>500)for(const id of set)if(!ids.has(id)&&!ids.has(id.replace(/^collapse:/,'')))set.delete(id);if(this.manual.size>500)for(const id of this.manual.keys())if(!ids.has(id))this.manual.delete(id);}
  // With Remember Community View on, a view chosen in a community is kept for it alone; anywhere else it is the default.
  viewCommunity(){return this.settings.rememberView&&this.verified?this.community():'';}
  savedViews(){const raw=this.store.get('views',{});return RC.Model.plain(raw)?Object.fromEntries(Object.entries(raw).filter(([,view])=>RC.Model.views.includes(view)).slice(-100)):{};}
  view(){const name=this.viewCommunity(),views=name?this.savedViews():{};return Object.hasOwn(views,name)?views[name]:this.settings.defaultView;}
  chooseView(view){
    try{sessionStorage.removeItem('rc-layout-attempt');}catch{}
    const name=this.viewCommunity();if(!name)return this.update({defaultView:view});
    const views=this.savedViews();delete views[name];this.store.set('views',{...Object.fromEntries(Object.entries(views).slice(-99)),[name]:view});this.schedule();this.ui?.refresh();
  }
  contentView(){
    const view=this.view();
    const grids=new Set();
    for(const record of this.items.values()){
      const {item}=record;
      if(item.kind==='comment'){this.compactTools(record,'compact');this.discussionToolsLayout(record);continue;}
      if(location.pathname.includes('/comments/')){this.compactTools(record,'compact');const slot=this.nativeToolsLayout(record);if(record.tools&&(record.tools.getAttribute('slot')||'')!==slot){if(slot)record.tools.setAttribute('slot',slot);else record.tools.removeAttribute('slot');}continue;}
      if(item.kind!=='post')continue;
      if(view==='native')this.restoreView(record);else{if(record.nativeViewApplied===undefined)record.nativeView=item.node.getAttribute('view-type');else if(item.node.getAttribute('view-type')!==record.nativeViewApplied)record.nativeView=item.node.getAttribute('view-type');const type=item.node.querySelector(':scope > [slot="expando-content"]')?'compactView':item.node.querySelector(':scope > [slot="post-media-container"]')?'cardView':['compactView','cardView'].includes(record.nativeView)?record.nativeView:['cards','grid'].includes(view)?'cardView':'compactView';this.attr(item.node,'view-type',type);record.nativeViewApplied=type;}
      this.attr(item.node,'data-rc-view',view==='native'?null:view);
      this.compactTools(record,view);this.watchPreload(record);
      this.compactMedia(record,view);
      this.nativeMediaLayout(record,view);
      if(view==='grid'){
        let parent=item.node.parentElement;
        for(let depth=0;parent&&depth<5;depth++,parent=parent.parentElement){const posts=parent.querySelectorAll('shreddit-post');if(posts.length>1&&posts.length<1000){grids.add(parent);break;}}
      }
    }
    this.adView(location.pathname.includes('/comments/')?'native':view);this.gridLayout(grids);this.nativeLayout(view);
    // A chosen view settles in with a short fade from an already-visible feed; input is never blocked and a newer choice restarts it.
    if(this.viewFade){this.viewFade=false;const feed=document.querySelector('main shreddit-feed');if(feed&&typeof feed.animate==='function'&&!this.settings.reduceMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){this.viewFadeAnimation?.cancel();this.viewFadeAnimation=feed.animate([{opacity:.35},{opacity:1}],{duration:180,easing:'cubic-bezier(.16,1,.3,1)'});}}
  }
  // Cards and Grid need Reddit's card markup (full media), Compact Cards its compact markup. Reddit's own View menu link switches
  // the feed with one reload. A page that already asked for the wanted layout and still got the other is left alone, so it never loops.
  // Reddit keeps one layout for the whole account: the one it had before a community's view changed it returns where the view is Native.
  nativeLayout(view){
    const menu=document.querySelector('shreddit-sort-dropdown[sort-event="layout-view-change"]'),current=menu?.querySelector('data:has(li[rpl-selected])')?.getAttribute('value');
    if(!current||location.pathname.includes('/comments/'))return;
    const before=this.store.get('redditLayout',''),wanted=view==='native'?['cardView','compactView'].find(v=>v===before):view==='compact'?'compactView':'cardView';if(!wanted||this.layoutPending===wanted)return;
    // Decided once for each page, so an attempt that worked may be forgotten: another tab can change the account's layout later.
    if(current===wanted){this.layoutPending=wanted;if(view==='native')this.store.remove('redditLayout');if(this.account!=='guest')try{if(sessionStorage.getItem('rc-layout-attempt')===wanted)sessionStorage.removeItem('rc-layout-attempt');}catch{}return;}
    if(new URLSearchParams(location.search).get('feedViewType')===wanted)return;
    // Signed-out menus hold links; signed-in menus hold plain rows that Reddit switches on click. One attempt per tab and layout,
    // so a click that changes nothing is not repeated after a reload.
    const option=menu.querySelector('data[value="'+wanted+'"]'),target=option?.querySelector('a[href]')||option?.querySelector('li > div')||option?.querySelector('li');if(!target)return;
    try{if(sessionStorage.getItem('rc-layout-attempt')===wanted)return;sessionStorage.setItem('rc-layout-attempt',wanted);}catch{}
    if(view!=='native'&&!before&&this.settings.rememberView&&this.verified)this.store.set('redditLayout',current);
    this.layoutPending=wanted;target.click();
  }
  // A choice in Reddit's View menu carries over: Compact leads to Compact Cards, Card turns Compact Cards into Cards; Grid stays Grid on Card.
  followNativeLayout(e){
    if(!this.canRun()||!e.isTrusted)return;const wanted=e.composedPath().find(n=>n?.localName==='data'&&n.closest?.('shreddit-sort-dropdown[sort-event="layout-view-change"]'))?.getAttribute('value');try{sessionStorage.removeItem('rc-layout-attempt');}catch{}
    const view=this.view();if(!wanted)return;if(view==='native')return this.store.remove('redditLayout');
    const next=wanted==='compactView'?'compact':view==='compact'?'cards':view;this.layoutPending=wanted;if(next!==view)this.chooseView(next);
  }
  // Ads keep native markup; only Reddit's own view-type and the shared card frame follow the chosen view.
  adView(view){
    this.adViews??=new Map();const ads=view==='native'?[]:[...document.querySelectorAll('main shreddit-ad-post')].slice(0,100),type=view==='compact'?'compactView':'cardView';
    for(const [ad,{native,applied}] of this.adViews)if(!ads.includes(ad)){if(ad.getAttribute('view-type')===applied)native===null?ad.removeAttribute('view-type'):ad.setAttribute('view-type',native);ad.removeAttribute('data-rc-view');this.adViews.delete(ad);}
    for(const ad of ads){const state=this.adViews.get(ad)||{native:ad.getAttribute('view-type')};state.applied=type;this.adViews.set(ad,state);this.attr(ad,'view-type',type);this.attr(ad,'data-rc-view',view);}
  }
  // Masonry packing: every visible feed child is one cell spanning its own height in 4px rows, so no row waits for its tallest card.
  // Empty native nodes (loaders, partials) sit at the grid's end, where their visibility still requests the next page.
  gridLayout(grids){
    this.gridCells??=new Set();this.gridContainers??=new Set();const cells=new Set(),aux=new Set();
    this.gridObserver??=new ResizeObserver(entries=>{for(const e of entries){const n=e.target;if(!n.hasAttribute('data-rc-view-wrapper'))continue;const h=e.borderBoxSize?.[0]?.blockSize??n.offsetHeight;n.style.setProperty('--rc-grid-span',String(Math.max(1,Math.ceil((h+12)/4))));}});
    for(const grid of grids)for(const n of grid.children){if(n.matches('hr,script,style,template'))continue;(n.matches('shreddit-post,shreddit-ad-post')||n.querySelector('shreddit-post,shreddit-ad-post')||n.offsetHeight>0?cells:aux).add(n);}
    for(const n of this.gridContainers)if(!grids.has(n))n.removeAttribute('data-rc-view-container');
    for(const n of this.gridCells)if(!cells.has(n)){this.gridObserver.unobserve(n);n.removeAttribute('data-rc-view-wrapper');n.style.removeProperty('--rc-grid-span');}
    for(const n of document.querySelectorAll('[data-rc-view-aux]'))if(!aux.has(n))n.removeAttribute('data-rc-view-aux');
    for(const n of grids)this.attr(n,'data-rc-view-container','grid');
    for(const n of aux)this.attr(n,'data-rc-view-aux','1');
    for(const n of cells)if(!this.gridCells.has(n)){this.attr(n,'data-rc-view-wrapper','1');this.gridObserver.observe(n);}
    this.gridCells=cells;this.gridContainers=grids;
  }
  guardToolEvents(bar){
    for(const type of ['pointerdown','pointerup','touchstart','touchend','keydown','keyup'])bar.addEventListener(type,e=>e.stopPropagation(),{passive:true});
    for(const type of ['auxclick','dblclick'])bar.addEventListener(type,e=>{e.stopPropagation();e.preventDefault();});
    bar.addEventListener('click',e=>{const summary=e.composedPath().find(n=>n?.localName==='summary'&&n.parentElement?.classList.contains('rc-compact-actions'));e.stopPropagation();e.preventDefault();if(summary)summary.parentElement.open=!summary.parentElement.open;});
  }
  pauseMedia(root){
    const walk=(node,depth)=>{for(const media of node.querySelectorAll('video,audio'))media.pause();if(depth<4)for(const host of [...node.querySelectorAll('*')].slice(0,800))if(host.shadowRoot)walk(host.shadowRoot,depth+1);};
    if(root)walk(root,0);
  }
  compactMedia(record,view){
    const post=record.item.node,full=post.querySelector(':scope > [slot="post-media-container"]:not([data-rc-owned])');
    const nativeThumb=post.querySelector(':scope > [slot="thumbnail"]:not([data-rc-owned])');
    const root=post.shadowRoot,supported=!root||root.querySelector('slot[name="thumbnail"]')&&(!nativeThumb||root.querySelector('slot[name="desktop-cta-row"],slot:not([name]),slot[name=""]'));
    const blocked=post.hasAttribute('data-rc-treatment')||post.hasAttribute('data-rc-collapsed')||record.item.covered;
    const eligible=view==='compact'&&full&&supported&&!full.hidden&&!full.classList.contains('hidden')&&!blocked;
    this.attr(post,'data-rc-compact-flat',view==='compact'&&!post.shadowRoot?'1':null);
    this.attr(post,'data-rc-compact-has-thumb',view==='compact'&&(nativeThumb||eligible)?'1':null);
    if(!eligible){if(record.compactMediaOpen&&(blocked||full?.hidden||full?.classList.contains('hidden')))this.pauseMedia(record.compactFull);record.compactPreview?.remove();delete record.compactPreview;delete record.compactFull;delete record.compactMediaOpen;this.attr(post,'data-rc-compact-preview',null);this.attr(post,'data-rc-compact-media-open',null);return;}
    record.compactFull=full;
    if(record.compactPreview&&(!record.compactPreview.isConnected||!post.contains(record.compactPreview))){record.compactPreview.remove();delete record.compactPreview;}
    if(!record.compactPreview){
      const button=RC.button('',()=>{record.compactMediaOpen=!record.compactMediaOpen;if(!record.compactMediaOpen)this.pauseMedia(record.compactFull);this.compactMedia(record,this.view());});
      button.dataset.rcOwned='compact-preview';this.guardToolEvents(button);button.append(RC.el('span'));record.compactPreview=button;
    }
    const button=record.compactPreview,parent=nativeThumb&&record.tools?(record.tools.querySelector('.rc-action-items')||record.tools):post;
    button.className=nativeThumb?'rc-compact-media-toggle':'rc-compact-preview';
    if(root&&!nativeThumb)button.slot='thumbnail';else button.removeAttribute('slot');
    if(button.parentElement!==parent){if(parent===post)post.prepend(button);else parent.append(button);}
    // Native preview renditions suit a 104px thumbnail; lazy loading never starts inside the slotted button.
    const preview=!nativeThumb&&[...full.querySelectorAll('img')].filter(n=>!n.closest('[slot="blurred"]')).map(n=>n.getAttribute('src')||'').find(src=>src.startsWith('https://preview.redd.it/')||src.startsWith('https://external-preview.redd.it/'));
    const first=RC.Adapter.media(record.item)[0],image=!nativeThumb&&(preview?{src:preview}:first&&!first.offsite?first:null);let img=button.querySelector('img');
    if(image){if(!img){img=RC.el('img',{alt:'',decoding:'async'});button.prepend(img);}if(img.getAttribute('src')!==image.src)img.src=image.src;}else img?.remove();
    const open=!!record.compactMediaOpen,label=open?'Close Media':'Open Media';button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',label);button.querySelector('span').textContent=label;
    if(!open)this.pauseMedia(record.compactFull);
    this.attr(post,'data-rc-compact-media-open',open?'1':null);this.attr(post,'data-rc-compact-preview',button.isConnected&&post.contains(button)?'1':null);
  }
  compactTools(record,view){
    const bar=record.tools;if(!bar)return;
    const previous=bar.querySelector(':scope > details.rc-compact-actions');
    // Every view and pointer uses the one footer icon; only treated or collapsed items keep their recovery buttons expanded.
    const compact=!record.item.node.hasAttribute('data-rc-treatment')&&!record.item.node.hasAttribute('data-rc-collapsed');
    this.attr(bar,'data-rc-feed-actions','1');
    if(compact&&!previous){
      const details=RC.el('details',{class:'rc-compact-actions'}),summary=RC.el('summary',{},'Thread Actions'),actions=RC.el('div',{class:'rc-action-items'});
      const focused=bar.contains(document.activeElement)?document.activeElement:null;
      actions.append(...bar.childNodes);details.append(summary,actions);details.open=!!record.compactActionsOpen||!!focused;
      details.addEventListener('toggle',()=>{record.compactActionsOpen=details.open;this.positionHeaderMenu(record);});bar.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar.hasAttribute('data-rc-header-actions')){e.preventDefault();details.open=false;this.positionHeaderMenu(record);summary.focus({preventScroll:true});}});bar.append(details);if(record.compactSummaryFocus){summary.focus({preventScroll:true});delete record.compactSummaryFocus;}else if(focused)focused.focus({preventScroll:true});
    }else if(!compact&&previous){
      const focused=previous.contains(document.activeElement)?document.activeElement:null;
      bar.append(...previous.querySelector('.rc-action-items').childNodes);previous.remove();
      if(focused?.localName==='summary')bar.querySelector('button')?.focus({preventScroll:true});else focused?.focus({preventScroll:true});
    }
  }
  clearToolsLayout(record){const label=record.tools?.querySelector('summary');if(label?.querySelector('svg'))label.textContent='Thread Actions';record.actionsSlot?.remove();record.actionsStyle?.remove();record.actionsRow?.removeAttribute('data-rc-header-row');if(record.headerContainer?.contains(record.tools))record.item.node.prepend(record.tools);record.headerContainer?.remove();record.tools?.removeAttribute('data-rc-header-actions');delete record.actionsSlot;delete record.actionsStyle;delete record.actionsRow;delete record.headerContainer;}
  discussionToolsLayout(record){
    const node=record.item.node,bar=record.tools,summary=bar?.querySelector('summary');
    if(!bar)return;
    const focused=!bar.isConnected&&bar.contains(record.discussionFocus)&&document.activeElement===document.body?record.discussionFocus:null;
    if(!bar.isConnected)delete record.discussionFocus;
    if(!summary){this.clearToolsLayout(record);if(bar.parentElement!==node)node.prepend(bar);return;}
    const row=[...node.querySelectorAll('[slot="actionRow"]')].find(n=>n.closest('shreddit-comment')===node);
    if(record.actionsRow!==row){this.clearToolsLayout(record);record.actionsRow=row;}
    if(row){row.dataset.rcHeaderRow='1';if(bar.parentElement!==row)row.append(bar);}else if(bar!==node.lastElementChild)node.append(bar);
    bar.dataset.rcHeaderActions='1';
    if(!summary.querySelector('svg'))summary.replaceChildren(RC.icon('sliders'),RC.el('span',{class:'rc-sr'},'Thread Actions'));
    summary.title='Thread Actions';
    this.positionHeaderMenu(record);
    if(focused)focused.focus({preventScroll:true});
  }
  nativeToolsLayout(record){
    const post=record.item.node,root=post.shadowRoot,bar=record.tools,summary=bar?.querySelector('summary');
    // Collapsed tools become the footer icon; recovery buttons of a treated post project above the post.
    if(!summary){
      if(record.actionsSlot?.dataset.rcRecovery&&record.actionsSlot.isConnected)return 'thread-feed-actions';
      this.clearToolsLayout(record);if(bar.parentElement!==post)post.prepend(bar);
      if(root){const projection=document.createElement('slot');projection.name='thread-feed-actions';projection.dataset.rcActionsSlot='1';projection.dataset.rcRecovery='1';root.prepend(projection);record.actionsSlot=projection;record.actionsRow=projection;return 'thread-feed-actions';}return '';
    }
    // A native-sized icon at the right end of the native footer action row. Compact cards have no action-row test id, so the row is also found by its share button.
    const actions=root?.querySelector('rpl-action-bar [data-testid="action-row"]')||root?.querySelector('div:has(>slot[name="share-button"])')||root?.querySelector('slot[name="overflow-menu-bar"]')?.parentElement||null;
    const row=actions&&([...actions.children].filter(n=>n.localName==='div').pop()||actions);
    if(record.actionsRow!==row||row&&(!row.isConnected||!record.actionsSlot?.isConnected)){
      this.clearToolsLayout(record);
      if(row){
        const projection=document.createElement('slot');projection.name='thread-feed-actions';projection.dataset.rcActionsSlot='1';row.append(projection);row.dataset.rcHeaderRow='1';
        // Grid footers fit the icon with a tighter native gap; crowded rows (repost, mod actions) wrap it right-aligned instead of clipping.
        // z-index 0 lifts the row over the full-post link but stays under Reddit's hover cards (fixed, z-index 1).
        const style=document.createElement('style');style.dataset.rcHeaderStyle='1';style.textContent='[data-rc-actions-slot]{display:flex;align-items:center;margin-inline-start:auto}[data-testid="action-row"]:has([data-rc-actions-slot]){flex-wrap:wrap!important;row-gap:4px}:host([data-rc-view="grid"]) [data-testid="action-row"]:has([data-rc-actions-slot]){column-gap:6px!important}[data-rc-header-row],div:has(>slot[name="overflow-menu-bar"]){position:relative;z-index:0}';root.append(style);
        record.actionsSlot=projection;record.actionsStyle=style;record.actionsRow=row;
      }
    }
    if(record.actionsSlot){if(bar.parentElement!==post)post.prepend(bar);}else if(bar!==post.lastElementChild){const focused=bar.contains(document.activeElement)?document.activeElement:null;post.append(bar);focused?.focus({preventScroll:true});}
    const native=actions&&[...actions.querySelectorAll('button,a[href]'),...[...actions.querySelectorAll('slot:not([data-rc-actions-slot])')].flatMap(slot=>slot.assignedElements({flatten:true}).flatMap(n=>[n,...n.querySelectorAll('*')]).filter(n=>n.matches('button,a[href]')&&!RC.Adapter.owned(n)))].find(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'),box=native?.getBoundingClientRect(),height=box?.height;
    bar.style.setProperty('--rc-native-action-size',(height>=20&&height<=48?height:32)+'px');
    const tone=native&&getComputedStyle(native).backgroundColor;if(tone&&!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(tone))bar.style.setProperty('--rc-native-action-bg',tone);
    bar.dataset.rcHeaderActions='1';
    if(!summary.querySelector('svg')){
      summary.replaceChildren(RC.icon('sliders'),RC.el('span',{class:'rc-sr'},'Thread Actions'));
    }
    summary.setAttribute('title','Thread Actions');
    this.positionHeaderMenu(record);return record.actionsSlot?'thread-feed-actions':'';
  }
  positionHeaderMenu(record){const bar=record.tools,details=bar?.querySelector('details'),panel=bar?.querySelector('.rc-action-items');if(!panel||!bar.hasAttribute('data-rc-header-actions'))return;if(!details.open||this.overlay){if(typeof panel.hidePopover==='function'&&panel.matches(':popover-open'))panel.hidePopover();return;}if(typeof panel.showPopover==='function'){panel.setAttribute('popover','manual');if(!panel.matches(':popover-open'))panel.showPopover();}const r=details.querySelector('summary').getBoundingClientRect(),width=Math.min(280,document.documentElement.clientWidth-24);panel.style.width=width+'px';const h=panel.getBoundingClientRect().height;panel.style.left=Math.max(12,Math.min(r.right-width,document.documentElement.clientWidth-width-12))+'px';const below=r.bottom+4,above=r.top-4-h;panel.style.top=(below+h<=innerHeight-12?below:above>=12?above:Math.max(12,innerHeight-h-12))+'px';}
  dismissHeaderMenus(e){if(this.overlay?.node.contains(e.target)||e.target.closest?.('[data-rc-owned="popover"],[data-rc-owned="media"]'))return;for(const record of this.menuRecords())if(record.tools?.hasAttribute('data-rc-header-actions')&&!record.tools.contains(e.target)){const details=record.tools.querySelector('details');if(details?.open){details.open=false;this.positionHeaderMenu(record);}}}
  menuRecords(){return this.barMenu?[...this.items.values(),this.barMenu]:[...this.items.values()];}
  suspendHeaderMenus(){for(const record of this.menuRecords()){const panel=record.tools?.querySelector('.rc-action-items');if(typeof panel?.hidePopover==='function'&&panel.matches(':popover-open'))panel.hidePopover();}}
  nativeMediaLayout(record,view){
    const post=record.item.node,root=post.shadowRoot;
    this.attr(post,'data-rc-compact-card-layout',view==='compact'&&root?.querySelector('slot[name="post-media-container"]')?'1':null);
    this.compactRow(record,view);
    const headerSlot=this.nativeToolsLayout(record),toolsSlot=record.actionsRow?headerSlot:(view!=='native'&&root?.querySelector('slot[name="desktop-cta-row"]')?'desktop-cta-row':'');
    this.attr(post,'data-rc-compact-native-layout',view==='compact'&&matchMedia('(pointer:coarse)').matches&&root?.querySelector('slot[name="expando-content"]')?'1':null);
    if(record.tools&&record.tools.getAttribute('slot')!==toolsSlot){if(toolsSlot)record.tools.setAttribute('slot',toolsSlot);else record.tools.removeAttribute('slot');}this.positionHeaderMenu(record);
    if(view==='native'||!root?.querySelector('slot[name="expando-content"],slot[name="desktop-cta-row"]')){record.mediaStyle?.remove();delete record.mediaStyle;return;}
    if(record.mediaStyle?.isConnected&&record.mediaStyle.getRootNode()===root)return;
    record.mediaStyle?.remove();const style=document.createElement('style');style.dataset.rcMediaLayout='1';
    // Leave the native thumbnail column intact. Only full media spans the post;
    // native hidden expandos, player nodes and handlers retain control of opening it.
    style.textContent=':host([data-rc-view="compact"][data-rc-compact-card-layout]) div:has(>div>slot[name="thumbnail"]){display:grid!important;grid-template-columns:104px minmax(0,1fr)!important;grid-template-rows:auto auto auto auto!important;gap:2px 8px}:host([data-rc-view="compact"][data-rc-compact-card-layout]) div:has(>slot[name="thumbnail"]){grid-column:1!important;grid-row:1/4!important;margin:0!important;width:104px}:host([data-rc-view="compact"][data-rc-compact-card-layout]) div:has(>div>slot[name="credit-bar"]){grid-column:2!important;grid-row:1/3!important;margin:0!important}:host([data-rc-view="compact"]) h2:has(>slot[name="title"]){font-size:16px!important;line-height:20px!important;margin:0!important;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}:host([data-rc-view="compact"]) :is(div,section):has(>slot[name="desktop-cta-row"]):not(:has(>slot[name="title"])){display:flex;flex-wrap:wrap;align-items:center;gap:4px}:host([data-rc-view="compact"][data-rc-compact-card-layout]) :is(div,section):has(>slot[name="overflow-menu-bar"]){grid-column:2!important;grid-row:3!important;margin-block:0!important}:host([data-rc-view="compact"][data-rc-compact-card-layout]) :is(div,section):has(>slot[name="post-media-container"]){grid-column:1/-1!important;grid-row:4!important}:host([data-rc-view="compact"][data-rc-compact-preview]:not([data-rc-compact-media-open])) :is(div,section):has(>slot[name="post-media-container"]){display:none!important}:host([data-rc-view]) :is(div,section):has(>slot[name="expando-content"]){grid-column:1/-1!important;width:100%!important;max-width:100%!important;height:auto!important;max-height:none!important;overflow:visible!important}';
    style.textContent+=':host([data-rc-compact-native-layout]) div:has(>div>slot[name="thumbnail"]){grid-template-columns:88px minmax(0,1fr)!important}:host([data-rc-compact-native-layout]) div:has(>slot[name="thumbnail"]){grid-row:2/3!important;align-self:start;margin:2px 8px 0 0!important;width:80px;height:60px;overflow:hidden}:host([data-rc-compact-native-layout]) div:has(>slot[name="overflow-menu-bar"]){grid-column:1/-1!important;margin-block:2px!important}';
    root.append(style);record.mediaStyle=style;
  }
  // Reddit's compact card puts vote/comments/share below the 104x78 thumbnail. From 600px the thumbnail
  // column gives the action row's height back and the row reserves the thumbnail's width, so the row sits
  // beside the thumbnail; narrower feeds keep the full-width row because the controls would not fit.
  compactRow(record,view){
    const post=record.item.node,root=post.shadowRoot,active=view==='compact'&&!!root?.querySelector('div:has(>slot[name="share-button"])')&&!!root.querySelector('div:has(>slot[name="thumbnail"])');
    if(!active){record.rowStyle?.remove();delete record.rowStyle;return;}
    if(record.rowStyle?.isConnected&&record.rowStyle.getRootNode()===root)return;
    record.rowStyle?.remove();const style=document.createElement('style');style.dataset.rcCompactRow='1';
    style.textContent='@media(min-width:600px){:host([data-rc-view="compact"][data-rc-compact-has-thumb]:not([data-rc-compact-media-open])) div:has(>slot[name="thumbnail"]){margin-bottom:-40px!important}:host([data-rc-view="compact"][data-rc-compact-has-thumb]:not([data-rc-compact-media-open])) div:has(>slot[name="share-button"]){padding-inline-end:112px!important;box-sizing:border-box}}';
    root.append(style);record.rowStyle=style;
  }
  restoreView(record){record.rowStyle?.remove();delete record.rowStyle;record.compactPreview?.remove();delete record.compactPreview;delete record.compactFull;delete record.compactMediaOpen;record.mediaStyle?.remove();delete record.mediaStyle;if(record.nativeViewApplied!==undefined&&record.item.node.getAttribute('view-type')===record.nativeViewApplied)this.attr(record.item.node,'view-type',record.nativeView);delete record.nativeViewApplied;delete record.nativeView;}
  release(node,record){clearTimeout(record.postReadTimer);this.clearToolsLayout(record);this.restoreView(record);clearTimeout(record.hoverTimer);this.readObserver.unobserve(node);clearTimeout(this.readTimers.get(node));this.readTimers.delete(node);record.tools?.remove();this.chips?.get(node)?.remove();this.chips?.delete(node);this.newBodies?.get(node)?.removeAttribute('data-rc-new-body');this.newBodies?.delete(node);this.preloadObserver?.unobserve(node);if(node.dataset.rcTabindex==='1')node.removeAttribute('tabindex');for(const a of [...node.attributes])if(a.name.startsWith('data-rc-'))node.removeAttribute(a.name);node.style.removeProperty('--rc-content-font');for(const name of ['--rc-reading-font','--rc-line-height','--rc-paragraph-gap'])node.style.removeProperty(name);this.items.delete(node);}
  clearNodes(){for(const [node,r]of this.items)this.release(node,r);this.adView('native');this.gridLayout(new Set());for(const n of document.querySelectorAll('[data-rc-still],[data-rc-post-read-hidden],[data-rc-sidebar-hidden],[data-rc-fill],[data-rc-secondary-hidden],[data-rc-layout],[data-rc-profile-simple],[data-rc-view-container],[data-rc-view-wrapper],[data-rc-view-aux],[data-rc-sort-row],shreddit-ad-post[data-rc-view]')){for(const a of [...n.attributes])if(a.name.startsWith('data-rc-'))n.removeAttribute(a.name);for(const name of ['--rc-width','--rc-offset','--rc-grid-span'])n.style.removeProperty(name);}}
  clearRoute(){this.saveFeedPosition();this.feedAnchor=null;this.pendingFeedRestore=null;this.feedRestoreRoute='';this.readGeneration=(this.readGeneration||0)+1;this.epoch++;this.regex.dispose();this.regexCache?.clear();this.clearNodes();this.readObserver?.disconnect();this.readTimers.forEach(clearTimeout);this.readTimers.clear();this.closeOverlay();this.bar?.remove();this.bar=null;this.topButton?.remove();this.topButton=null;this.floatNav?.remove();this.floatNav=null;this.preloadObserver?.disconnect();this.preloadObserver=null;this.preloadQueue=[];this.preloadCount=0;this.railHandle?.remove();this.railHandle=null;this.railProbe=null;this.barState='';this.revealed.clear();this.manual.clear();this.collapsed.clear();this.selected='';this.scope='all';}
  diagnostics(){return {product:'THREAD',version:RC.VERSION,accountVerified:this.verified,loaded:this.items.size,readTimers:this.readTimers.size,regexWorkers:this.regex.pending.size,regexErrors:[...this.regexErrors.values()],storage:this.store.error||'available',api:'Unavailable: own registration and legitimate access required',liveContract:'native header and feed DOM observed; candidate installed behavior unverified'};}
  destroy(){if(this.destroyed)return;this.saveFeedPosition();this.destroyed=true;this.siteColors?.clear();clearTimeout(this.timer);this.observer.disconnect();this.routeObserver?.();this.clearRoute();this.store.unlisten();removeEventListener('scroll',this.scroll);removeEventListener('resize',this.resize);document.removeEventListener('keydown',this.key);document.removeEventListener('click',this.click);document.removeEventListener('click',this.layoutClick,true);document.removeEventListener('pointerdown',this.dismissMenus,true);this.style.remove();this.ui?.destroy();if(RC.ARTWORK)URL.revokeObjectURL(RC.ARTWORK);}
};
// Keys another tab writes during ordinary reading. A change to them is re-read and the page re-scanned, but
// open panels stay open and the menu is not rebuilt.
RC.Runtime.QUIET_KEYS=new Set(['history','visits','sorts','collapse','postReads','feedPositions']);

// Original local reading tools. Copyright expDARE.
RC.PRESETS={native:{readingFont:'native',lineHeight:0,paragraphGap:0,contentFont:14},comfortable:{readingFont:'sans',contentFont:18,lineHeight:170,paragraphGap:12},dense:{readingFont:'sans',contentFont:15,lineHeight:140,paragraphGap:6},book:{readingFont:'serif',contentFont:18,lineHeight:180,paragraphGap:14}};
Object.assign(RC.Runtime.prototype,{
  readingPopover(title,content){this.popover(title,content,true,true);this.overlay.node.classList.add('rc-reading-panel');},
  readingState(){
    this.library=this.verified?RC.Model.library(this.store.get('library',[])):[];
    this.postReads=this.verified?RC.Model.postReads(this.store.get('postReads',[]),this.settings.retentionDays):[];
    this.feedPositions=this.cleanFeedPositions(this.store.get('feedPositions',{}));
  },
  savedItem(item){return RC.Model.library([{url:item.url}])[0];},
  libraryKeySet(){if(this._librarySetSrc!==this.library){this._librarySetSrc=this.library;this._libraryKeys=new Set((this.library||[]).map(row=>row.key));}return this._libraryKeys;},
  isSaved(item){const key=this.savedItem(item)?.key;return !!key&&this.libraryKeySet().has(key);},
  persistLibrary(next){
    if(!this.verified)return false;
    const library=RC.Model.library(next);if(!this.store.set('library',library)){this.notify(this.store.error);return false;}
    this.library=library;this.barState='';this.schedule();return true;
  },
  saveToCollection(item){
    if(!this.verified)return this.notify('Local collections are paused until account identity is recognized.');
    if(!this.forForm('library',()=>this.library))return;const candidate=this.savedItem(item);if(!candidate)return this.notify('A native Reddit discussion link is needed to save locally.');
    // A comment has no title of its own; its first words say more than a fixed text.
    const words=item.kind==='comment'?String(item.text||'').replace(/\s+/g,' ').trim():'',start=words.length>80?words.slice(0,80).replace(/\s+\S*$/,'')+'…':words;
    const previous=this.library.find(row=>row.key===candidate.key),panel=RC.el('form'),title=RC.el('input',{'aria-label':'Saved Title',maxlength:'300',value:previous?.title||item.title||start||'Saved comment'}),collection=RC.el('input',{'aria-label':'Collection Name',maxlength:'40',value:previous?.collection||'',placeholder:'Read later',list:'rc-collection-names'}),names=RC.el('datalist',{id:'rc-collection-names'}),note=RC.el('textarea',{'aria-label':'Saved Note',maxlength:'2000',rows:'4'});
    note.value=previous?.note||'';
    for(const name of new Set(['Read later',...this.library.map(row=>row.collection).sort()]))names.append(RC.el('option',{value:name}));panel.append(names);
    for(const [label,control]of [['Title',title],['Collection',collection],['Private Note',note]]){const line=RC.el('label',{},label);line.append(control);panel.append(line);}
    panel.append(RC.el('p',{},'Local bookmark only. This does not change Reddit Saved.'));
    // Enter in a field presses the button. A form that the page itself sends off saves nothing.
    const submit=RC.button('Save Locally',e=>{e.preventDefault();if(!previous&&this.library.length>=500){status.textContent='Local collection capacity reached (500). Remove or export an item first.';return;}if(this.persistLibrary([...this.library.filter(row=>row.key!==candidate.key),{...candidate,title:title.value,collection:collection.value,note:note.value,at:previous?.at||Date.now()}])){this.closeOverlay();this.notify('Saved to local collection.');}else status.textContent=this.store.error||'Could not save local bookmark.';}),status=RC.el('p',{role:'status','aria-live':'polite'});submit.type='submit';panel.append(submit,status);panel.addEventListener('submit',e=>e.preventDefault());
    this.readingPopover(previous?'Edit Local Bookmark':'Save to Collection',panel);
  },
  collections(){
    if(!this.verified)return this.notify('Local collections are paused until account identity is recognized.');
    const panel=RC.el('div'),search=RC.el('input',{type:'search','aria-label':'Search Local Collections',placeholder:'Search Titles and Notes'}),filter=RC.select('Collection','',[['','All Collections'],...Array.from(new Set(this.library.map(row=>row.collection))).sort().map(name=>[name,name])],()=>paint()),list=RC.el('div'),status=RC.el('p',{role:'status','aria-live':'polite'});
    const controls=RC.el('div',{class:'rc-reading-controls'});controls.append(search,filter);panel.append(controls,status,list);
    const paint=()=>{
      const query=search.value.trim().toLocaleLowerCase(),rows=this.library.filter(row=>(filter.value===''||row.collection===filter.value)&&[row.title,row.note,row.collection].join(' ').toLocaleLowerCase().includes(query));
      status.textContent=rows.length+' local bookmarks · '+this.library.length+'/500';list.replaceChildren();rename.disabled=!filter.value;renameButton.disabled=!filter.value;renameStart.disabled=!filter.value;moveButton.disabled=!filter.value;
      for(const row of rows.slice().reverse()){
        const entry=RC.el('article',{class:'rc-library-entry'}),link=RC.el('a',{href:row.url},row.title);entry.append(link,RC.el('p',{},row.collection));if(row.note)entry.append(RC.el('p',{},row.note));
        entry.append(RC.button('Edit Bookmark',()=>this.saveToCollection({url:row.url,title:row.title})),RC.button('Remove Bookmark',()=>{if(this.persistLibrary(this.library.filter(r=>r.url!==row.url))){this.libraryUndo={row,account:this.account};this.collections();}}));list.append(entry);
      }
      if(!rows.length)list.append(RC.el('p',{},this.library.length?'No matching local bookmarks.':'No local bookmarks yet. Use Save to Collection in Thread Actions.'));
    };
    search.addEventListener('input',paint);
    const rename=RC.el('input',{'aria-label':'New Collection Name',maxlength:'40',placeholder:'New Collection Name'});
    rename.hidden=true;const renameButton=RC.button('Save Name',()=>{const name=rename.value.trim();if(!name){status.textContent='Enter a new collection name.';rename.focus();return;}if(this.persistLibrary(this.library.map(row=>row.collection===filter.value?{...row,collection:name}:row)))this.collections();else status.textContent=this.store.error||'Could not update local collection.';});
    const moveButton=RC.button('Move to Read later',()=>{if(this.persistLibrary(this.library.map(row=>row.collection===filter.value?{...row,collection:'Read later'}:row)))this.collections();else status.textContent=this.store.error||'Could not update local collection.';});renameButton.hidden=true;const renameStart=RC.button('Rename',()=>{rename.hidden=false;renameButton.hidden=false;rename.focus();});const manage=RC.el('details');manage.append(RC.el('summary',{},'Manage Collection'),renameStart,rename,renameButton,moveButton);panel.append(manage);filter.addEventListener('change',()=>{rename.hidden=true;renameButton.hidden=true;});
    if(this.libraryUndo?.account===this.account)panel.append(RC.button('Undo Bookmark Removal',()=>{const row=this.libraryUndo.row;if(this.library.length>=500)return this.notify('Local collection capacity reached (500).');if(this.persistLibrary([...this.library,row])){this.libraryUndo=null;this.collections();}}));
    this.readingPopover('Local Collections',panel);paint();
  },
  postReadSet(){if(this._postReadSetSrc!==this.postReads){this._postReadSetSrc=this.postReads;this._postReadIds=new Set((this.postReads||[]).map(row=>row.id));}return this._postReadIds;},
  postIsRead(id){return !!id&&this.postReadSet().has(id);},
  // A post marked by scrolling stays where the reader is; it is hidden the next time the page loads and in other feeds.
  hidesRead(id){return this.verified&&this.settings.trackPosts&&this.settings.hideReadPosts&&this.postIsRead(id)&&this.scrolledIn?.get(id)!==location.pathname;},
  filterReadPosts(all){
    const hidden=new Set();
    for(const node of all){if(node.localName!=='shreddit-post')continue;const id=node.getAttribute('thingid')||node.getAttribute('thing-id')||node.id;const hide=this.hidesRead(id);this.attr(node,'data-rc-post-read-hidden',hide?'1':null);if(hide)hidden.add(node);}
    return hidden;
  },
  // Lists are changed as the manager has them now: another tab may have added to them, or reset them all.
  savedReads(){return RC.Model.postReads(this.store.get('postReads',[]),this.settings.retentionDays);},
  markPostRead(item,read=true){
    if(!this.verified||!this.settings.trackPosts)return;
    const old=this.postReads.find(row=>row.id===item.id);if(!!old===read)return;
    if(!read)this.scrolledIn?.delete(item.id);
    const next=this.savedReads().filter(row=>row.id!==item.id);if(read)next.push({id:item.id,at:Date.now()});
    if(!this.store.set('postReads',RC.Model.postReads(next,this.settings.retentionDays)))return this.notify(this.store.error);
    this.postReadUndo={ids:[item.id],old:old?[old]:[],at:Date.now(),account:this.account};this.postReads=RC.Model.postReads(next,this.settings.retentionDays);this.barState='';this.schedule();
  },
  // Every post above this one in the feed, also those far from the screen, in one step that one Undo takes back. The post itself keeps its
  // place when the ones above are hidden.
  markAboveRead(item){
    if(!this.verified||!this.settings.trackPosts)return;
    const posts=RC.Adapter.nodes(document,'shreddit-post'),top=item.node.getBoundingClientRect().top,at=Date.now();
    const above=posts.filter(node=>node!==item.node&&node.getClientRects().length&&node.getBoundingClientRect().top<top).map(node=>RC.Adapter.item(node).id).filter(id=>id&&id!==item.id);
    const ids=above.filter(id=>!this.postIsRead(id)),waiting=this.settings.hideReadPosts&&above.some(id=>this.scrolledIn?.has(id));
    if(!ids.length&&!waiting)return this.notify('No unread posts above this one.');
    if(ids.length){
      const next=RC.Model.postReads([...this.savedReads(),...ids.map(id=>({id,at}))],this.settings.retentionDays);
      if(!this.store.set('postReads',next))return this.notify(this.store.error);
      this.postReadUndo={ids,old:[],at,account:this.account};this.postReads=next;this.barState='';
    }
    // Asked for by hand, so the ones scrolling had marked go now too, not with the next page.
    for(const id of above)this.scrolledIn?.delete(id);
    const menu=this.items.get(item.node)?.tools?.querySelector('details');if(menu)menu.open=false;this.filterReadPosts(posts);
    scrollBy({top:item.node.getBoundingClientRect().top-top,behavior:'instant'});this.schedule();
  },
  undoPostRead(){
    const undo=this.postReadUndo;if(!undo||undo.account!==this.account||!this.verified)return;
    const next=[...this.savedReads().filter(row=>!undo.ids.includes(row.id)),...undo.old];
    if(this.store.set('postReads',next)){this.postReads=next;this.postReadUndo=null;this.barState='';this.schedule();}
  },
  observePostReads(entries){
    for(const entry of entries){const record=this.items.get(entry.target);if(record?.item.kind!=='post')continue;
      clearTimeout(record.postReadTimer);delete record.postReadTimer;
      if(!this.canRun()||!this.settings?.trackPosts||!this.settings.markScrolled||!this.verified||this.overlay||record.item.gated||document.visibilityState!=='visible'||entry.intersectionRatio<.6||entry.target.matches('[data-rc-treatment],[data-rc-collapsed],[data-rc-post-read-hidden]'))continue;
      const account=this.account;record.postReadTimer=setTimeout(()=>{delete record.postReadTimer;if(this.canRun()&&this.settings.trackPosts&&this.settings.markScrolled&&this.account===account&&document.visibilityState==='visible'&&!this.overlay&&entry.target.isConnected&&RC.Adapter.visible(entry.target)&&!entry.target.matches('[data-rc-treatment],[data-rc-collapsed]')&&!this.postIsRead(record.item.id)){(this.scrolledIn??=new Map()).set(record.item.id,location.pathname);this.markPostRead(record.item);}},1200);
    }
  },
  captureFeedAnchor(){
    if(!this.canRun()||!this.settings.restoreFeed||!this.verified||this.overlay||this.pendingFeedRestore||location.pathname.includes('/comments/'))return;
    const top=(document.querySelector('header')?.getBoundingClientRect().bottom||0)+20;
    const item=[...this.items.values()].map(r=>r.item).find(i=>i.kind==='post'&&RC.Adapter.visible(i.node)&&i.node.getBoundingClientRect().bottom>top&&!i.node.hasAttribute('data-rc-post-read-hidden'));
    if(item)this.feedAnchor={route:location.pathname+location.search,id:item.id,offset:Math.round(item.node.getBoundingClientRect().top),at:Date.now()};
  },
  cleanFeedPositions(raw){
    if(!RC.Model.plain(raw))return {};
    return Object.fromEntries(Object.entries(raw).filter(([path,row])=>path.startsWith('/')&&path.length<=240&&RC.Model.plain(row)&&typeof row.id==='string'&&row.id.length<=120&&Number.isFinite(row.offset)&&Math.abs(row.offset)<=50000&&Number.isFinite(row.at)&&row.at>Date.now()-this.settings.retentionDays*86400000).sort((a,b)=>a[1].at-b[1].at).slice(-100));
  },
  saveFeedPosition(){
    if(!this.canRun()||!this.settings.restoreFeed||!this.verified||!this.feedAnchor)return;
    const {route,...anchor}=this.feedAnchor;const next=this.cleanFeedPositions({...this.store.get('feedPositions',{}),[route]:anchor});
    if(this.store.set('feedPositions',next))this.feedPositions=next;
  },
  restoreFeedPosition(){
    const route=location.pathname+location.search;
    if(!this.settings.restoreFeed||!this.verified||location.pathname.includes('/comments/')){this.pendingFeedRestore=null;return;}
    if(this.feedRestoreRoute!==route){this.feedRestoreRoute=route;const anchor=this.feedPositions[route];this.pendingFeedRestore=anchor&&scrollY<5?{...anchor,attempts:0}:null;}
    const pending=this.pendingFeedRestore;if(!pending)return;
    if(this.overlay||scrollY>5){this.pendingFeedRestore=null;return;}
    if(this.hidesRead(pending.id)){this.pendingFeedRestore=null;return;}
    const record=[...this.items.values()].find(r=>r.item.id===pending.id);
    if(record?.item.node.getClientRects().length){
      const node=record.item.node;this.pendingFeedRestore=null;scrollBy({top:node.getBoundingClientRect().top-pending.offset,behavior:'instant'});return;
    }
    if(scrollY>5||++pending.attempts>=20){this.pendingFeedRestore=null;return this.notify('Saved feed post is not loaded or is hidden. Position restoration stopped.');}
    this.schedule();
  },
  readingPass(){
    for(const {item}of this.items.values()){
      if(item.kind==='post'){this.attr(item.node,'data-rc-post-read',this.settings.trackPosts&&this.postIsRead(item.id)?'1':null);this.attr(item.node,'data-rc-post-read-hidden',this.hidesRead(item.id)?'1':null);}
      const font={native:'inherit',sans:'system-ui,sans-serif',serif:'Georgia,serif'}[this.settings.readingFont];
      item.node.style.setProperty('--rc-reading-font',font);item.node.style.setProperty('--rc-line-height',this.settings.lineHeight?String(this.settings.lineHeight/100):'normal');item.node.style.setProperty('--rc-paragraph-gap',this.settings.paragraphGap?this.settings.paragraphGap+'px':'revert');
      this.attr(item.node,'data-rc-reading-font',this.settings.readingFont!=='native'?'1':null);this.attr(item.node,'data-rc-reading-line',this.settings.lineHeight?'1':null);this.attr(item.node,'data-rc-reading-gap',this.settings.paragraphGap?'1':null);
    }
    this.refreshCommentSearch();this.restoreFeedPosition();this.captureFeedAnchor();
  },
  readingPreset(name){
    if(RC.PRESETS[name])this.update(RC.PRESETS[name]);
  },
  navigateThread(mode,direction=1){
    let comments=this.loadedComments().filter(i=>i.node.getClientRects().length&&!i.node.hasAttribute('data-rc-treatment'));
    const top=this.readingTop();
    const selected=comments.find(i=>i.id===this.selected&&i.node.getBoundingClientRect().top>=top-24&&RC.Adapter.visible(i.node));
    const current=selected||comments.find(i=>i.node.getBoundingClientRect().top>=top)||comments.filter(i=>RC.Adapter.visible(i.node)).at(-1);if(!current)return this.notify('No matching loaded comments.');
    const parent=item=>item.parent||this.loadedParent(item)?.id||'';
    comments=comments.filter(i=>mode==='roots'?i.depth===0:i.depth===current.depth&&parent(i)===parent(current));
    const index=comments.findIndex(i=>i.id===current.id);
    const target=index>=0?comments[index+direction]:comments.find(i=>i.node.getBoundingClientRect().top>current.node.getBoundingClientRect().top);
    if(target)this.focusItem(target);else this.notify('No next matching loaded thread. Unloaded replies are not searched.');
  },
  loadedParent(item){
    const node=item.node.parentElement?.closest('shreddit-comment');if(node)return this.items.get(node)?.item||RC.Adapter.item(node);
    return [...this.items.values()].map(r=>r.item).filter(i=>i.kind==='comment'&&i.depth<item.depth&&(i.node.compareDocumentPosition(item.node)&Node.DOCUMENT_POSITION_FOLLOWING)).sort((a,b)=>a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1).at(-1);
  },
  foldReplies(item){
    if(!this.verified)return this.notify('Local reply folding requires recognized account identity.');
    const descendants=this.loadedComments().filter(i=>i.depth>item.depth);
    const ids=new Set([item.id]);let changed=true;while(changed){changed=false;for(const i of descendants)if(!ids.has(i.id)&&(ids.has(i.parent)||item.node.contains(i.node))){ids.add(i.id);changed=true;}}
    ids.delete(item.id);if(!ids.size)return this.notify('No loaded replies to collapse.');
    const raw=this.store.get('collapse',{}),data=RC.Model.plain(raw)?Object.fromEntries(Object.entries(raw).slice(-99)):{},key=this.threadKey(),saved=new Set(Array.isArray(data[key])?data[key]:[]);
    const folded=i=>i.node.hasAttribute('data-rc-collapsed')||(this.collapsed.has(i.id)||saved.has(i.id))&&!this.revealed.has('collapse:'+i.id);
    const reopen=descendants.filter(i=>ids.has(i.id)).every(folded);
    for(const id of ids)reopen?saved.delete(id):saved.add(id);data[key]=[...saved].slice(-500);
    if(!this.store.set('collapse',data))return this.notify(this.store.error);
    for(const id of ids){if(reopen){this.collapsed.delete(id);this.revealed.add('collapse:'+id);}else{this.collapsed.add(id);this.revealed.delete('collapse:'+id);}}this.schedule();
  },
  searchLoadedComments(){
    const panel=RC.el('div'),input=RC.el('input',{type:'search','aria-label':'Search Loaded Comments',placeholder:'Search Visible Loaded Comment Text',maxlength:'200',value:this.commentQuery||''}),status=RC.el('p',{role:'status','aria-live':'polite'}),previous=RC.button('Previous Match',()=>move(-1)),next=RC.button('Next Match',()=>move(1));
    let cursor=-1;
    const paint=()=>{this.commentQuery=input.value.trim();this.refreshCommentSearch();status.textContent=(this.commentMatches?.length||0)+' matching loaded comments. Hidden, collapsed and unloaded replies are excluded.';};
    const move=direction=>{const matches=this.commentMatches||[];if(!matches.length)return;cursor=cursor<0?(direction>0?0:matches.length-1):(cursor+direction+matches.length)%matches.length;matches[cursor].node.scrollIntoView({block:'center',behavior:'instant'});status.textContent=(cursor+1)+' / '+matches.length+' loaded matches';};
    input.addEventListener('input',()=>{cursor=-1;paint();});panel.append(input,status,previous,next,RC.button('Clear Search',()=>{input.value='';cursor=-1;paint();}));this.readingPopover('Search Loaded Comments',panel);paint();input.focus();
    this.overlay.outside=null;const cleanup=this.overlay.cleanup;this.overlay.cleanup=()=>{cleanup();this.commentQuery='';this.refreshCommentSearch();};
  },
  refreshCommentSearch(){
    const query=this.commentQuery?.toLocaleLowerCase(),found=new Set();
    if(query)for(const body of RC.Adapter.nodes(document,'shreddit-comment [slot="comment"]').slice(0,2000)){
      const node=body.closest('shreddit-comment');
      if(found.has(node)||!body.textContent.toLocaleLowerCase().includes(query)||node.matches('[spoiler],[nsfw],[is-nsfw]')||node.closest('[data-rc-collapsed],[data-rc-treatment="hide"],[data-rc-treatment="blur"]'))continue;
      const range=document.createRange();range.selectNodeContents(body);if(range.getClientRects().length)found.add(node);
    }
    for(const node of document.querySelectorAll('[data-rc-search-match]'))if(!found.has(node))this.attr(node,'data-rc-search-match',null);
    for(const node of found)this.attr(node,'data-rc-search-match','1');
    this.commentMatches=[...found].map(node=>({node}));
  }
});

// What Thread keeps the same on all devices, for each Reddit account: the posts you have read, People, saved discussions and
// the rules. Settings stay with their device, and so does what belongs to nobody who is signed in.
RC.sync=runtime=>{
  const {store}=runtime,days=()=>runtime.settings?.retentionDays||30;
  return ExpSync.create({id:'thread',route:'/thread',keep:store.keep,waiting:'Not signed in to Reddit, or not recognized yet.',
    account:()=>!runtime.destroyed&&runtime.verified&&runtime.account&&runtime.account!=='guest'&&store.account===runtime.account?runtime.account:'',
    kinds:{postRead:{time:value=>value.at},person:{},library:{time:value=>value.at},rules:{fixed:['list'],blank:value=>!value.list.length}},
    read(){
      const rules=store.get('rules'),reads=store.get('postReads'),library=store.get('library');
      return {postRead:reads&&Object.fromEntries(RC.Model.postReads(reads,days()).map(row=>[row.id,{at:row.at}])),person:store.get('people')&&store.people(),
        library:library&&Object.fromEntries(RC.Model.library(library).map(item=>[item.key,item])),rules:rules&&{list:{list:Array.isArray(rules)?rules:[]}}};
    },
    write(account,{postRead,person,library,rules},differs){
      const next={postRead:()=>store.set('postReads',RC.Model.postReads(Object.entries(postRead).map(([id,value])=>({id,at:Number(value?.at)||0})),days())),
        person:()=>store.set('people',person),library:()=>store.set('library',Object.values(library)),rules:()=>!Array.isArray(rules.list?.list)||store.set('rules',rules.list.list)};
      const saved=differs.map(kind=>next[kind]());
      runtime.refreshSettings();runtime.barState='';runtime.epoch++;runtime.schedule();runtime.ui?.refresh();
      return saved.every(Boolean);
    }});
};

RC.el=(tag,attrs={},text='')=>{const n=document.createElement(tag);for(const [k,v]of Object.entries(attrs)){if(k==='value')n.value=v;else n.setAttribute(k,v);}if(text)n.textContent=text;return n;};
// Only a person presses something here. The page can reach these controls too, and some show or change what is private.
RC.button=(label,fn)=>{const n=RC.el('button',{type:'button'},label);n.addEventListener('click',e=>{if(e.isTrusted)fn(e);});return n;};
RC.select=(label,value,options,fn)=>{const n=RC.el('select',{'aria-label':label});const names={native:'Reddit Default',best:'Best',hot:'Hot',new:'New',top:'Top',rising:'Rising',hour:'Past Hour',day:'Past Day',week:'Past Week',month:'Past Month',year:'Past Year',all:label==='Top Time Range'?'All Time':'All',show:'Always',upvoted:'When Upvoted',collapse:'Collapsed',off:'Off',always:'Always',standard:'Standard',compact:'Compact',mini:'Mini',confidence:'Best',controversial:'Controversial',old:'Old',qa:'Q&A',suggest:'Suggest Modern Reddit',redirect:'Open Modern Reddit',profile:'Profile Name',nickname:'Local Nickname',both:'Both',post:'Posts',comment:'Comments',text:'Text',title:'Title',domain:'Domain',community:'Community',author:'Author',flair:'Flair',hide:'Hide',dim:'Dim',blur:'Blur'};for(const choice of options){const [v,t]=Array.isArray(choice)?choice:[choice,names[choice]||choice];n.append(RC.el('option',{value:v},t));}n.value=value;n.addEventListener('change',e=>{if(e.isTrusted)fn(n.value);});return n;};
// Authored stroke icons shared by the feed controls; one 20px grid and stroke weight.
// Maps a Core site palette onto Reddit's neutral colour variables.
RC.siteColorCss=(p,scope)=>{
  const mix=(a,b,pct)=>`color-mix(in srgb,${a} ${pct}%,${b})`,hover=mix(p.raised,p.text,88),active=mix(p.raised,p.text,78);
  const vars={bg:['neutral-background','neutral-background-pinned','neutral-background-strong'],panel:['neutral-background-canvas','neutral-background-container','neutral-background-highlighted','neutral-background-gilded','neutral-background-medium','neutral-background-hover','neutral-background-weak-hover'],inset:['neutral-background-weak'],raised:['neutral-background-container-hover','neutral-background-container-strong','neutral-background-strong-hover','secondary-background','button-secondary-background','button-secondary-background-focus','input-secondary'],
    [hover]:['neutral-background-container-strong-hover','neutral-background-selected','neutral-background-highlighted-strong','neutral-background-gilded-hover','secondary-background-hover','button-secondary-background-hover','button-plain-background-hover','input-secondary-hover'],
    [active]:['secondary-background-selected','button-secondary-background-activated','button-plain-background-activated'],
    text:['neutral-content-strong','secondary','secondary-plain','secondary-hover','secondary-plain-hover','button-plain-text','button-plain-text-hover','button-secondary-text','input-secondary-text','input-text','input-bordered-text'],
    muted:['neutral-content'],[mix(p.muted,p.bg,78)]:['neutral-content-weak','secondary-weak','secondary-plain-weak','button-plain-text-weak'],
    [mix(p.line,'transparent',45)]:['neutral-border'],[mix(p.line,'transparent',25)]:['neutral-border-weak'],[mix(p.line,p.bg,40)]:['neutral-border-divider'],line:['neutral-border-medium'],[p.text]:['neutral-border-strong'],accent:['primary-plain','interactive-focused']};
  const body=Object.entries(vars).map(([token,names])=>names.map(name=>`--color-${name}:${p[token]||token}!important`).join(';')).join(';');
  return `${scope},${scope} :is(.theme-rpl,.theme-beta,.theme-dark,.theme-light){${body}}${scope}{color-scheme:${p.mode};background-color:${p.bg}!important}${scope} ::selection{background:${mix(p.accent,'transparent',35)}}`;
};
RC.icon=name=>{const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg');icon.setAttribute('viewBox','0 0 20 20');icon.setAttribute('aria-hidden','true');icon.setAttribute('class','rc-icon rc-icon-'+name);for(const [tag,attrs] of {sliders:[['path',{d:'M3 5h8M15 5h2M3 10h2M9 10h8M3 15h10'}],['circle',{cx:13,cy:5,r:2}],['circle',{cx:7,cy:10,r:2}],['circle',{cx:15,cy:15,r:2}]],chevron:[['path',{d:'M6 8l4 4 4-4'}]],more:[['circle',{cx:4,cy:10,r:.8}],['circle',{cx:10,cy:10,r:.8}],['circle',{cx:16,cy:10,r:.8}]]}[name]){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);icon.append(n);}return icon;};
RC.switch=(label,value,fn)=>{const row=RC.el('label',{class:'setting-row'}),copy=RC.el('span',{},label),button=RC.el('button',{type:'button',class:'toggleSwitch','role':'switch','aria-checked':String(value),'aria-label':label});button.addEventListener('click',e=>{if(!e.isTrusted)return;const v=button.getAttribute('aria-checked')!=='true';button.setAttribute('aria-checked',String(v));fn(v);});row.append(copy,button);return row;};
// Thread's menu. It says what is in it; Core draws it and brings Look, System, messages and updates.
RC.UI=class {
  constructor(runtime){
    this.r=runtime;runtime.ui=this;this.draft={};
    this.product=ExpProduct.mount({id:'thread',name:'Thread',version:RC.VERSION,mark:RC.ICON,repository:'ExtraPotions/Thread',support:'https://ko-fi.com/expdare',notes:RC.NOTES,loud:RC.LOUD,
      settings:()=>this.r.settings,change:patch=>this.r.update(patch),ready:()=>Boolean(this.r.account),closed:()=>'tab',describe:()=>this.describe(),report:()=>this.r.diagnostics(),
      transfer:{name:'thread-settings.json',write:()=>this.write(),read:value=>this.read(value)},sync:RC.sync(this.r),keep:this.r.store.keep,resetting:()=>this.r.clearRoute()});
  }
  status(text){if(text&&this.product.menu.isOpen)this.product.menu.say({kind:'note',title:'Thread',notes:[text],ms:8000});}
  refresh(){if(!this.destroyed)this.product.update();}
  // Another account: what was typed and not used yet is not for this one.
  forget(){this.draft={};this.product.menu.forget();}
  accountKnown(){this.product.check();}
  async checkForUpdates(){const {state,available}=await this.product.check(true);if(state==='checked'&&!available)this.product.tell('Check','Up to Date');}
  openRoute(id){this.product.menu.open(id);}
  health(){
    const r=this.r;
    if(r.store.error)return {value:'Needs Attention',tone:'bad',reason:r.store.error};
    if(!r.settings.enabled)return {value:'Off'};
    if(!r.verified)return {value:'Waiting',tone:'warn',reason:'Reddit account not recognized yet.'};
    return {value:'Working',tone:'good'};
  }
  describe(){
    const views=[['native','Native'],['cards','Cards'],['compact','Compact Cards'],['grid','Grid']],view=this.r.view(),rules=this.rules().length;
    return {status:this.health(),look:()=>this.look(),system:()=>[{kind:'line',id:'updates',label:'Updates',buttons:[this.product.button('Check',()=>this.checkForUpdates(),{name:'Check for Updates'})]}],drawers:[
      {id:'feed',name:'Feed',icon:'feed',live:this.r.settings.enabled?views.find(([id])=>id===view)?.[1]:'Off',rows:()=>this.feed(views,view)},
      {id:'read',name:'Read',icon:'book',rows:()=>this.reading()},
      {id:'filters',name:'Filters',icon:'funnel',live:rules?rules+(rules===1?' Rule':' Rules'):'',rows:()=>this.filters()}]};
  }
  toggle(key,label){return {kind:'switch',id:key,label,on:this.r.settings[key],set:v=>this.r.update({[key]:v})};}
  pick(id,label,options,value,set){return {kind:'pick',id,label,options,value,set};}
  feed(views,view){
    const set=this.r.settings,read=set.trackPosts?(set.markScrolled?(set.hideReadPosts?'scroll-hide':'scroll'):(set.hideReadPosts?'hide':'mark')):'off',communities=this.r.rules.filter(r=>r.exact&&r.field==='community');
    return [this.toggle('enabled','Enable Thread'),
      this.pick('view','Content View',views,view,v=>{this.r.viewFade=true;this.r.chooseView(v);}),
      this.pick('read-posts','Read Posts',[['off','Off'],['mark','Mark'],['scroll','Mark on Scroll'],['hide','Mark and Hide'],['scroll-hide','Mark on Scroll and Hide']],read,v=>this.r.update({trackPosts:v!=='off',markScrolled:v==='scroll'||v==='scroll-hide',hideReadPosts:v==='hide'||v==='scroll-hide'})),
      {kind:'gap'},this.toggle('rememberSort','Remember Sort'),this.toggle('rememberView','Remember View'),this.toggle('highlights','Hide Suggestions'),this.toggle('hideDecorations','Hide Decorations'),this.toggle('unblurSpoilers','Unblur Spoilers'),this.toggle('unblurMature','Unblur Mature Media'),
      {kind:'switch',id:'redirect',label:'Modern Reddit Links',on:set.redirect==='redirect',set:v=>this.r.update({redirect:v?'redirect':'off'})},
      communities.length&&{kind:'more',id:'communities',label:'Community Filters',value:communities.length,rows:()=>communities.map(rule=>this.pick('community-'+rule.pattern,'r/'+rule.pattern,[['hide','Hide'],['dim','Dim'],['blur','Blur'],['','Remove']],rule.treatment,v=>this.r.setCommunityFilter(rule.pattern,v||null)))}];
  }
  reading(){
    return [{kind:'line',label:'Collections',value:this.r.library.length||null,buttons:[{id:'collections',label:'Open',press:()=>{this.product.menu.close();this.r.collections();}}]},
      this.toggle('trackRead','Track Read Comments'),this.toggle('navButtons','Comment Navigation'),this.toggle('collapseAutoMod','Collapse AutoMod & Pinned')];
  }
  rules(){return this.r.rules.filter(r=>!(r.exact&&r.field==='community'));}
  saveRules(rules){this.r.rules=RC.Model.rules(rules);this.r.store.set('rules',this.r.rules);this.r.schedule();}
  filters(){
    const names={text:'Text',title:'Title',domain:'Domain',community:'Community',author:'Author',flair:'Flair'},targets={both:'Both',post:'Posts',comment:'Comments'},treatments={hide:'Hide',dim:'Dim',blur:'Blur'},list=map=>Object.entries(map);
    const draft=this.draft,field=(key,label,placeholder)=>({kind:'field',id:'rule-'+key,label,placeholder,value:draft[key]||'',set:v=>{draft[key]=v;}}),choice=(key,label,map)=>this.pick('rule-'+key,label,list(map),draft[key]||list(map)[0][0],v=>{draft[key]=v;});
    const people=Object.entries(this.r.people),hidden=this.r.history.length;
    return [...this.rules().map(rule=>({kind:'line',id:'rule-'+rule.id,label:rule.pattern,sub:this.r.regexErrors.get(rule.id)||[names[rule.field],targets[rule.target],rule.regex&&'Regex',rule.scope&&'Only r/'+rule.scope.split(',').map(s=>s.trim()).join(', r/'),rule.except&&'Not r/'+rule.except.split(',').map(s=>s.trim()).join(', r/')].filter(Boolean).join(' · '),
        value:treatments[rule.treatment],buttons:[{label:'Remove',name:'Remove '+rule.pattern,press:()=>this.saveRules(this.r.rules.filter(r=>r!==rule))}]})),
      {kind:'more',id:'add-rule',label:'Add a Rule',rows:()=>[choice('field','Match',names),field('pattern',draft.regex?'Pattern':'Text'),choice('target','In',targets),choice('treatment','Then',treatments),field('scope','Only In','name, name'),field('except','Not In','name, name'),
        {kind:'switch',id:'rule-regex',label:'Regex',on:Boolean(draft.regex),set:v=>{draft.regex=v;}},{kind:'wide',buttons:[{id:'rule-add',label:'Add Rule',tone:'main',disabled:!draft.pattern?.trim(),press:()=>this.addRule()}]}]},
      {kind:'gap'},
      {kind:'more',id:'people',label:'People',value:people.length||null,rows:()=>[this.pick('nicknameMode','Names',[['profile','Profile Name'],['nickname','Nickname'],['both','Both']],this.r.settings.nicknameMode,v=>this.r.update({nicknameMode:v})),
        ...people.map(([user,person])=>({kind:'line',id:'person-'+user,label:user,sub:person.tag,buttons:[{label:'Edit',name:'Edit '+user,press:()=>this.r.editPerson({author:user})},{label:'Remove',name:'Remove '+user,press:()=>{this.r.store.setPerson(user,{});this.r.people=this.r.store.people();this.r.schedule();}}]}))]},
      {kind:'line',id:'hidden-posts',label:'Hidden Posts',value:hidden||null,buttons:[{id:'hidden-show',label:'Show',disabled:!hidden,press:()=>this.showHidden()},{id:'hidden-clear',label:'Clear',disabled:!hidden,press:()=>{this.r.history=[];this.r.store.set('history',[]);}}]}];
  }
  addRule(){
    if(!this.r.verified)return this.status('Rules can be kept once Reddit shows which account is signed in.');
    if(this.r.rules.length>=100)return this.status('There is room for 100 rules. Remove one first.');
    const {field='text',pattern='',target='both',scope='',except='',treatment='hide',regex=false}=this.draft;
    this.saveRules([...this.r.rules,{field,pattern,target,scope,except,treatment,regex}]);this.draft={field,target,treatment};
  }
  showHidden(){
    const list=RC.el('div');
    for(const h of this.r.history.slice().reverse()){const line=RC.el('p',{},h.id+' · '+h.reason+' · '+new Date(h.at).toLocaleDateString());line.append(RC.button('Reveal if Loaded',()=>{this.r.revealed.add(h.id);this.r.schedule();this.r.closeOverlay();}));list.append(line);}
    this.product.menu.close();this.r.popover('Recent Hidden Posts',list);
  }
  look(){
    const set=this.r.settings,style=Object.entries(RC.PRESETS).find(([,p])=>Object.entries(p).every(([k,v])=>set[k]===v))?.[0]||'custom';
    return [this.pick('reading-style','Reading Style',[...(style==='custom'?[['custom','Custom']]:[]),['native','Reddit'],['comfortable','Comfortable'],['dense','Dense'],['book','Book']],style,v=>this.r.readingPreset(v)),
      {kind:'field',id:'feed-width',label:'Content Width',number:true,value:set.feedWidth,set:v=>this.r.update({feedWidth:Number(v)})}];
  }
  // Notes and tags are in the file, so an account that is not known yet gets none and gives none.
  write(){if(!this.r.verified)throw Error('Wait until Reddit shows which account is signed in.');return {schema:1,settings:this.r.settings,rules:this.r.rules,people:this.r.people,library:this.r.library};}
  read(value){
    if(!this.r.verified)throw Error('Wait until Reddit shows which account is signed in.');
    const data=RC.Model.validateImport(value),account=this.r.account;
    const replace=()=>{
      if(this.r.account!==account||RC.Adapter.account()!==account)return this.product.menu.say({kind:'note',title:'Not Imported',notes:['The account has changed. Choose the file again.']});
      if(!this.r.store.importData(data,account))return this.product.menu.say({kind:'note',title:'Not Imported',notes:[this.r.store.error]});
      this.r.clearRoute();this.r.refreshSettings();this.r.schedule();this.product.menu.dismiss();this.product.tell('Import','Imported');
    };
    this.product.menu.say({kind:'note',title:'Replace This Account’s Data?',notes:[data.rules.length+' rules, '+Object.keys(data.people).length+' people'+(data.library?', '+data.library.length+' bookmarks':'')+' and all settings come from the file.'],stay:true,
      buttons:[{label:'Cancel',press:()=>this.product.menu.dismiss()},{label:'Replace',tone:'main',press:replace}]});
    return false;
  }
  destroy(){this.destroyed=true;this.product.destroy();}
};

if(window.top===window.self&&['www.reddit.com','sh.reddit.com','old.reddit.com'].includes(location.hostname)&&!document.getElementById('exp-thread-root')){
  let active;
  const boot=()=>{
  if(active&&!active.destroyed)return;
  const store=new RC.Store();
  const runtime=new RC.Runtime(store);runtime.accountCheck();
  const ui=new RC.UI(runtime);
  active=runtime;
  runtime.schedule();
  };
  addEventListener('pagehide',()=>active?.destroy());
  addEventListener('pageshow',event=>{if(event.persisted)boot();});
  boot();
}
})();
