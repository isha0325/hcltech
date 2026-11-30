import { Router } from 'express';
import {
  getRuleByCategory,
  getRules,
  saveRule,
  setRuleStatus,
} from '../controllers/rules.controller';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getRules);
router.get('/:category', getRuleByCategory);
router.put('/:category', requireAdmin, saveRule);
router.patch('/:category/status', requireAdmin, setRuleStatus);

export default router;

