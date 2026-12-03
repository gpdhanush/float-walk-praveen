import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore, type Invoice } from '@/stores/dataStore';

const { mockGet, mockPost, mockPut, mockPatch, mockDelete } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
  mockPatch: vi.fn(),
  mockDelete: vi.fn(),
}));

vi.mock('@/services/api', () => ({
  api: {
    get: mockGet,
    post: mockPost,
    put: mockPut,
    patch: mockPatch,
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
    mockPut.mockReset();
    mockPatch.mockReset();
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

  it('fetches all customer pages when the API reports more than 100 customers', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({
      id: `customer-${index}`,
      name: `Customer ${index}`,
      mobile: `${String(index).padStart(10, '0')}`,
      createdAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null,
    }));
    const lastCustomer = {
      id: 'older-restored-customer',
      name: 'Older Restored Customer',
      mobile: '1234567890',
      createdAt: '2020-01-01T00:00:00.000Z',
      deletedAt: null,
    };
    mockGet
      .mockResolvedValueOnce({ success: true, data: firstPage, meta: { total: 101 } })
      .mockResolvedValueOnce({ success: true, data: [lastCustomer], meta: { total: 101 } });

    await useDataStore.getState().fetchCustomers();

    expect(mockGet).toHaveBeenNthCalledWith(1, '/customers?limit=100&offset=0');
    expect(mockGet).toHaveBeenNthCalledWith(2, '/customers?limit=100&offset=100');
    expect(useDataStore.getState().customers).toHaveLength(101);
    expect(useDataStore.getState().customers.at(-1)).toMatchObject({
      id: lastCustomer.id,
      mobile: lastCustomer.mobile,
    });
  });

  it('finds an existing customer by mobile outside the cached customer list', async () => {
    const customer = {
      id: 'existing-customer',
      name: 'Existing Customer',
      mobile: '1234567890',
      email: '',
      address: '',
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null,
    };
    mockGet.mockResolvedValue({ success: true, data: [customer] });

    await expect(useDataStore.getState().findCustomerByMobile(customer.mobile)).resolves.toMatchObject({
      id: customer.id,
      mobile: customer.mobile,
    });

    expect(mockGet).toHaveBeenCalledWith('/customers?search=1234567890&limit=100');
    expect(useDataStore.getState().customers[0]).toMatchObject({
      id: customer.id,
      deleted_at: null,
    });
  });

  it('persists invoice status through the dedicated status endpoint', async () => {
    mockPut.mockResolvedValue({ success: true });
    mockPatch.mockResolvedValue({ success: true, data: { status: 'paid' } });
    useDataStore.setState({ invoices: [staleInvoice] });

    await useDataStore.getState().updateInvoice('stale-invoice', {
      status: 'paid',
      notes: 'Paid in store',
    });

    expect(mockPut).toHaveBeenCalledWith('/invoices/stale-invoice', {
      notes: 'Paid in store',
    });
    expect(mockPatch).toHaveBeenCalledWith('/invoices/stale-invoice/status', {
      status: 'paid',
    });
    expect(useDataStore.getState().invoices[0].status).toBe('paid');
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
