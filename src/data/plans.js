/*
 * Aequitas plans: the one place that says what each plan allows.
 *
 * To change a limit or a price, change it here; every screen reads from
 * this file. Prices are proposals: nothing is on sale yet, and until
 * accounts and payments exist everyone gets full access (see
 * services/planStorage.js).
 *
 * Limits stop something new being added. Nothing saved is ever hidden or
 * deleted: if someone has more than their plan allows (a subscription
 * ended, a bigger backup was restored), the extra properties become
 * read-only and extra goals are paused (services/propertyAccess.js).
 */

export const PLAN_ORDER = ["free", "starter", "pro"];

/*
 * Launch gift: when paid plans go on sale, people who used Aequitas during
 * early access get this plan free. (Applied by the account system once it
 * exists; until then everyone has full access.)
 */
export const LAUNCH_GIFT_PLAN = "starter";

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    priceLabel: "RM 0",
    priceNote: "Free for good",
    summary: "One property, fully tracked.",
    limits: { properties: 1, documents: 10, rentListings: 3, rentSearches: 1, goals: 1, shortlist: 3 },
    features: { taxExport: false, pdfReport: false, hideShareMark: false },
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceLabel: "RM 79",
    priceNote: "One-time payment",
    summary: "Up to 3 properties, with tax and report tools.",
    limits: { properties: 3, documents: 100, rentListings: 10, rentSearches: 5, goals: 3, shortlist: 10 },
    features: { taxExport: true, pdfReport: true, hideShareMark: true },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "RM 199",
    priceNote: "One-time payment",
    summary: "Unlimited properties and every tool.",
    limits: { properties: Infinity, documents: Infinity, rentListings: Infinity, rentSearches: 30, goals: Infinity, shortlist: Infinity },
    features: { taxExport: true, pdfReport: true, hideShareMark: true },
  },
};

/*
 * Pro can also be paid for as a subscription instead of once. It unlocks
 * exactly what Pro does. When a subscription ends, the account goes back
 * to the Free limits (or the launch gift's): nothing saved is lost, and
 * properties over the limit become read-only.
 */
export const PRO_SUBSCRIPTION = {
  id: "pro-subscription",
  name: "Pro Subscription",
  unlocks: "pro",
  summary: "Everything in Pro, paid monthly or yearly.",
  billing: {
    monthly: { id: "monthly", label: "Monthly", price: 12.9, priceLabel: "RM 12.90", per: "a month" },
    yearly: { id: "yearly", label: "Yearly", price: 72, priceLabel: "RM 72", per: "a year" },
  },
};

// Yearly price as a monthly figure, and how much less than paying monthly.
export function yearlySaving(subscription = PRO_SUBSCRIPTION) {
  const { monthly, yearly } = subscription.billing;
  return {
    perMonth: yearly.price / 12,
    percentOff: Math.round((1 - yearly.price / (monthly.price * 12)) * 100),
  };
}

// What each locked feature is called and does, for upgrade messages.
export const FEATURES = {
  taxExport: {
    name: "Excel export",
    description: "Download the year's rental income and deductions as an Excel file for filing or your tax agent.",
  },
  pdfReport: {
    name: "Property report",
    description: "A one-page summary of a property to save as PDF for a bank, a partner or your records.",
  },
  hideShareMark: {
    name: "Share card without the Aequitas line",
    description: "Remove the \"Tracked with Aequitas\" line from your share card.",
  },
};

export const LIMITS = {
  properties: { name: "properties", one: "property", many: "properties" },
  documents: { name: "documents", one: "file", many: "files" },
  // Rent check: listings compared per property.
  rentListings: { name: "rent check listings", one: "listing", many: "listings" },
  // Automatic rent searches a month (coming with accounts; each search costs money to run).
  rentSearches: { name: "automatic rent searches", one: "search", many: "searches" },
  goals: { name: "goals", one: "goal", many: "goals" },
  // Buying: projects on the shortlist being compared.
  shortlist: { name: "shortlisted projects", one: "project", many: "projects" },
};

// Rows for the plan comparison on the Plans page.
export const INCLUDED_IN_ALL = [
  "Monthly check-ins, rent tracking and reminders",
  "Assessment, loan checks, forecasts and timeline",
  "Calculators and investor guides",
  "Tenant and deposit records, yearly bills",
  "Rent check against listings in your project",
  "Loan instalment worked out for you",
  "Tax summary on screen",
  "Backups to a file you keep",
  "Buying: what you can afford, and side-by-side comparison",
];

export function getPlan(id) {
  return PLANS[id] || PLANS.pro;
}

export function formatLimit(value, limitId) {
  const words = LIMITS[limitId];
  if (!Number.isFinite(value)) return `Unlimited ${words.many}`;
  return `${value} ${value === 1 ? words.one : words.many}`;
}

// The cheapest plan that has a feature switched on.
export function cheapestPlanWith(featureId) {
  return PLAN_ORDER.map((id) => PLANS[id]).find((plan) => plan.features[featureId]) || PLANS.pro;
}

// The cheapest plan whose limit allows `count` of something.
export function cheapestPlanAllowing(limitId, count) {
  return PLAN_ORDER.map((id) => PLANS[id]).find((plan) => plan.limits[limitId] >= count) || PLANS.pro;
}
