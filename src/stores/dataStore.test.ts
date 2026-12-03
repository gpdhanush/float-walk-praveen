import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore, type Invoice } from '@/stores/dataStore';

const { mockGet, mockPost, mockDelete } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockDelete: vi.fn(),
}));

vi.mock('@/services/api', () => ({
  api: {
    get: mockGet,
    post: mockPost,
    delete: mockDelete,
  },
}));

describe('data store', () => {
  const staleInvoice: Invoice = {
    id: 'stale-invoice',
    customerId: 'stale-customer',
    customerName: 'Old Customer',
    customerMobile: '1234567890',
    customerAddress: '',
    items: [],
    subtotal: 0,
    gstPercent: 0,
    gstAmount: 0,
    grandTotal: 0,
    paidAmount: 0,
    advancePaid: 0,
    status: 'pending',
    payments: [],
    notes: '',
    date: '',
    created_at: '',
  };

  beforeEach(() => {
    useDataStore.setState({
      customers: [],
      expenses: [],
      products: [],
      invoices: [],
      dataFetched: false,
      isLoading: false,
    });
    mockGet.mockReset();
    mockPost.mockReset();
    mockDelete.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replaces cached invoices with the latest server list', async () => {
    const latestInvoice = { id: 'latest-invoice', customerName: 'New Customer' };
    mockGet.mockResolvedValue({ success: true, data: [latestInvoice] });
    useDataStore.setState({ invoices: [staleInvoice] });

    await useDataStore.getState().fetchInvoices();

    expect(mockGet).toHaveBeenCalledWith('/invoices?limit=100');
    expect(useDataStore.getState().invoices).toEqual([latestInvoice]);
  });

  it('does not hide customer creation errors', async () => {
    const error = new Error('Customer could not be saved');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockPost.mockRejectedValue(error);

    await expect(useDataStore.getState().addCustomer({
      name: 'New Customer',
      mobile: '1234567890',
      email: '',
      address: '',
      notes: '',
    })).rejects.toBe(error);
  });

  it('removes a deleted customer from active store data', async () => {
    mockDelete.mockResolvedValue(null);
    useDataStore.setState({
      customers: [{
        id: 'customer-1',
        name: 'Customer',
        mobile: '1234567890',
        email: '',
        address: '',
        notes: '',
        deleted_at: null,
        created_at: '',
      }],
    });

    await useDataStore.getState().deleteCustomer('customer-1');

    expect(mockDelete).toHaveBeenCalledWith('/customers/customer-1');
    expect(useDataStore.getState().customers).toEqual([]);
  });
});
