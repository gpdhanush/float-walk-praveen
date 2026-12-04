import { deleteAllAuditLogs as deleteAllAuditLogRows, listAuditLogs, } from '../../infrastructure/db/repositories/AuditLogRepository.js';
import { AppError, ErrorCodes } from '../../utils/errors.js';
const validActions = ['CREATE', 'UPDATE', 'DELETE'];
export async function getAuditLogs(req, res, next) {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 25);
        const actionParameter = req.query.action;
        const resourceParameter = req.query.resource;
        const searchParameter = req.query.search;
        if ((actionParameter !== undefined && typeof actionParameter !== 'string') ||
            (resourceParameter !== undefined && typeof resourceParameter !== 'string') ||
            (searchParameter !== undefined && typeof searchParameter !== 'string')) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Filters must be single text values', 400);
        }
        const actionValue = typeof actionParameter === 'string' ? actionParameter.toUpperCase() : undefined;
        const resource = typeof resourceParameter === 'string' ? resourceParameter : undefined;
        const search = typeof searchParameter === 'string' ? searchParameter.trim() : undefined;
        if (!Number.isInteger(page) || page < 1 || page > 1_000_000) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Page must be a positive integer', 400);
        }
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Limit must be between 1 and 100', 400);
        }
        if (actionValue && !validActions.includes(actionValue)) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Invalid audit action', 400);
        }
        if (resource && resource.length > 100) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Resource filter is too long', 400);
        }
        if (search && search.length > 100) {
            throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Search text is too long', 400);
        }
        const result = await listAuditLogs({
            page,
            limit,
            action: actionValue,
            resource,
            search,
        });
        res.json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
}
export async function deleteAllAuditLogs(_req, res, next) {
    try {
        const deletedCount = await deleteAllAuditLogRows();
        res.json({ success: true, data: { deletedCount } });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=AuditLogController.js.map