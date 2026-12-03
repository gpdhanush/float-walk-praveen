import { useDataStore, Customer } from '@/stores/dataStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { t } from '@/lib/i18n';
import { DataTable } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from '../components/ui/sonner';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageTitle } from '@/components/shared/PageTitle';

export default function Customers() {
  const { customers, deleteCustomer, fetchCustomers } = useDataStore();
  const { language } = useSettingsStore();
  const navigate = useNavigate();

  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers().catch((error: unknown) => {
      console.error('Failed to refresh customers:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to load customers');
    });
  }, [fetchCustomers]);

  const activeCustomers = customers
    .filter(c => !c.deleted_at)
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));

  const openNew = () => {
    navigate('/customers/new');
  };

  const openEdit = (c: Customer) => {
    navigate(`/customers/edit/${c.id}`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await deleteCustomer(deleteId);
      toast.success('Customer deleted');
    } catch (error) {
      console.error('Failed to delete customer:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete customer');
    } finally {
      setDeleteId(null);
    }
  };

  const columns = [
    { key: 'sno', header: 'S.No', align: 'center' as const, width: '100px', render: (_: any, i: number) => i + 1 },
    { key: 'name', header: t('name', language), align: 'left' as const, sortable: false },
    { key: 'mobile', header: t('mobile', language) },
    { key: 'address', header: t('address', language), align: 'left' as const },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageTitle>{t('customers', language)}</PageTitle>
        <Button onClick={openNew} size="sm" className="rounded-[5px] bg-primary text-primary-foreground shadow-none hover:bg-primary/90">
          {t('new_customer', language)}
        </Button>
      </div>

      <DataTable
        data={activeCustomers}
        columns={columns}
        searchKeys={['name', 'mobile', 'address']}
        exportFileName="customers"
        fontSize={18}
        actions={(c: Customer) => (
          <div className="flex justify-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
              <Pencil className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={() => setDeleteId(c.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      />

      <ConfirmDialog 
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        description="Are you sure you want to delete this customer? This will not affect their previous invoices."
      />
    </div>
  );
}
