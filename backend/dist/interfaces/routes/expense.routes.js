import { Router } from 'express';
import * as ExpenseController from '../controllers/ExpenseController.js';
import { validate } from '../middlewares/validate.js';
import { authMiddleware } from '../middlewares/auth.js';
import { authService } from '../../container.js';
import { auditWriteMiddleware } from '../middlewares/auditLog.js';
import { createExpenseSchema, updateExpenseSchema, listExpensesSchema, } from '../validators/expense.validator.js';
export const expenseRoutes = Router();
expenseRoutes.use(authMiddleware(authService));
expenseRoutes.get('/', validate(listExpensesSchema, 'query'), ExpenseController.listExpenses);
expenseRoutes.post('/', validate(createExpenseSchema), auditWriteMiddleware('expenses'), ExpenseController.createExpense);
expenseRoutes.get('/:id', ExpenseController.getExpense);
expenseRoutes.patch('/:id', validate(updateExpenseSchema), auditWriteMiddleware('expenses'), ExpenseController.updateExpense);
expenseRoutes.delete('/:id', auditWriteMiddleware('expenses'), ExpenseController.deleteExpense);
//# sourceMappingURL=expense.routes.js.map