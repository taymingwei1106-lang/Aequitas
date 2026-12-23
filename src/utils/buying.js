import { estimatePurchaseCosts, loanStampDuty, monthlyInstalment, transferStampDuty } from "./purchaseCostEstimate";

/*
 * Buying a property: what someone can afford, what each project on their
 * shortlist would cost them, and how the projects compare against the
 * priorities they chose.
 *
 * Everything is an estimate from the figures the buyer enters plus a few
 * stated assumptions (rate, how much of income banks allow for repayments,
 * tenure). Nothing here is a bank's decision or advice to buy.
 *
 * Rules used:
 *  - Loan margin: banks commonly lend up to 90% for a first or second home;
 *    Bank Negara caps the third and later housing loans at 70%.
 *  - Debt service ratio (DSR): banks look at all monthly debt repayments as
 *    a share of net income. Limits vary by bank and income, commonly
 *    60–70%; the buyer sets the figure.
 *  - Tenure: up to 35 years, usually ending by age 70.
 *  - First-home stamp duty (Budget 2027 proposal, SPAs signed 2027–2030,
 *    Malaysian citizens): no duty on the transfer or loan agreement up to
 *    RM500,000; for RM500,001–750,000 the first RM500,000 is exempt and
 *    the rest is halved. Above RM750,000 there is no exemption.
 */

export const DEFAULT_ASSUMPTIONS = { rate: 4.2, dsr: 60, tenureYears: 35 };

export const PURPOSES = {
  own: { id: "own", label: "A home to live in", short: "To live in" },
  invest: { id: "invest", label: "An investment to rent out", short: "To rent out" },
  both: { id: "both", label: "Live in now, rent out later", short: "Live in, rent later" },
};

export const PROPERTY_TYPES = ["Condominium", "Serviced apartment", "Apartment", "Landed house", "Townhouse", "Other"];

/* What a buyer can rank projects by. better: which end is better. */
export const CRITERIA = {
  monthly: { id: "monthly", label: "Lower monthly cost", short: "Monthly cost", better: "low" },
  price: { id: "price", label: "Lower price", short: "Price", better: "low" },
  cashflow: { id: "cashflow", label: "Better cashflow if rented", short: "Cashflow", better: "high" },
  yield: { id: "yield", label: "Higher rental yield", short: "Yield", better: "high" },
  liked: { id: "liked", label: "How much you liked it", short: "Your rating", better: "high" },
  size: { id: "size", label: "More space", short: "Size", better: "high" },
  psf: { id: "psf", label: "Lower price per sq ft", short: "Price per sq ft", better: "low" },
  upfront: { id: "upfront", label: "Less cash up front", short: "Cash up front", better: "low" },
  tenure: { id: "tenure", label: "Freehold or a long lease", short: "Tenure", better: "high" },
};

export const DEFAULT_PRIORITIES = {
  own: ["monthly", "liked", "size"],
  invest: ["cashflow", "yield", "psf"],
  both: ["monthly", "cashflow", "liked"],
};

const WEIGHTS = [3, 2, 1];

const num = (value) => {
  const n = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const has = (value) => value !== "" && value !== null && value !== undefined && Number.isFinite(Number(value));
const round = (n) => Math.round(n * 100) / 100;

export function assumptionsFor(profile = {}) {
  const rate = has(profile.rate) && num(profile.rate) > 0 ? num(profile.rate) : DEFAULT_ASSUMPTIONS.rate;
  const dsr = has(profile.dsr) && num(profile.dsr) > 0 ? num(profile.dsr) : DEFAULT_ASSUMPTIONS.dsr;
  let tenureYears = has(profile.tenureYears) && num(profile.tenureYears) > 0 ? num(profile.tenureYears) : DEFAULT_ASSUMPTIONS.tenureYears;
  const age = num(profile.age);
  // Loans usually end by 70.
  if (age > 0) tenureYears = Math.max(5, Math.min(tenureYears, 70 - age));
  const loansNow = num(profile.housingLoans);
  const margin = loansNow >= 2 ? 0.7 : 0.9;
  return { rate, dsr, tenureYears, margin, thirdLoan: loansNow >= 2 };
}

export function prioritiesFor(profile = {}) {
  const chosen = (profile.priorities || []).filter((id) => CRITERIA[id]).slice(0, 3);
  return chosen.length ? chosen : DEFAULT_PRIORITIES[profile.purpose] || DEFAULT_PRIORITIES.own;
}

/* Stamp duty on the transfer and the loan, with the first-home exemption if it applies. */
export function stampDutyFor(price, loan, firstHome) {
  const transfer = transferStampDuty(price, "local");
  const onLoan = loanStampDuty(loan);
  if (!firstHome || price > 750000) return { transfer, loan: onLoan, exempted: 0 };
  if (price <= 500000) return { transfer: 0, loan: 0, exempted: round(transfer + onLoan) };
  const transferAbove = (transfer - transferStampDuty(500000, "local")) * 0.5;
  const exemptShare = (500000 + 0.5 * (price - 500000)) / price;
  const loanDue = onLoan * (1 - exemptShare);
  return { transfer: round(transferAbove), loan: round(loanDue), exempted: round(transfer + onLoan - transferAbove - loanDue) };
}

/* Cash needed to buy at `price`: down payment, stamp duty and legal fees. */
export function upfrontFor(price, profile = {}) {
  const { margin } = assumptionsFor(profile);
  const loan = round(price * margin);
  const legal = estimatePurchaseCosts({ price, loan }).legalFees;
  const duty = stampDutyFor(price, loan, Boolean(profile.firstHome));
  const downPayment = round(price - loan);
  return {
    loan,
    downPayment,
    legal,
    transferDuty: duty.transfer,
    loanDuty: duty.loan,
    exempted: duty.exempted,
    total: round(downPayment + legal + duty.transfer + duty.loan),
  };
}

function loanForInstalment(instalment, ratePercent, years) {
  if (!(instalment > 0)) return 0;
  const n = Math.round(years * 12);
  const r = ratePercent / 100 / 12;
  return r > 0 ? (instalment * (1 - Math.pow(1 + r, -n))) / r : instalment * n;
}

/*
 * What the buyer can likely afford. Each limit is only worked out when its
 * figures were entered; maxPrice is the lower of the two.
 */
export function affordability(profile = {}) {
  const a = assumptionsFor(profile);
  const income = num(profile.netIncome);
  const commitments = num(profile.commitments);
  const result = { ...a, income, commitments, maxInstalment: null, maxLoan: null, priceByIncome: null, priceByCash: null };

  if (income > 0) {
    result.maxInstalment = Math.max(0, round((income * a.dsr) / 100 - commitments));
    result.maxLoan = round(loanForInstalment(result.maxInstalment, a.rate, a.tenureYears));
    result.priceByIncome = Math.floor(result.maxLoan / a.margin / 1000) * 1000;
  }
  if (has(profile.cash) && profile.cash !== "") {
    const cash = num(profile.cash);
    let lo = 0;
    let hi = 20000000;
    for (let i = 0; i < 50; i += 1) {
      const mid = (lo + hi) / 2;
      if (upfrontFor(mid, profile).total <= cash) lo = mid;
      else hi = mid;
    }
    result.priceByCash = Math.floor(lo / 1000) * 1000;
    result.cash = cash;
  }
  const limits = [
    ["income", result.priceByIncome],
    ["cash", result.priceByCash],
  ].filter(([, v]) => v !== null);
  if (limits.length) {
    const [by, value] = limits.reduce((m, l) => (l[1] < m[1] ? l : m));
    result.maxPrice = value;
    result.limitedBy = limits.length > 1 ? by : null;
  } else {
    result.maxPrice = null;
  }
  return result;
}

/* Everything worked out for one project. */
export function projectFigures(project, profile = {}) {
  const a = assumptionsFor(profile);
  const price = num(project.price);
  const size = num(project.sizeSqft);
  const maintenance = num(project.maintenance);
  const rent = num(project.expectedRent);
  const income = num(profile.netIncome);
  const commitments = num(profile.commitments);

  const up = upfrontFor(price, profile);
  const instalment = price > 0 ? monthlyInstalment(up.loan, a.rate, a.tenureYears) || 0 : 0;
  const monthlyOwn = round(instalment + maintenance);
  const cashflow = rent > 0 ? round(rent - instalment - maintenance) : null;
  const grossYield = rent > 0 && price > 0 ? (rent * 12 * 100) / price : null;
  const psf = size > 0 && price > 0 ? price / size : null;
  const dsrAfter = income > 0 ? ((commitments + instalment) / income) * 100 : null;
  const lease = num(project.leaseYearsLeft);
  const tenureScore = project.tenure === "freehold" ? 1 : project.tenure === "leasehold" ? (lease > 0 ? Math.min(1, lease / 99) : 0.5) : null;
  const liked = num(project.liked) || null;

  return {
    price,
    size: size || null,
    maintenance,
    rent: rent || null,
    loan: up.loan,
    upfront: up,
    instalment,
    monthlyOwn,
    cashflow,
    grossYield,
    psf,
    maintenancePsf: size > 0 && maintenance > 0 ? maintenance / size : null,
    dsrAfter,
    tenureScore,
    liked,
  };
}

const rm = (n) => `RM ${Math.round(Math.abs(n)).toLocaleString("en-MY")}`;

/* Plain warnings and notes for one project. tone: off | close | info */
export function projectFlags(project, figures, profile = {}, afford = affordability(profile)) {
  const flags = [];
  const budget = num(profile.budget);
  const purpose = profile.purpose || "own";
  if (budget > 0 && figures.price > budget) flags.push({ tone: "off", text: `${rm(figures.price - budget)} above your budget` });
  if (figures.dsrAfter !== null && figures.dsrAfter > afford.dsr) {
    flags.push({
      tone: "off",
      text: `Repayments would be ${Math.round(figures.dsrAfter)}% of your income, above the ${afford.dsr}% you set`,
    });
  }
  if (afford.cash !== undefined && figures.upfront.total > afford.cash) {
    flags.push({ tone: "off", text: `Needs ${rm(figures.upfront.total)} up front; you have ${rm(afford.cash)}` });
  }
  if (purpose !== "own") {
    if (figures.cashflow === null) flags.push({ tone: "info", text: "Add the expected rent to see cashflow and yield" });
    else if (figures.cashflow < 0) flags.push({ tone: "close", text: `Costs ${rm(figures.cashflow)} a month more than the rent` });
  }
  if (project.tenure === "leasehold") {
    const left = num(project.leaseYearsLeft);
    flags.push({
      tone: left > 0 && left < 60 ? "close" : "info",
      text: left > 0 ? `Leasehold, ${left} years left` : "Leasehold: add the years left on the lease",
    });
  }
  if (project.status === "construction") {
    flags.push({ tone: "info", text: `Under construction${project.completionYear ? `, ready ${project.completionYear}` : ""}: no rent until then` });
  }
  return flags;
}

function criterionValue(id, f) {
  switch (id) {
    case "monthly":
      return f.price > 0 ? f.monthlyOwn : null;
    case "price":
      return f.price || null;
    case "cashflow":
      return f.cashflow;
    case "yield":
      return f.grossYield;
    case "liked":
      return f.liked;
    case "size":
      return f.size;
    case "psf":
      return f.psf;
    case "upfront":
      return f.price > 0 ? f.upfront.total : null;
    case "tenure":
      return f.tenureScore;
    default:
      return null;
  }
}

/*
 * Score every project 0–100 on the buyer's priorities (weights 3, 2, 1).
 * Each criterion is scaled from the worst to the best project on the
 * shortlist; a missing figure scores 0 for that criterion.
 */
export function compareProjects(projects, profile = {}) {
  const afford = affordability(profile);
  const priorities = prioritiesFor(profile);
  const rows = projects.map((project) => {
    const figures = projectFigures(project, profile);
    return { project, figures, flags: projectFlags(project, figures, profile, afford) };
  });

  const best = {};
  Object.keys(CRITERIA).forEach((id) => {
    const values = rows.map((r) => criterionValue(id, r.figures)).filter((v) => v !== null && v !== undefined);
    if (!values.length) return;
    const top = CRITERIA[id].better === "low" ? Math.min(...values) : Math.max(...values);
    best[id] = rows.filter((r) => criterionValue(id, r.figures) === top).map((r) => r.project.id);
  });

  rows.forEach((row) => {
    const parts = {};
    let total = 0;
    let weights = 0;
    priorities.forEach((id, index) => {
      const w = WEIGHTS[index] || 1;
      const values = rows.map((r) => criterionValue(id, r.figures)).filter((v) => v !== null && v !== undefined);
      const v = criterionValue(id, row.figures);
      let score = 0;
      if (v !== null && v !== undefined && values.length) {
        const min = Math.min(...values);
        const max = Math.max(...values);
        score = max === min ? 1 : CRITERIA[id].better === "low" ? (max - v) / (max - min) : (v - min) / (max - min);
      }
      parts[id] = score;
      total += score * w;
      weights += w;
    });
    row.parts = parts;
    row.score = weights ? Math.round((total / weights) * 100) : 0;
    row.blocked = row.flags.some((f) => f.tone === "off");
  });

  const ranked = [...rows].sort((a, b) => Number(a.blocked) - Number(b.blocked) || b.score - a.score);
  return { rows: ranked, priorities, best, afford };
}

/* A detailed prompt for an AI assistant, built from the shortlist. */
export function buildAiPrompt(projects, profile = {}) {
  const { rows, priorities, afford } = compareProjects(projects, profile);
  const purpose = PURPOSES[profile.purpose]?.label || "Not stated";
  const lines = [];
  lines.push("I'm deciding which property to buy in Malaysia. Please help me compare my shortlist.");
  lines.push("");
  lines.push("About me:");
  lines.push(`- Buying for: ${purpose}`);
  if (num(profile.budget)) lines.push(`- Budget: ${rm(num(profile.budget))}`);
  if (afford.income) lines.push(`- Net monthly income: ${rm(afford.income)}; existing monthly debt repayments: ${rm(afford.commitments)}`);
  if (afford.cash !== undefined) lines.push(`- Cash available for the down payment and costs: ${rm(afford.cash)}`);
  lines.push(`- First home: ${profile.firstHome ? "yes" : "no"}; existing housing loans: ${num(profile.housingLoans) >= 2 ? "2 or more" : num(profile.housingLoans)}`);
  if (profile.timeline) lines.push(`- Timeline: ${profile.timeline}`);
  if (profile.mustHaves) lines.push(`- Must-haves: ${profile.mustHaves}`);
  lines.push(`- My priorities, most important first: ${priorities.map((id) => CRITERIA[id].label.toLowerCase()).join("; ")}`);
  lines.push(
    `- Assumptions used below: ${Math.round(afford.margin * 100)}% loan, ${afford.rate}% interest over ${afford.tenureYears} years.`
  );
  lines.push("");
  lines.push("Projects I've visited:");
  rows.forEach(({ project: p, figures: f }, i) => {
    const bits = [
      `${i + 1}. ${p.name || "Unnamed"}${p.area ? `, ${p.area}` : ""}${p.type ? ` (${p.type})` : ""}`,
      `   Price ${rm(f.price)}${f.size ? `, ${f.size.toLocaleString("en-MY")} sq ft (RM ${Math.round(f.psf)} psf)` : ""}`,
      `   ${p.tenure ? (p.tenure === "freehold" ? "Freehold" : `Leasehold${p.leaseYearsLeft ? `, ${p.leaseYearsLeft} years left` : ""}`) : "Tenure not noted"}; ${p.status === "construction" ? `under construction${p.completionYear ? `, ready ${p.completionYear}` : ""}` : "completed"}${p.developer ? `; developer ${p.developer}` : ""}`,
      `   Maintenance ${f.maintenance ? `${rm(f.maintenance)}/month` : "not noted"}; expected rent ${f.rent ? `${rm(f.rent)}/month` : "not noted"}`,
      `   My estimates: instalment ${rm(f.instalment)}/month, cash up front ${rm(f.upfront.total)}${f.cashflow !== null ? `, cashflow if rented ${f.cashflow < 0 ? "-" : "+"}${rm(f.cashflow)}/month, gross yield ${f.grossYield.toFixed(2)}%` : ""}`,
    ];
    if (p.liked) bits.push(`   How much I liked it: ${p.liked}/5`);
    if (p.notes) bits.push(`   My notes: ${p.notes}`);
    lines.push(...bits);
  });
  lines.push("");
  lines.push(
    "Please compare them on what my figures can't show: location and access, the developer's track record, build quality, rental demand and competing supply nearby, resale prospects, and anything in my notes. Point out risks I may have missed and what I should check before signing. Ask me questions if something important is missing."
  );
  return lines.join("\n");
}
