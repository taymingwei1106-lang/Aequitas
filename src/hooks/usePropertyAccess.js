import { useSyncExternalStore } from "react";

import { getPlanSnapshot, subscribeToPlan } from "../services/planStorage";
import { ACCESS_KEY, getPropertyAccess } from "../services/propertyAccess";

function snapshot() {
  let choices = "";
  try {
    choices = localStorage.getItem(ACCESS_KEY) || "";
  } catch {
    // unavailable: defaults apply
  }
  return `${getPlanSnapshot()}|${choices}`;
}

/*
 * Which properties are editable under the active plan. Re-renders when the
 * plan or the choice of editable properties changes.
 */
export default function usePropertyAccess() {
  useSyncExternalStore(subscribeToPlan, snapshot, snapshot);
  return getPropertyAccess();
}
