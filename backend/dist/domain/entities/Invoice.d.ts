import type { BaseEntity } from './BaseEntity.js';
export type InvoiceStatus = 'paid' | 'pending' | 'partial' | 'hold';
export interface Invoice extends BaseEntity {
    code: string;
    invoiceNumber?: string;
    customerId: string;
    customerName?: string;
    status: InvoiceStatus;
    type?: 'Invoice' | 'Advance Payment';
    totalAmount: number;
    subtotal?: number;
    gstPercent?: number;
    gstAmount?: number;
    grandTotal?: number;
    paidAmount: number;
    advancePaid?: number;
    balanceDue?: number;
    notes: string | null;
    date?: string;
    createdBy: string;
}
//# sourceMappingURL=Invoice.d.ts.map