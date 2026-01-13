/**
 * Suppliers List Client Component
 * Client-side list page with search and actions
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ListPage, type ListPageColumn, type ListPageAction } from '@/app/(erp)/erp/components/patterns';
import { Badge } from '@/components/ui/badge';
import { IconEdit, IconEye, IconTrash } from '@tabler/icons-react';
import { toast } from 'sonner';
import type { ErpSupplier } from '@prisma/client';

type Supplier = Pick<ErpSupplier, 'id' | 'code' | 'name' | 'approvalStatus' | 'isActive' | 'leadTimeDays' | 'paymentTermsDays' | 'taxId' | 'contactInfo' | 'createdAt'>;

interface ContactInfo {
  email?: string;
  phone?: string;
  contactPerson?: string;
  address?: string;
}

function parseContactInfo(contactInfo: string | null): ContactInfo | null {
  if (!contactInfo) return null;
  try {
    return JSON.parse(contactInfo) as ContactInfo;
  } catch {
    return null;
  }
}

interface SuppliersListClientProps {
  initialData: {
    data: Supplier[];
    pagination: {
      page: number;
      perPage: number;
      total: number;
      totalPages: number;
    };
  };
}

export function SuppliersListClient({ initialData }: SuppliersListClientProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData.data);

  const columns: ListPageColumn<Supplier>[] = [
    {
      key: 'code',
      label: 'Code',
      sortable: true,
    },
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (item) => {
        const contact = parseContactInfo(item.contactInfo);
        return (
          <div>
            <div className="font-medium">{item.name}</div>
            {contact?.contactPerson && (
              <div className="text-sm text-muted-foreground">
                Contact: {contact.contactPerson}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'contactInfo',
      label: 'Contact',
      render: (item) => {
        const contact = parseContactInfo(item.contactInfo);
        return (
          <div className="text-sm">
            {contact?.email && <div>{contact.email}</div>}
            {contact?.phone && (
              <div className="text-muted-foreground">{contact.phone}</div>
            )}
          </div>
        );
      },
    },
    {
      key: 'approvalStatus',
      label: 'Status',
      render: (item) => (
        <Badge
          variant={
            item.approvalStatus === 'APPROVED'
              ? 'default'
              : item.approvalStatus === 'PENDING'
              ? 'secondary'
              : 'destructive'
          }
        >
          {item.approvalStatus}
        </Badge>
      ),
    },
    {
      key: 'leadTimeDays',
      label: 'Lead Time',
      render: (item) => `${item.leadTimeDays} days`,
    },
    {
      key: 'paymentTermsDays',
      label: 'Payment Terms',
      render: (item) => `Net ${item.paymentTermsDays}`,
    },
  ];

  const actions: ListPageAction<Supplier>[] = [
    {
      label: 'View',
      icon: IconEye,
      onClick: (item) => router.push(`/erp/master-data/suppliers/${item.id}`),
      variant: 'ghost',
    },
    {
      label: 'Edit',
      icon: IconEdit,
      onClick: (item) => router.push(`/erp/master-data/suppliers/${item.id}/edit`),
      variant: 'ghost',
    },
    {
      label: 'Delete',
      icon: IconTrash,
      onClick: async (item) => {
        if (confirm(`Delete supplier "${item.name}"?`)) {
          try {
            const response = await fetch(`/api/erp/master-data/suppliers/${item.id}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              throw new Error('Failed to delete supplier');
            }

            toast.success('Supplier deleted successfully');
            setData(data.filter((s) => s.id !== item.id));
            router.refresh();
          } catch (_error) {
            toast.error('Failed to delete supplier');
          }
        }
      },
      variant: 'ghost',
      hidden: (item) => !item.isActive,
    },
  ];

  return (
    <ListPage
      title="Suppliers"
      description="Manage supplier information"
      data={data}
      columns={columns}
      actions={actions}
      createHref="/erp/master-data/suppliers/new"
      createLabel="Add Supplier"
      totalCount={initialData.pagination.total}
      pageSize={initialData.pagination.perPage}
      currentPage={initialData.pagination.page}
      emptyMessage="No suppliers found. Add your first supplier to get started."
      emptyAction={{
        label: 'Add Supplier',
        href: '/erp/master-data/suppliers/new',
      }}
    />
  );
}
