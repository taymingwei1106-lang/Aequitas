/*
 * Investor goals, stored in this browser under "aequitas-goals"
 * (included in backups, like every "aequitas-" key).
 *
 * [{ id, type, target, targetYear, createdAt }]
 */

const GOALS_KEY = "aequitas-goals";
export const GOALS_CHANGED = "aequitas-goals-changed";

export function getGoals() {
  try {
    const parsed = JSON.parse(localStorage.getItem(GOALS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(goals) {
  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  } catch {
    // Storage full or unavailable: the change simply isn't kept.
  }
  window.dispatchEvent(new Event(GOALS_CHANGED));
}

const newId = () => `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function saveGoal(goal) {
  const goals = getGoals();
  if (goal.id) {
    write(goals.map((g) => (g.id === goal.id ? { ...g, ...goal } : g)));
    return goal.id;
  }
  const id = newId();
  write([...goals, { ...goal, id, createdAt: new Date().toISOString() }]);
  return id;
}

export function deleteGoal(id) {
  write(getGoals().filter((g) => g.id !== id));
}
