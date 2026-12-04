import { Router } from 'express';
import { authService } from '../../container.js';
import * as AuditLogController from '../controllers/AuditLogController.js';
import { auditWriteMiddleware } from '../middlewares/auditLog.js';
import { authMiddleware, requireRoles } from '../middlewares/auth.js';
export const auditLogRoutes = Router();
auditLogRoutes.use(authMiddleware(authService), requireRoles('admin', 'ADMIN'));
auditLogRoutes.get('/', AuditLogController.getAuditLogs);
auditLogRoutes.delete('/', auditWriteMiddleware('audit logs'), AuditLogController.deleteAllAuditLogs);
//# sourceMappingURL=auditLog.routes.js.map