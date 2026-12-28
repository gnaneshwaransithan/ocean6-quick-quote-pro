import type { BlackoutRuleInput } from "@/lib/constants/pricing-defaults";
import { enumerateDatesISO, parseISODateUTC } from "@/lib/utils/format";

export interface BlackoutEvaluationResult {
  isBlackoutApplied: boolean;
  matchedRules: Array<{
    name: string;
    markupPercent: number;
    reason: string;
  }>;
  highestMarkupPercent: number | null;
}

function monthDayKey(month: number, day: number): number {
  return month * 100 + day;
}

function dateMatchesRecurringRule(date: Date, rule: BlackoutRuleInput): boolean {
  const sm = rule.startMonth;
  const sd = rule.startDay;
  const em = rule.endMonth;
  const ed = rule.endDay;
  if (!sm || !sd || !em || !ed) return false;

  const current = monthDayKey(date.getUTCMonth() + 1, date.getUTCDate());
  const start = monthDayKey(sm, sd);
  const end = monthDayKey(em, ed);

  if (start <= end) {
    // Same-year range (e.g. Oct 10 – Oct 25)
    return current >= start && current <= end;
  }
  // Year-crossing range (e.g. Dec 20 – Jan 5)
  return current >= start || current <= end;
}

function dateMatchesFixedRule(date: Date, rule: BlackoutRuleInput): boolean {
  if (!rule.startDate || !rule.endDate) return false;
  const start = parseISODateUTC(rule.startDate);
  const end = parseISODateUTC(rule.endDate);
  if (!start || !end) return false;
  return date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
}

function ruleAppliesToLocation(
  rule: BlackoutRuleInput,
  states: string[],
  destinations: string[]
): boolean {
  const ruleState = rule.applicableState?.trim().toLowerCase();
  const ruleDest = rule.applicableDestination?.trim().toLowerCase();

  if (ruleState && ruleState !== "all") {
    const matchesState = states.some((s) => s.trim().toLowerCase() === ruleState);
    if (!matchesState) return false;
  }

  if (ruleDest && ruleDest !== "all") {
    const matchesDest = destinations.some((d) =>
      d.trim().toLowerCase().includes(ruleDest)
    );
    if (!matchesDest) return false;
  }

  return true;
}

/**
 * Evaluates all travel dates (check-in through check-out inclusive) against active blackout rules.
 * - Handles year-crossing recurring ranges (e.g. 20 Dec – 5 Jan).
 * - If ANY travel day matches a rule, the blackout applies to the entire package.
 * - If multiple rules overlap, applies the HIGHEST markup percentage (never combines percentages).
 */
export function evaluateBlackoutRules(params: {
  checkInDate: string;
  checkOutDate: string;
  states: string[];
  destinations: string[];
  rules: BlackoutRuleInput[];
}): BlackoutEvaluationResult {
  const travelDates = enumerateDatesISO(params.checkInDate, params.checkOutDate);
  if (travelDates.length === 0) {
    return {
      isBlackoutApplied: false,
      matchedRules: [],
      highestMarkupPercent: null,
    };
  }

  const matchedRules: BlackoutEvaluationResult["matchedRules"] = [];

  for (const rule of params.rules) {
    if (!rule.isActive) continue;
    if (!ruleAppliesToLocation(rule, params.states, params.destinations)) continue;

    let hitDate: string | null = null;
    for (const iso of travelDates) {
      const dt = parseISODateUTC(iso);
      if (!dt) continue;
      const hit = rule.isRecurringAnnual
        ? dateMatchesRecurringRule(dt, rule)
        : dateMatchesFixedRule(dt, rule);
      if (hit) {
        hitDate = iso;
        break;
      }
    }

    if (hitDate) {
      matchedRules.push({
        name: rule.name,
        markupPercent: rule.markupPercent,
        reason: `Travel date ${hitDate} falls within ${rule.name}`,
      });
    }
  }

  if (matchedRules.length === 0) {
    return {
      isBlackoutApplied: false,
      matchedRules: [],
      highestMarkupPercent: null,
    };
  }

  const highestMarkupPercent = matchedRules.reduce(
    (max, r) => (r.markupPercent > max ? r.markupPercent : max),
    matchedRules[0].markupPercent
  );

  return {
    isBlackoutApplied: true,
    matchedRules,
    highestMarkupPercent,
  };
}
