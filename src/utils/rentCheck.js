import { getCurrentTenancy } from "./tenancies";

/*
 * Rent check: compares a unit's rent with rental listings of similar units
 * in the same project, added by the investor (later: found automatically).
 *
 * Listings are asking rents, not agreed rents. Nothing here is invented:
 * every figure comes from the investor's own entries or the listings they
 * added, and suggestions are only made when the listings support them.
 *
 * Stored on the property (all optional, added in this version):
 *   unitSqft, unitBedrooms, unitFurnishing ("bare" | "partly" | "fully")
 *   rentListings: [{ id, rent, sqft, bedrooms, furnishing, source, addedAt }]
 *   furnishingQuote: the investor's own quote to furnish, for payback
 */

export const FURNISHING = [
  { id: "bare", label: "Unfurnished" },
  { id: "partly", label: "Partly furnished" },
  { id: "fully", label: "Fully furnished" },
];

const FURNISHING_ORDER = ["bare", "partly", "fully"];

export function furnishingLabel(id) {
  return FURNISHING.find((f) => f.id === id)?.label || "Furnishing not set";
}

const num = (value) => {
  const n = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export function getUnit(property) {
  return {
    sqft: num(property?.unitSqft),
    bedrooms: property?.unitBedrooms ?? "",
    furnishing: property?.unitFurnishing || "",
  };
}

export function getRentListings(property) {
  return Array.isArray(property?.rentListings) ? property.rentListings : [];
}

/* The rent being compared: the current tenant's agreed rent, else the rent on the property. */
export function currentRent(property) {
  const tenancy = getCurrentTenancy(property);
  if (tenancy && num(tenancy.rent) > 0) return { amount: num(tenancy.rent), source: "tenant" };
  if (num(property?.monthlyRental) > 0) return { amount: num(property.monthlyRental), source: "property" };
  return { amount: 0, source: null };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/*
 * Reads a pasted listing (e.g. copied from iProperty, PropertyGuru or Mudah)
 * and picks out what it can. Anything not found is left empty for the
 * investor to fill in; nothing is guessed.
 */
export function parseListingText(text = "") {
  const t = String(text);
  const rentMatch = t.match(/RM\s*([\d,]+(?:\.\d+)?)/i);
  const sqftMatch = t.match(/([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*ft\.?|sqft|sf\b|square\s*feet|kaki\s*persegi)/i);
  const bedMatch = t.match(/(\d+)\s*(?:\+\s*\d+\s*)?(?:bed(?:room)?s?\b|br\b|bilik)/i);
  const linkMatch = t.match(/https?:\/\/\S+/i);
  let furnishing = "";
  if (/fully[\s-]*furnished/i.test(t)) furnishing = "fully";
  else if (/(partly|partially|semi)[\s-]*furnished/i.test(t)) furnishing = "partly";
  else if (/unfurnished|\bbare\b|not furnished/i.test(t)) furnishing = "bare";
  return {
    rent: rentMatch ? rentMatch[1].replace(/,/g, "") : "",
    sqft: sqftMatch ? sqftMatch[1].replace(/,/g, "") : "",
    bedrooms: bedMatch ? bedMatch[1] : "",
    furnishing,
    source: linkMatch ? linkMatch[0] : "",
  };
}

/*
 * The comparison. Returns what can honestly be said with the listings
 * added so far:
 *   status: "empty" | "ready"
 *   basis: listings used, and whether they match the unit's furnishing
 *   range: RM per sqft (low, median, high) and, with the unit's size, in RM
 *   yours: the unit's RM per sqft and how far it is from the median
 *   furnishingUplift: per better furnishing level, the monthly difference
 *   showQuote: whether a furnishing quote would add anything
 *   suggestions: [{ tone, title, text }]
 */
export function analyseRent(property) {
  const unit = getUnit(property);
  const rent = currentRent(property);
  const listings = getRentListings(property).filter((l) => num(l.rent) > 0 && num(l.sqft) > 0);

  if (!listings.length) return { status: "empty", unit, rent, listings };

  const sameFurnishing = unit.furnishing ? listings.filter((l) => l.furnishing === unit.furnishing) : [];
  const matched = sameFurnishing.length >= 2;
  const basis = matched ? sameFurnishing : listings;
  const psf = basis.map((l) => num(l.rent) / num(l.sqft));
  const range = {
    low: Math.min(...psf),
    median: median(psf),
    high: Math.max(...psf),
    count: basis.length,
  };
  if (unit.sqft > 0) {
    range.rentLow = range.low * unit.sqft;
    range.rentMedian = range.median * unit.sqft;
    range.rentHigh = range.high * unit.sqft;
  }

  let yours = null;
  if (rent.amount > 0 && unit.sqft > 0) {
    const yourPsf = rent.amount / unit.sqft;
    const diffPct = ((yourPsf - range.median) / range.median) * 100;
    yours = {
      psf: yourPsf,
      diffPct,
      position: diffPct < -5 ? "below" : diffPct > 5 ? "above" : "inline",
    };
  }

  // What each better furnishing level rents for, from listings of that level in the project.
  const medianPsfFor = (level) => {
    const group = listings.filter((l) => l.furnishing === level);
    return group.length ? { psf: median(group.map((l) => num(l.rent) / num(l.sqft))), count: group.length } : null;
  };
  const furnishingUplift = [];
  if (unit.furnishing && unit.sqft > 0) {
    const currentLevel = medianPsfFor(unit.furnishing);
    const currentPsf = currentLevel?.psf ?? yours?.psf ?? null;
    if (currentPsf) {
      FURNISHING_ORDER.slice(FURNISHING_ORDER.indexOf(unit.furnishing) + 1).forEach((level) => {
        const better = medianPsfFor(level);
        if (!better) return;
        const monthly = (better.psf - currentPsf) * unit.sqft;
        if (monthly > 0) furnishingUplift.push({ level, monthly, count: better.count });
      });
    }
  }

  const quote = num(property?.furnishingQuote);
  const suggestions = [];

  // Furnishing: worth showing when the rent is below or level with the market, and listings show a gap.
  const best = furnishingUplift[furnishingUplift.length - 1];
  if (best && (yours?.position === "below" || yours?.position === "inline")) {
    const payback = quote > 0 ? Math.ceil(quote / best.monthly) : null;
    suggestions.push({
      tone: "info",
      title: `${furnishingLabel(best.level)} units here are listed about RM ${Math.round(best.monthly).toLocaleString("en-MY")} a month higher`,
      text:
        payback !== null
          ? `With your quote of RM ${quote.toLocaleString("en-MY")}, that would pay back in about ${payback} months, if a tenant agrees to a similar rent. Furnished units also tend to let faster.`
          : "Add a quote to furnish below to see how long it would take to pay back. Furnished units also tend to let faster.",
    });
  }

  if (yours?.position === "below") {
    suggestions.push({
      tone: "warning",
      title: "Your rent is below similar listings",
      text: `At renewal or the next tenancy, a rent nearer RM ${Math.round(range.rentMedian).toLocaleString("en-MY")} may be achievable. Listings are asking rents, so check how long they've been up. Fresh paint, small repairs and good photos also help a unit hold its rent.`,
    });
  } else if (yours?.position === "inline") {
    suggestions.push({
      tone: "good",
      title: "Your rent is in line with similar listings",
      text: "Nothing needs to change. Keep the unit in good repair so it stays that way at renewal.",
    });
  } else if (yours?.position === "above") {
    suggestions.push({
      tone: "good",
      title: "Your rent is above similar listings",
      text: "Your unit is doing well. A reliable tenant at this rent is worth keeping; a large increase at renewal could cost more in empty months than it adds.",
    });
  }

  if (!matched && unit.furnishing) {
    suggestions.push({
      tone: "note",
      title: "Compared with all furnishing types",
      text: `Add at least 2 ${furnishingLabel(unit.furnishing).toLowerCase()} listings to compare like with like.`,
    });
  }
  if (basis.length < 3) {
    suggestions.push({
      tone: "note",
      title: "A few more listings will firm this up",
      text: "Three or more similar listings give a more reliable range.",
    });
  }

  // Lead with where the rent stands, then what could improve it, then notes on the data.
  const order = { warning: 0, good: 0, info: 1, note: 2 };
  suggestions.sort((a, b) => order[a.tone] - order[b.tone]);

  const showQuote = Boolean(best) && (yours?.position === "below" || yours?.position === "inline");

  return {
    status: "ready",
    unit,
    rent,
    listings,
    basis: { matched, count: basis.length },
    range,
    yours,
    furnishingUplift,
    showQuote,
    suggestions,
  };
}
