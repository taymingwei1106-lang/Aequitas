/*
 * Buying a property: the buyer's profile and their shortlist of projects.
 * Saved on this device under "aequitas-buying" (included in backups, like
 * every "aequitas-" key).
 *
 *   { profile: {...}, projects: [{ id, name, price, ... , boughtAt? }] }
 */
const KEY = "aequitas-buying";
const DRAFT_KEY = "aequitas-property-draft";

export function getBuying() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "null");
    return {
      profile: data?.profile && typeof data.profile === "object" ? data.profile : {},
      projects: Array.isArray(data?.projects) ? data.projects : [],
    };
  } catch {
    return { profile: {}, projects: [] };
  }
}

function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function hasBuyingProfile() {
  const { profile } = getBuying();
  return Boolean(profile.purpose);
}

export function saveBuyingProfile(profile) {
  const data = getBuying();
  write({ ...data, profile: { ...profile, updatedAt: new Date().toISOString() } });
}

export function saveShortlistProject(project) {
  const data = getBuying();
  const now = new Date().toISOString();
  const exists = project.id && data.projects.some((p) => p.id === project.id);
  const projects = exists
    ? data.projects.map((p) => (p.id === project.id ? { ...p, ...project, updatedAt: now } : p))
    : [...data.projects, { ...project, id: `bp-${Date.now()}`, createdAt: now }];
  write({ ...data, projects });
}

export function deleteShortlistProject(id) {
  const data = getBuying();
  write({ ...data, projects: data.projects.filter((p) => p.id !== id) });
}

/* Projects still being considered (not yet bought). */
export function activeProjects(projects) {
  return projects.filter((p) => !p.boughtAt);
}

/*
 * "I bought this one": the project becomes a new-property draft for the
 * Add property form, filled in with what the shortlist already knows.
 * Returns false (and changes nothing) if another unsaved property draft
 * exists and replace is false.
 */
export function startPropertyFromProject(project, figures, assumptions, replace = false) {
  try {
    const existing = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (existing?.form && existing.source !== "shortlist" && !replace) return false;
  } catch {
    /* unreadable draft: replace it */
  }
  const text = (n) => (n ? String(Math.round(n * 100) / 100) : "");
  const draft = {
    source: "shortlist",
    form: {
      projectName: project.name || "",
      purchasePrice: text(figures.price),
      originalLoanAmount: text(figures.loan),
      outstandingLoan: text(figures.loan),
      interestRate: text(assumptions.rate),
      loanTenureYears: text(assumptions.tenureYears),
      monthlyInstalment: text(figures.instalment),
      monthlyRental: text(figures.rent),
    },
    expenseRows: figures.maintenance
      ? [{ id: `expense-${Date.now()}`, type: "maintenanceFee", amount: text(figures.maintenance), remarks: "Monthly maintenance fee" }]
      : undefined,
    step: 1,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  const data = getBuying();
  write({
    ...data,
    projects: data.projects.map((p) => (p.id === project.id ? { ...p, boughtAt: new Date().toISOString() } : p)),
  });
  return true;
}
