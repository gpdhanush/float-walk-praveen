import { jest } from '@jest/globals';
import { CustomerUseCases } from '../../application/use-cases/CustomerUseCases.js';
import type { Customer } from '../../domain/entities/Customer.js';
import type { ICustomerRepository } from '../../domain/repositories/ICustomerRepository.js';

describe('CustomerUseCases.create', () => {
  const deletedCustomer: Customer = {
    id: 'customer-1',
    name: 'Previous Customer',
    mobile: '1234567890',
    email: null,
    address: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: new Date(),
  };
  const customerRepo: ICustomerRepository = {
    create: jest.fn() as ICustomerRepository['create'],
    findById: jest.fn() as ICustomerRepository['findById'],
    findByMobile: jest.fn() as ICustomerRepository['findByMobile'],
    restore: jest.fn() as ICustomerRepository['restore'],
    findMany: jest.fn() as ICustomerRepository['findMany'],
    update: jest.fn() as ICustomerRepository['update'],
    softDelete: jest.fn() as ICustomerRepository['softDelete'],
  };
  const useCases = new CustomerUseCases(customerRepo);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('restores a soft-deleted customer when its mobile is reused', async () => {
    const restoredCustomer = { ...deletedCustomer, deletedAt: null };
    (customerRepo.findByMobile as jest.Mock).mockResolvedValue(deletedCustomer);
    (customerRepo.restore as jest.Mock).mockResolvedValue(restoredCustomer);

    await expect(useCases.create({
      name: 'New Customer Name',
      mobile: deletedCustomer.mobile,
    })).resolves.toBe(restoredCustomer);

    expect(customerRepo.restore).toHaveBeenCalledWith(deletedCustomer.id);
    expect(customerRepo.create).not.toHaveBeenCalled();
  });

  it('still rejects a mobile owned by an active customer', async () => {
    (customerRepo.findByMobile as jest.Mock).mockResolvedValue({
      ...deletedCustomer,
      deletedAt: null,
    });

    await expect(useCases.create({
      name: 'Duplicate Customer',
      mobile: deletedCustomer.mobile,
    })).rejects.toMatchObject({ statusCode: 409 });

    expect(customerRepo.restore).not.toHaveBeenCalled();
  });
});
