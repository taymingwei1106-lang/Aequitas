import { useSyncExternalStore } from "react";

import { getPlan } from "../data/plans";
import { getPlanSnapshot, parsePlanSnapshot, subscribeToPlan } from "../services/planStorage";

/*
 * The active plan and what it allows.
 *
 *   const { plan, can, limit, isPreview, isEarlyAccess } = usePlan();
 *   can("pdfReport")       -> true / false
 *   limit("properties")    -> 1, 3 or Infinity
 */
export default function usePlan() {
  const snapshot = useSyncExternalStore(subscribeToPlan, getPlanSnapshot, getPlanSnapshot);
  const { source, planId } = parsePlanSnapshot(snapshot);
  const plan = getPlan(planId);

  return {
    plan,
    isPreview: source === "preview",
    isEarlyAccess: source === "early-access",
    can: (featureId) => Boolean(plan.features[featureId]),
    limit: (limitId) => plan.limits[limitId] ?? Infinity,
  };
}
