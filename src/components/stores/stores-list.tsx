/**
 * Stores List Component
 * 
 * Data table for stores with search, filters, and CRUD operations.
 * Includes subscription plan management.
 * 
 * @module components/stores/stores-list
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, Search, MoreVertical, Edit, Trash2, Store as StoreIcon, Palette, Users, ShieldCheck, ExternalLink, Truck } from 'lucide-react';
import { StoreFormDialog } from './store-form-dialog';
import { DeleteStoreDialog } from './delete-store-dialog';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/use-permissions';
import { useApiQuery } from '@/hooks/useApiQuery';
import { usePagination } from '@/hooks/usePagination';
import Link from 'next/link';

type SubscriptionPlanTier = 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE' | 'CUSTOM';
type SubscriptionStatusType = 'TRIAL' | 'ACTIVE' | 'GRACE_PERIOD' | 'PAST_DUE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED';

interface Store {
  id: string;
  name: string;
  slug: string;
  email: string;
  domain: string | null;
  subscriptionPlan: SubscriptionPlanTier;
  subscriptionStatus: SubscriptionStatusType;
  subscriptionEndsAt: string | null;
  isActive: boolean;
  createdAt: string;
}

interface ListResponse {
  data: Store[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function StoresList() {
  const { can, isSuperAdmin } = usePermissions();
  const { page, perPage, updatePagination, setPage } = usePagination({ initialPerPage: 10 });

  // Filters
  const [search, setSearch] = useState('');
  const [subscriptionPlan, setSubscriptionPlan] = useState<string>('');
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('');

  // Dialogs
  const [createOpen, setCreateOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [deletingStore, setDeletingStore] = useState<Store | null>(null);

  const { data, loading, refetch } = useApiQuery<ListResponse>({
    url: '/api/stores',
    params: {
      page,
      limit: perPage,
      search: search || undefined,
      subscriptionPlan: subscriptionPlan || undefined,
      subscriptionStatus: subscriptionStatus || undefined,
    },
    dependencies: [page, perPage, search, subscriptionPlan, subscriptionStatus],
    onSuccess: (result) => {
      const data = result as ListResponse | null;
      if (data?.meta) {
        updatePagination({ total: data.meta.total, totalPages: data.meta.totalPages });
      }
    },
    onError: () => {
      toast.error('Failed to load stores');
    },
  });

  const stores = data?.data || [];

  const handleSearch = () => {
    setPage(1);
  };

  const handleFilterChange = () => {
    setPage(1);
  };

  const refreshStores = () => {
    refetch();
  };

  const getPlanBadgeVariant = (plan: SubscriptionPlanTier) => {
    const variants: Record<SubscriptionPlanTier, 'default' | 'secondary' | 'outline'> = {
      FREE: 'outline',
      BASIC: 'secondary',
      PRO: 'default',
      ENTERPRISE: 'default',
      CUSTOM: 'default',
    };
    return variants[plan] || 'default';
  };

  const getStatusBadgeVariant = (status: SubscriptionStatusType) => {
    const variants: Record<SubscriptionStatusType, 'default' | 'destructive' | 'outline' | 'secondary'> = {
      TRIAL: 'secondary',
      ACTIVE: 'default',
      GRACE_PERIOD: 'secondary',
      PAST_DUE: 'destructive',
      EXPIRED: 'outline',
      SUSPENDED: 'destructive',
      CANCELLED: 'outline',
    };
    return variants[status] || 'default';
  };

  return (
    <div className="space-y-4">
      {/* Filters and Actions */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Input
            placeholder="Search stores..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Button onClick={handleSearch} size="icon" variant="secondary">
            <Search className="h-4 w-4" />
          </Button>
        </div>

        <Select
          value={subscriptionPlan || "all"}
          onValueChange={(value) => {
            setSubscriptionPlan(value === "all" ? "" : value);
            handleFilterChange();
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Plan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Plans</SelectItem>
            <SelectItem value="FREE">Free</SelectItem>
            <SelectItem value="BASIC">Basic</SelectItem>
            <SelectItem value="PRO">Pro</SelectItem>
            <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={subscriptionStatus || "all"}
          onValueChange={(value) => {
            setSubscriptionStatus(value === "all" ? "" : value);
            handleFilterChange();
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="TRIAL">Trial</SelectItem>
            <SelectItem value="GRACE_PERIOD">Grace Period</SelectItem>
            <SelectItem value="PAST_DUE">Past Due</SelectItem>
            <SelectItem value="EXPIRED">Expired</SelectItem>
            <SelectItem value="SUSPENDED">Suspended</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        {/* Only show Create Store button to users with create permission */}
        {(isSuperAdmin || can('stores:create')) && (
          <Button onClick={() => setCreateOpen(true)} className="ml-auto">
            <Plus className="h-4 w-4 mr-2" />
            Create Store
          </Button>
        )}
      </div>

      {/* Data Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Store</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Subscription</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Quick Actions</TableHead>
              <TableHead className="text-right">More</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  Loading...
                </TableCell>
              </TableRow>
            ) : stores.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No stores found. Create your first store to get started.
                </TableCell>
              </TableRow>
            ) : (
              stores.map((store) => (
                <TableRow key={store.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <StoreIcon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{store.name}</div>
                        <div className="text-xs text-muted-foreground">/{store.slug}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{store.email}</TableCell>
                  <TableCell className="text-sm">
                    {store.domain ? (
                      <a
                        href={`https://${store.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {store.domain}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPlanBadgeVariant(store.subscriptionPlan)}>
                      {store.subscriptionPlan}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(store.subscriptionStatus)}>
                      {store.subscriptionStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        asChild
                        title="Customize storefront appearance"
                      >
                        <Link href={`/dashboard/stores/${store.id}/appearance`}>
                          <Palette className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        asChild
                        title="Manage staff members"
                      >
                        <Link href={`/dashboard/stores/${store.id}/staff`}>
                          <Users className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        asChild
                        title="Manage roles and permissions"
                      >
                        <Link href={`/dashboard/stores/${store.id}/roles`}>
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        asChild
                        title="Shipping and courier settings"
                      >
                        <Link href={`/dashboard/stores/${store.id}/shipping`}>
                          <Truck className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {store.domain && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          asChild
                          title="View storefront"
                        >
                          <Link href={`https://${store.domain}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {/* Only show edit/delete for users with update/delete permissions */}
                        {(isSuperAdmin || can('stores:update')) && (
                          <DropdownMenuItem onClick={() => setEditingStore(store)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Store
                          </DropdownMenuItem>
                        )}
                        {(isSuperAdmin || can('stores:delete')) && (
                          <DropdownMenuItem
                            onClick={() => setDeletingStore(store)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Store
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!loading && stores.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {data && (
              <>
                Showing {(page - 1) * perPage + 1} to{' '}
                {Math.min(page * perPage, data.meta.total)} of {data.meta.total}{' '}
                stores
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm">Page {page} of {data?.meta.totalPages || 1}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={!data || page >= data.meta.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <StoreFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={() => {
          setCreateOpen(false);
          refreshStores();
        }}
      />

      {editingStore && (
        <StoreFormDialog
          open={!!editingStore}
          onOpenChange={(open: boolean) => !open && setEditingStore(null)}
          store={editingStore}
          onSuccess={() => {
            setEditingStore(null);
            refreshStores();
          }}
        />
      )}

      {deletingStore && (
        <DeleteStoreDialog
          open={!!deletingStore}
          onOpenChange={(open: boolean) => !open && setDeletingStore(null)}
          store={deletingStore}
          onSuccess={() => {
            setDeletingStore(null);
            refreshStores();
          }}
        />
      )}
    </div>
  );
}
