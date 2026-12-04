import { Router } from 'express';
import * as StoreSettingsController from '../controllers/StoreSettingsController.js';
import { validate } from '../middlewares/validate.js';
import { authMiddleware } from '../middlewares/auth.js';
import { authService } from '../../container.js';
import { auditWriteMiddleware } from '../middlewares/auditLog.js';
import { updateSettingsSchema } from '../validators/settings.validator.js';
export const settingsRoutes = Router();
settingsRoutes.use(authMiddleware(authService));
settingsRoutes.get('/', StoreSettingsController.getSettings);
settingsRoutes.patch('/', validate(updateSettingsSchema), auditWriteMiddleware('store settings'), StoreSettingsController.updateSettings);
//# sourceMappingURL=settings.routes.js.map