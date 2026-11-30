import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type { DynamicRule } from '../types/rules.types';
import {
  getActiveRuleForCategory,
  listAllRules,
  toggleRuleActive,
  upsertRule,
} from '../services/rules.service';

const upsertRuleSchema = z.object({
  displayName: z.string().min(1),
  description: z.string().optional(),
  requiredFields: z.array(z.string()),
  requiredVisualElements: z.array(z.string()),
  acceptedSubtypes: z.array(z.string()).optional(),
  validityMaxAgeDays: z.number().int().positive().nullable().optional(),
  requiresExpiryDate: z.boolean().optional(),
  minPages: z.number().int().positive().optional(),
  idNumberRegex: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  qualityThresholds: z
    .object({
      minBlurVariance: z.number().positive().optional(),
      minBrightness: z.number().min(0).max(255).optional(),
      maxBrightness: z.number().min(0).max(255).optional(),
      minWidthPx: z.number().int().positive().optional(),
      minHeightPx: z.number().int().positive().optional(),
      maxCropBorderRatio: z.number().min(0).max(1).optional(),
    })
    .optional(),
  weights: z
    .object({
      quality: z.number().nonnegative().optional(),
      relevance: z.number().nonnegative().optional(),
      completeness: z.number().nonnegative().optional(),
      authority: z.number().nonnegative().optional(),
      validity: z.number().nonnegative().optional(),
      suspicious: z.number().nonnegative().optional(),
    })
    .optional(),
});

function ruleForEditor(rule: DynamicRule) {
  return { ...rule, categoryLabel: rule.displayName, definition: {
    ...rule, qualityThresholds: { ...rule.qualityThresholds,
      minResolutionWidth: rule.qualityThresholds.minWidthPx,
      minResolutionHeight: rule.qualityThresholds.minHeightPx },
  } };
}

export async function getRules(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'reviewer';
    const includeInactive = isAdmin && req.query.includeInactive === 'true';
    const rules = await listAllRules(includeInactive);
    res.status(200).json({ success: true, rules: rules.map(ruleForEditor), data: rules });
  } catch (err) {
    next(err);
  }
}

export async function getRuleByCategory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rule = await getActiveRuleForCategory(String(req.params.category));
    res.status(200).json({ success: true, data: rule });
  } catch (err) {
    next(err);
  }
}

export async function saveRule(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const param = String(req.params.category);
    let targetCategory = param;

    // If frontend passed a rule UUID instead of category slug, resolve category from DB
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(param)) {
      const supabase = getSupabaseClient();
      const { data: row } = await supabase
        .from('dynamic_rules')
        .select('category, display_name')
        .eq('id', param)
        .maybeSingle();
      if (row?.category) {
        targetCategory = String(row.category);
      }
    }

    // Support both direct rule payload and frontend `{ definition, isActive }` wrapper
    const body = req.body as Record<string, unknown>;
    const normalizedInput =
      body && typeof body.definition === 'object' && body.definition !== null
        ? {
            ...(body.definition as Record<string, unknown>),
            displayName:
              (body.definition as Record<string, unknown>).displayName ?? targetCategory,
            requiredFields:
              (body.definition as Record<string, unknown>).requiredFields ?? [],
            requiredVisualElements:
              (body.definition as Record<string, unknown>).requiredVisualElements ?? [],
            isActive:
              typeof body.isActive === 'boolean' ? body.isActive : undefined,
          }
        : body;

    const parsed = upsertRuleSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid rule payload', parsed.error.flatten());
    }

    const updated = await upsertRule(
      { ...parsed.data, category: targetCategory },
      req.user!.userId
    );
    res.status(200).json({ success: true, data: updated, ...ruleForEditor(updated) });
  } catch (err) {
    next(err);
  }
}

export async function setRuleStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'isActive boolean is required');
    }

    const updated = await toggleRuleActive(
      String(req.params.category),
      parsed.data.isActive,
      req.user!.userId
    );
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}
