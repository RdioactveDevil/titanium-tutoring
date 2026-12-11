// Pure rules for enrolment date ranges and terms. No I/O.

type Span = { id: string; starts_on: string; ends_on: string | null };

/**
 * The first of `existing` (one student's enrolments in one class) whose inclusive date range
 * overlaps [startsOn, endsOn ?? forever], ignoring `ignoreId`. Matches the DB exclusion constraint.
 */
export function overlappingEnrolment<T extends Span>(existing: T[], startsOn: string, endsOn: string | null = null, ignoreId?: string): T | null {
  for (const e of existing) {
    if (e.id === ignoreId) continue;
    const startsBeforeOurEnd = endsOn === null || e.starts_on <= endsOn;
    const endsAfterOurStart = e.ends_on === null || e.ends_on >= startsOn;
    if (startsBeforeOurEnd && endsAfterOurStart) return e;
  }
  return null;
}

/**
 * Ending enrolments "today" (archived class, inactive student or family): open or later-ending
 * enrolments that have started get ends_on = today; ones that haven't started yet are removed,
 * since an end date before the start is not a valid enrolment.
 */
export function endOpenPlan(enrolments: Span[], today: string): { end: string[]; remove: string[] } {
  const end: string[] = [];
  const remove: string[] = [];
  for (const e of enrolments) {
    if (e.ends_on !== null && e.ends_on <= today) continue;
    if (e.starts_on > today) remove.push(e.id);
    else end.push(e.id);
  }
  return { end, remove };
}

/** Why a term can't be deleted, or null. Started terms and terms with fee overrides carry money. */
export function termDeleteBlock(term: { starts_on: string | null }, today: string, hasOverrides: boolean): string | null {
  if (term.starts_on !== null && term.starts_on <= today) {
    return "This term has started, so its fees are already charged. Edit its dates instead of deleting it.";
  }
  if (hasOverrides) return "Some enrolments have a fee override for this term. Remove those overrides on the class page first.";
  return null;
}
