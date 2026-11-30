/*
 * Brand Visibility Advisor: who is signed in, and saving the files people change (people.json,
 * activity.json, focus.json) to DA source of this site (tsc: DA, not Source Bus). Saving needs
 * the token Experience Workspace gives its panels; without it nothing is written.
 */
import { personId, logged } from './people.js';

const PROFILE = 'https://ims-na1.adobelogin.com/ims/profile/v1';

// The signed-in person: { id, name } or null. The address is hashed here and not kept.
export async function whoAmI(token) {
  if (!token) return null;
  try {
    const res = await fetch(PROFILE, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const p = await res.json();
    const id = await personId(p.email);
    const name = p.displayName || p.name || [p.first_name, p.last_name].filter(Boolean).join(' ');
    return id ? { id, name: name || 'Unnamed' } : null;
  } catch {
    return null;
  }
}

// tsc is a DA site: the shared files are kept in DA source (admin.da.live) and read from there
// with the Workspace token. DA does not preview nested JSON, so they are never previewed.
const DA = 'https://admin.da.live/source';
const daUrl = (target, path) => `${DA}/${target.org}/${target.site}/${path}`;

// The file as DA has it now, or null (missing, or no sign-in). target: { org, site }
export async function readDoc(target, token, path) {
  if (!token || !target) return null;
  try {
    const r = await fetch(daUrl(target, path), { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

// Read the file as DA has it now, change it and save it. Reading first keeps what somebody else
// saved a moment ago; two saves in the same second can still lose one.
// target: { org, site }; path: "brand-visibility/people.json"; change: (doc) => doc
export async function saveDoc(target, token, path, change) {
  const auth = { Authorization: `Bearer ${token}` };
  const got = await fetch(daUrl(target, path), { headers: auth, cache: 'no-store' });
  if (!got.ok && got.status !== 404) throw new Error(`reading returned ${got.status}`);
  const next = change(got.ok ? await got.json().catch(() => null) : null);
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(next, null, 1)], { type: 'application/json' }));
  const put = await fetch(daUrl(target, path), { method: 'PUT', headers: auth, body: form });
  if (!put.ok) throw new Error(`saving returned ${put.status}`);
  return next;
}

// The team as this page knows it: the people file, the activity log and who is looking.
// { people, activity, me, known, canSave, update(change, event), record(event) }
//   me: { id, name } of the signed-in person, known: whether they are in the people file.
//   update: change the people file and log the event; record: log an event.
// Both show at once and are then saved; when saving fails, what was there comes back and the
// error is thrown. Without a sign-in nothing can be changed.
export async function loadTeam({ token, target, base = '/brand-visibility' } = {}) {
  // saved copies in DA first; the seed files on the site when there are none (or no sign-in)
  const site = (f) => fetch(`${base}/${f}`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const get = async (f) => (await readDoc(target, token, `brand-visibility/${f}`)) || site(f);
  const [people, activity, me] = await Promise.all([
    get('people.json'), get('activity.json'), whoAmI(token),
  ]);
  const team = {
    people: people || { people: {}, topics: {} },
    activity: activity || { events: [] },
    me,
    get known() { return !!(me && team.people.people?.[me.id]); },
    get canSave() { return !!(token && target && me); },
    async record(event) {
      if (!team.canSave || !team.known) return;
      const full = { by: me.id, ...event };
      const before = team.activity;
      team.activity = logged(before, full);
      try {
        team.activity = await saveDoc(target, token, 'brand-visibility/activity.json', (doc) => logged(doc, full));
      } catch (e) {
        team.activity = before;
        throw e;
      }
    },
    async update(change, event) {
      if (!team.canSave) throw new Error('sign in through Experience Workspace to change this');
      const before = team.people;
      team.people = change(before);
      try {
        team.people = await saveDoc(target, token, 'brand-visibility/people.json', change);
      } catch (e) {
        team.people = before;
        throw e;
      }
      if (event) await team.record(event);
    },
  };
  return team;
}
