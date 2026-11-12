import express from 'express';
import { runMaintenanceSweep } from '../services/cron.service.js';

const router = express.Router();
const CRON_SECRET = process.env.CRON_SECRET || 'booknest_cron_maintenance_secret_2026';

/**
 * Secret-Protected Maintenance Sweep Endpoint
 * Enables external cron runners (e.g. Render Cron, AWS EventBridge, GitHub Actions)
 * to wake sleeping instances and trigger circulation overdue & hold sweeps.
 */
router.all('/check-overdue', async (req, res, next) => {
  try {
    const providedSecret =
      req.headers['x-cron-secret'] ||
      req.query.secret ||
      req.body?.secret;

    if (!providedSecret || providedSecret !== CRON_SECRET) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED_CRON',
          message: 'Invalid or missing cron authentication secret header (x-cron-secret).',
        },
      });
    }

    const summary = await runMaintenanceSweep();

    return res.status(200).json({
      success: true,
      message: 'Maintenance sweep completed successfully.',
      data: summary,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
