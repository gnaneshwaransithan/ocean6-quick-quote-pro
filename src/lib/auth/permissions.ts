export type RoleName = "SUPER_ADMIN" | "MANAGER" | "SALES_EXECUTIVE";

export function canViewInternalFinancials(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canManagePricing(role: RoleName): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageBlackouts(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canManageUsers(role: RoleName): boolean {
  return role === "SUPER_ADMIN";
}

export function canViewAuditLogs(role: RoleName): boolean {
  return role === "SUPER_ADMIN";
}

export function canViewAllQuotations(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canApproveDiscount(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canOverrideRates(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canExportData(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canArchiveQuotations(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

export function canViewFinancialAnalytics(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER";
}

/**
 * Strips confidential internal costing, markup, and profit fields when returning
 * quotation records to unauthorised roles (SALES_EXECUTIVE).
 */
export function sanitizeQuotationForRole<T extends Record<string, unknown>>(
  quotation: T,
  role: RoleName
): Partial<T> {
  if (canViewInternalFinancials(role)) {
    return quotation;
  }

  const redacted = { ...quotation };
  const sensitiveKeys = [
    "accommodationCost",
    "extraBedCost",
    "mealPlanCost",
    "baseVehicleDailyRate",
    "adjustedVehicleDailyRate",
    "regionalSurchargeAmount",
    "transportCost",
    "additionalCostTotal",
    "internalCost",
    "appliedMarkupPercent",
    "markupAmount",
    "grossProfit",
    "grossProfitMargin",
    "actualMarkupPercent",
    "costingSnapshot",
  ];

  for (const key of sensitiveKeys) {
    delete redacted[key];
  }

  return redacted;
}
