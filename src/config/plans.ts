export type PlanType = 'free' | 'pro';

export interface PlanLimits {
  maxTopics: number;
  maxSourcesPerTopic: number;
  digestFrequency: ('daily' | 'weekly')[];
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    maxTopics: 1,
    maxSourcesPerTopic: 1,
    digestFrequency: ['daily'],
  },
  pro: {
    maxTopics: 10,
    maxSourcesPerTopic: 5,
    digestFrequency: ['daily', 'weekly'],
  },
};

export function getPlanLimits(plan: PlanType): PlanLimits {
  return PLAN_LIMITS[plan];
}
