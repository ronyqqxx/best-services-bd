export type PlanLimits = {
  slug: string;
  listingLimit: number;
  featuredLimit: number;
  bulkLimit: number;
  ocrPageLimit: number;
  canBulkPublish: boolean;
  canOcr: boolean;
};

export const UNLIMITED = -1;

export function remainingQuota(used: number, limit: number) {
  if (limit === UNLIMITED) return UNLIMITED;
  return Math.max(0, limit - used);
}

export function canUseQuota(used: number, limit: number, needed = 1) {
  if (limit === UNLIMITED) return true;
  return used + needed <= limit;
}

export function isPlanActive(expiresAt: Date | null | undefined, now = new Date()) {
  if (!expiresAt) return false;
  return expiresAt.getTime() > now.getTime();
}

export function effectiveLimits(plan: PlanLimits | null | undefined): PlanLimits {
  if (!plan) {
    return {
      slug: "free",
      listingLimit: 3,
      featuredLimit: 0,
      bulkLimit: 0,
      ocrPageLimit: 1,
      canBulkPublish: false,
      canOcr: true,
    };
  }
  return plan;
}
