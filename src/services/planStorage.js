import { PLANS } from "../data/plans";

/*
 * Which plan this device is on.
 *
 * There are no accounts or payments yet, so everyone has full access
 * ("early access", the same as Pro). When accounts arrive, the plan will
 * come from the account's purchase record on the server, never from
 * anything stored on the device, so it can't be changed by editing the app.
 *
 * For testing, a plan can be previewed. The preview is kept in
 * sessionStorage: it lasts until the tab or app is closed, never goes
 * into backups, and never changes or removes saved data.
 */

const PREVIEW_KEY = "aequitas-plan-preview";
export const PLAN_CHANGED = "aequitas-plan-changed";

function readPreview() {
  try {
    const id = sessionStorage.getItem(PREVIEW_KEY);
    return id && PLANS[id] ? id : null;
  } catch {
    return null;
  }
}

/*
 * A short string that changes whenever the active plan changes, so React
 * can watch it with useSyncExternalStore.
 */
export function getPlanSnapshot() {
  const preview = readPreview();
  return preview ? `preview:${preview}` : "early-access:pro";
}

export function parsePlanSnapshot(snapshot) {
  const [source, planId] = snapshot.split(":");
  return { source, planId };
}

export function setPlanPreview(planId) {
  try {
    if (planId && PLANS[planId]) sessionStorage.setItem(PREVIEW_KEY, planId);
    else sessionStorage.removeItem(PREVIEW_KEY);
  } catch {
    // sessionStorage unavailable: the preview simply doesn't stick.
  }
  window.dispatchEvent(new Event(PLAN_CHANGED));
}

export function subscribeToPlan(callback) {
  window.addEventListener(PLAN_CHANGED, callback);
  return () => window.removeEventListener(PLAN_CHANGED, callback);
}

/* The active plan id, for code outside React (e.g. automatic check-ins). */
export function getActivePlanId() {
  return parsePlanSnapshot(getPlanSnapshot()).planId;
}
