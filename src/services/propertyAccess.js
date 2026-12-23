import { getPlan } from "../data/plans";
import { getActivePlanId, PLAN_CHANGED } from "./planStorage";
import { getProperties } from "./storage";
import { getGoals } from "./goalStorage";

/*
 * What happens when someone has more than their plan allows
 * (after a subscription ends, after restoring a bigger backup, or when
 * previewing a smaller plan).
 *
 * Nothing is hidden or deleted. Properties over the limit become
 * read-only: they can be opened, viewed, backed up and deleted, but not
 * changed, and automatic check-ins pause for them. Goals over the limit
 * are paused.
 *
 * Which properties stay editable is the user's choice. A property made
 * editable keeps its place for at least 30 days before it can be swapped
 * out, so a 1-property plan can't be used to track several properties by
 * switching every few days. Until someone chooses, the oldest properties
 * stay editable.
 *
 * The sample property never counts and is always editable.
 *
 * Saved under "aequitas-active-properties": { [propertyId]: chosenAtMs }.
 */

export const ACCESS_KEY = "aequitas-active-properties";
const KEY = ACCESS_KEY;
export const SWAP_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

function readChoices() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function writeChoices(choices) {
  try {
    localStorage.setItem(KEY, JSON.stringify(choices));
  } catch {
    // Storage full or unavailable: the default (oldest first) still applies.
  }
  window.dispatchEvent(new Event(PLAN_CHANGED));
}

const createdOrder = (a, b) => {
  const na = Number(a.id);
  const nb = Number(b.id);
  if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  return String(a.id).localeCompare(String(b.id));
};

/*
 * Returns { max, overLimit, editable: Set of ids, slots: [{ id, chosenAt }] }.
 * slots are the editable real properties, with when each was chosen
 * (null when it holds its place by default).
 */
export function getPropertyAccess(properties = getProperties(), planId = getActivePlanId()) {
  const max = getPlan(planId).limits.properties ?? Infinity;
  const real = properties.filter((p) => !p.isSample).sort(createdOrder);
  const editable = new Set(properties.filter((p) => p.isSample).map((p) => String(p.id)));

  if (!Number.isFinite(max) || real.length <= max) {
    real.forEach((p) => editable.add(String(p.id)));
    return { max, overLimit: false, editable, slots: [] };
  }

  const choices = readChoices();
  const exists = new Set(real.map((p) => String(p.id)));
  const chosen = Object.entries(choices)
    .filter(([id, at]) => exists.has(id) && Number.isFinite(at))
    .sort((a, b) => a[1] - b[1])
    .slice(0, max)
    .map(([id, chosenAt]) => ({ id, chosenAt }));
  const slots = [...chosen];
  for (const p of real) {
    if (slots.length >= max) break;
    if (!slots.some((s) => s.id === String(p.id))) slots.push({ id: String(p.id), chosenAt: null });
  }
  slots.forEach((s) => editable.add(s.id));
  return { max, overLimit: true, editable, slots };
}

export function isPropertyReadOnly(propertyId, access = getPropertyAccess()) {
  return !access.editable.has(String(propertyId));
}

/* When a slot can next be given to another property (null = now). */
export function slotFreeFrom(slot, now = Date.now()) {
  if (!slot.chosenAt) return null;
  const free = slot.chosenAt + SWAP_DAYS * DAY;
  return free > now ? new Date(free) : null;
}

/*
 * The slot this property would take over if made editable now: the one
 * that has been free longest. Returns { slot, availableFrom } where
 * availableFrom is null when it can happen now.
 */
export function nextSwap(access = getPropertyAccess(), now = Date.now()) {
  if (!access.overLimit || !access.slots.length) return null;
  const ranked = access.slots
    .map((slot) => ({ slot, availableFrom: slotFreeFrom(slot, now) }))
    .sort((a, b) => (a.availableFrom?.getTime() || 0) - (b.availableFrom?.getTime() || 0));
  return ranked[0];
}

/* Make a read-only property editable, in place of the slot nextSwap picks. */
export function makePropertyEditable(propertyId, now = Date.now()) {
  const access = getPropertyAccess();
  const swap = nextSwap(access, now);
  if (!swap || swap.availableFrom) return false;
  const choices = readChoices();
  delete choices[swap.slot.id];
  // Properties keeping their place are recorded too, so the choice sticks.
  // Ones that held it by default get 0: still free to swap out straight away.
  access.slots.forEach((s) => {
    if (s.id !== swap.slot.id && !(s.id in choices)) choices[s.id] = s.chosenAt || 0;
  });
  choices[String(propertyId)] = now;
  writeChoices(choices);
  return true;
}

/* Goals over the plan's limit (sample goals don't count), oldest kept active. */
export function getPausedGoalIds(goals = getGoals(), planId = getActivePlanId()) {
  const max = getPlan(planId).limits.goals ?? Infinity;
  if (!Number.isFinite(max)) return new Set();
  const real = goals.filter((g) => !g.isSample);
  return new Set(real.slice(max).map((g) => g.id));
}
