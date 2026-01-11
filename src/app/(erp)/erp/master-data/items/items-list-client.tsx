/**
 * Items List Client Component
 * Client-side list page with search and actions
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ListPage, type ListPageColumn, type ListPageAction } from '@/app/(erp)/erp/components/patterns';
import { Badge } from '@/components/ui/badge';
import { IconEdit, IconEye, IconTrash } from '@tabler/icons-react';
import { toast } from 'sonner';

interface Item {
  id: string;
  sku: string;
  name: string;
  genericName?: string | null;
  brandName?: string | null;
  dosageForm?: string | null;
  strength?: string | null;
  uom: string;
  status: string;
  isControlledSubstance: boolean;
  storageCondition?: string | null;
  createdAt: string;
}

interface ItemsListClientProps {
  initialData: {
    data: Item[];
    pagination: {
      page: number;
      perPage: number;
      total: number;
      totalPages: number;
    };
  };
}

export function ItemsListClient({ initialData }: ItemsListClientProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData.data);

  const columns: ListPageColumn<Item>[] = [
    {
      key: 'sku',
      label: 'SKU',
      sortable: true,
    },
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (item) => (
        <div>
          <div className="font-medium">{item.name}</div>
          {item.genericName && (
            <div className="text-sm text-muted-foreground">{item.genericName}</div>
          )}
        </div>
      ),
    },
    {
      key: 'brandName',
      label: 'Brand',
      render: (item) => item.brandName || '-',
    },
    {
      key: 'dosageForm',
      label: 'Dosage Form',
      render: (item) => item.dosageForm || '-',
    },
    {
      key: 'strength',
      label: 'Strength',
      render: (item) => item.strength || '-',
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => (
        <Badge
          variant={
            item.status === 'ACTIVE'
              ? 'default'
              : item.status === 'INACTIVE'
              ? 'secondary'
              : 'destructive'
          }
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: 'storageCondition',
      label: 'Storage',
      render: (item) => item.storageCondition || '-',
    },
  ];

  const actions: ListPageAction<Item>[] = [
    {
      label: 'View',
      icon: IconEye,
      onClick: (item) => router.push(`/erp/master-data/items/${item.id}`),
      variant: 'ghost',
    },
    {
      label: 'Edit',
      icon: IconEdit,
      onClick: (item) => router.push(`/erp/master-data/items/${item.id}/edit`),
      variant: 'ghost',
    },
    {
      label: 'Delete',
      icon: IconTrash,
      onClick: async (item) => {
        if (confirm(`Delete item "${item.name}"?`)) {
          try {
            const response = await fetch(`/api/erp/items/${item.id}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              throw new Error('Failed to delete item');
            }

            toast.success('Item deleted successfully');
            setData(data.filter((i) => i.id !== item.id));
            router.refresh();
          } catch (_error) {
            toast.error('Failed to delete item');
          }
        }
      },
      variant: 'ghost',
      hidden: (item) => item.status === 'DISCONTINUED',
    },
  ];

  return (
    <ListPage
      title="Items"
      description="Manage pharmaceutical items and products"
      data={data}
      columns={columns}
      actions={actions}
      createHref="/erp/master-data/items/new"
      createLabel="Add Item"
      totalCount={initialData.pagination.total}
      pageSize={initialData.pagination.perPage}
      currentPage={initialData.pagination.page}
      emptyMessage="No items found. Create your first item to get started."
      emptyAction={{
        label: 'Add Item',
        href: '/erp/master-data/items/new',
      }}
    />
  );
}
