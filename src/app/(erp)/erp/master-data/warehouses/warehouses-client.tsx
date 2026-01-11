/**
 * Warehouses Client Component
 * List with inline create dialog
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ListPage, type ListPageColumn, type ListPageAction } from '@/app/(erp)/erp/components/patterns';
import { Badge } from '@/components/ui/badge';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import { toast } from 'sonner';

interface Warehouse {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  isActive: boolean;
  _count?: {
    locations: number;
  };
}

interface WarehousesClientProps {
  initialData: {
    data: Warehouse[];
    pagination: {
      page: number;
      perPage: number;
      total: number;
      totalPages: number;
    };
  };
}

export function WarehousesClient({ initialData }: WarehousesClientProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData.data);

  const columns: ListPageColumn<Warehouse>[] = [
    {
      key: 'code',
      label: 'Code',
      sortable: true,
    },
    {
      key: 'name',
      label: 'Name',
      sortable: true,
    },
    {
      key: 'address',
      label: 'Address',
      render: (item) => item.address || '-',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (item) => (
        <Badge variant={item.isActive ? 'default' : 'secondary'}>
          {item.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: '_count',
      label: 'Locations',
      render: (item) => item._count?.locations || 0,
    },
  ];

  const actions: ListPageAction<Warehouse>[] = [
    {
      label: 'Edit',
      icon: IconEdit,
      onClick: (item) => router.push(`/erp/master-data/warehouses/${item.id}`),
      variant: 'ghost',
    },
    {
      label: 'Delete',
      icon: IconTrash,
      onClick: async (item) => {
        if (confirm(`Delete warehouse "${item.name}"?`)) {
          try {
            const response = await fetch(`/api/erp/master-data/warehouses/${item.id}`, {
              method: 'DELETE',
            });

            if (!response.ok) throw new Error('Failed');

            toast.success('Warehouse deleted');
            setData(data.filter((w) => w.id !== item.id));
            router.refresh();
          } catch {
            toast.error('Failed to delete warehouse');
          }
        }
      },
      variant: 'ghost',
    },
  ];

  return (
    <ListPage
      title="Warehouses"
      description="Manage warehouse locations"
      data={data}
      columns={columns}
      actions={actions}
      createHref="/erp/master-data/warehouses/new"
      createLabel="Add Warehouse"
      emptyMessage="No warehouses found"
    />
  );
}
