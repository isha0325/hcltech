import { apiRequest } from "@/lib/api-client";
import { isMockModeEnabled } from "@/lib/utils";
import type { DashboardStats, ReviewQueueResponse, RulesListResponse } from "@/types/api";
import type { AdminReviewItem, DynamicRuleDefinition, VerificationRule } from "@/types/rules";
import { mockStore } from "./mock-data";

export async function getDashboardStats(
  token?: string | null
): Promise<DashboardStats> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 200));
    return mockStore.getDashboardStats();
  }

  return apiRequest<DashboardStats>("/dashboard/stats", { token });
}

export async function getDynamicRules(
  token?: string | null
): Promise<VerificationRule[]> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 200));
    return mockStore.getRules();
  }

  const res = await apiRequest<RulesListResponse | VerificationRule[]>("/rules?includeInactive=true", {
    token,
  });
  return Array.isArray(res) ? res : res.rules ?? [];
}

export async function updateDynamicRule(
  ruleId: string,
  definition: DynamicRuleDefinition,
  isActive: boolean,
  token?: string | null
): Promise<VerificationRule> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 250));
    const existing = mockStore.getRules().find((r) => r.id === ruleId);
    if (!existing) {
      throw new Error("Rule not found in mock store.");
    }
    return {
      ...existing,
      version: existing.version + 1,
      isActive,
      updatedAt: new Date().toISOString(),
      definition,
    };
  }

  return apiRequest<VerificationRule>(`/rules/${ruleId}`, {
    method: "PUT",
    token,
    body: JSON.stringify({ definition, isActive }),
  });
}

export async function getAdminReviewQueue(
  token?: string | null
): Promise<AdminReviewItem[]> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 200));
    return mockStore.getReviewQueue();
  }

  const res = await apiRequest<ReviewQueueResponse | AdminReviewItem[]>(
    "/admin/review-queue",
    { token }
  );
  return Array.isArray(res) ? res : res.items ?? [];
}

export async function submitAdminReviewAction(
  reviewId: string,
  action: "APPROVE" | "REJECT" | "REQUEST_REUPLOAD",
  notes: string,
  token?: string | null
): Promise<{ success: boolean; message: string }> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 250));
    return {
      success: true,
      message: `Mock review action '${action}' recorded.`,
    };
  }

  return apiRequest<{ success: boolean; message: string }>(
    `/admin/review-queue/${reviewId}/action`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ action, notes }),
    }
  );
}

