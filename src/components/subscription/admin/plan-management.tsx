'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  slug: string;
  tier: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  maxProducts: number;
  maxStaff: number;
  storageLimitMb: number;
  maxOrders: number;
  trialDays: number;
  gracePeriodDays: number;
  posEnabled: boolean;
  accountingEnabled: boolean;
  customDomainEnabled: boolean;
  apiAccessEnabled: boolean;
  dedicatedSupport: boolean;
  features: string | null;
  badge: string | null;
  isActive: boolean;
  isPublic: boolean;
  sortOrder: number;
  deletedAt: string | null;
}

const TIER_OPTIONS = ['FREE', 'BASIC', 'PRO', 'ENTERPRISE', 'CUSTOM'];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatLimit(value: number): string {
  return value === -1 ? '∞' : value.toLocaleString();
}

const DEFAULT_PLAN: Omit<Plan, 'id' | 'deletedAt'> = {
  name: '',
  slug: '',
  tier: 'BASIC',
  description: null,
  monthlyPrice: 0,
  yearlyPrice: 0,
  maxProducts: 10,
  maxStaff: 1,
  storageLimitMb: 100,
  maxOrders: 50,
  trialDays: 14,
  gracePeriodDays: 3,
  posEnabled: false,
  accountingEnabled: false,
  customDomainEnabled: false,
  apiAccessEnabled: false,
  dedicatedSupport: false,
  features: null,
  badge: null,
  isActive: true,
  isPublic: true,
  sortOrder: 0,
};

export function PlanManagement() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<Partial<Plan> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPlans = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/plans?includeDeleted=true', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch');
      const result = await response.json();
      setPlans(result.plans ?? []);
    } catch {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const openCreate = () => {
    setIsCreating(true);
    setEditingPlan({ ...DEFAULT_PLAN });
  };

  const openEdit = (plan: Plan) => {
    setIsCreating(false);
    setEditingPlan({ ...plan });
  };

  const handleSave = async () => {
    if (!editingPlan) return;
    setSaving(true);

    try {
      const url = isCreating ? '/api/admin/plans' : `/api/admin/plans/${editingPlan.id}`;
      const method = isCreating ? 'POST' : 'PATCH';

      const body = { ...editingPlan };
      if (!isCreating) {
        // Don't send immutable fields on update
        delete (body as Record<string, unknown>).id;
        delete (body as Record<string, unknown>).slug;
        delete (body as Record<string, unknown>).deletedAt;
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error ?? 'Save failed');
        return;
      }

      toast.success(result.message);
      setEditingPlan(null);
      fetchPlans();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const response = await fetch(`/api/admin/plans/${planId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error ?? 'Delete failed');
        return;
      }
      toast.success('Plan deleted');
      fetchPlans();
    } catch {
      toast.error('Something went wrong');
    }
  };

  const updateField = <K extends keyof Plan>(field: K, value: Plan[K]) => {
    setEditingPlan((prev) => (prev ? { ...prev, [field]: value } : null));
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Subscription Plans</h3>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
          New plan
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Monthly</TableHead>
              <TableHead>Yearly</TableHead>
              <TableHead>Limits</TableHead>
              <TableHead>Features</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((plan) => (
              <TableRow key={plan.id} className={plan.deletedAt ? 'opacity-50' : undefined}>
                <TableCell>
                  <div>
                    <p className="font-medium text-sm">{plan.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{plan.slug}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{plan.tier}</Badge>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {formatCurrency(plan.monthlyPrice)}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {formatCurrency(plan.yearlyPrice)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatLimit(plan.maxProducts)} prod / {formatLimit(plan.maxStaff)} staff /
                  {formatLimit(plan.maxOrders)} orders / {(plan.storageLimitMb / 1024).toFixed(1)}GB
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  <div className="flex flex-wrap gap-1">
                    {plan.posEnabled && <Badge variant="outline" className="text-[10px]">POS</Badge>}
                    {plan.accountingEnabled && <Badge variant="outline" className="text-[10px]">Accounting</Badge>}
                    {plan.customDomainEnabled && <Badge variant="outline" className="text-[10px]">Domain</Badge>}
                    {plan.apiAccessEnabled && <Badge variant="outline" className="text-[10px]">API</Badge>}
                    {plan.dedicatedSupport && <Badge variant="outline" className="text-[10px]">Support</Badge>}
                    {plan.trialDays > 0 && <Badge variant="outline" className="text-[10px]">{plan.trialDays}d trial</Badge>}
                  </div>
                </TableCell>
                <TableCell>
                  {plan.deletedAt ? (
                    <Badge variant="destructive">Deleted</Badge>
                  ) : plan.isActive ? (
                    <Badge variant="default">Active</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(plan)}
                      disabled={!!plan.deletedAt}
                      aria-label={`Edit ${plan.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(plan.id)}
                      disabled={!!plan.deletedAt}
                      aria-label={`Delete ${plan.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {plans.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No plans created yet. Click &quot;New plan&quot; to get started.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editingPlan} onOpenChange={(open) => !open && setEditingPlan(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isCreating ? 'Create Plan' : 'Edit Plan'}</DialogTitle>
            <DialogDescription>
              {isCreating
                ? 'Configure a new subscription plan with full customization.'
                : `Update the "${editingPlan?.name}" plan.`}
            </DialogDescription>
          </DialogHeader>

          {editingPlan && (
            <div className="grid gap-6 py-4">
              {/* Basic Info */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Basic Information</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="plan-name">Plan Name</Label>
                    <Input
                      id="plan-name"
                      value={editingPlan.name ?? ''}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="e.g. Pro Monthly"
                      aria-required="true"
                    />
                  </div>
                  {isCreating && (
                    <div className="space-y-2">
                      <Label htmlFor="plan-slug">Slug</Label>
                      <Input
                        id="plan-slug"
                        value={editingPlan.slug ?? ''}
                        onChange={(e) =>
                          updateField(
                            'slug',
                            e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')
                          )
                        }
                        placeholder="pro-monthly"
                        aria-required="true"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="plan-description">Description</Label>
                  <textarea
                    id="plan-description"
                    className="flex min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={editingPlan.description ?? ''}
                    onChange={(e) => updateField('description', e.target.value || null)}
                    placeholder="Describe what this plan offers..."
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="plan-tier">Tier</Label>
                    <Select
                      value={editingPlan.tier ?? 'BASIC'}
                      onValueChange={(v) => updateField('tier', v)}
                    >
                      <SelectTrigger id="plan-tier">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIER_OPTIONS.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-badge">Badge Label</Label>
                    <Input
                      id="plan-badge"
                      value={editingPlan.badge ?? ''}
                      onChange={(e) => updateField('badge', e.target.value || null)}
                      placeholder="e.g. Popular, Best Value"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-sort">Sort Order</Label>
                    <Input
                      id="plan-sort"
                      type="number"
                      value={editingPlan.sortOrder ?? 0}
                      onChange={(e) => updateField('sortOrder', Number(e.target.value))}
                    />
                  </div>
                </div>
              </fieldset>

              {/* Pricing & Period */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Pricing &amp; Subscription Period</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="plan-monthly">Monthly Price (BDT)</Label>
                    <Input
                      id="plan-monthly"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editingPlan.monthlyPrice ?? 0}
                      onChange={(e) => updateField('monthlyPrice', Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">Set to 0 for free plans</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-yearly">Yearly Price (BDT)</Label>
                    <Input
                      id="plan-yearly"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editingPlan.yearlyPrice ?? 0}
                      onChange={(e) => updateField('yearlyPrice', Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">Set to 0 for free plans</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="plan-trial">Trial Period (Days)</Label>
                    <Input
                      id="plan-trial"
                      type="number"
                      min="0"
                      value={editingPlan.trialDays ?? 14}
                      onChange={(e) => updateField('trialDays', Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Free trial before billing starts. Set 7 for weekly free plans.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-grace">Grace Period (Days)</Label>
                    <Input
                      id="plan-grace"
                      type="number"
                      min="0"
                      value={editingPlan.gracePeriodDays ?? 3}
                      onChange={(e) => updateField('gracePeriodDays', Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Days after expiry before suspension
                    </p>
                  </div>
                </div>
              </fieldset>

              {/* Resource Limits */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Resource Limits</legend>
                <p className="text-xs text-muted-foreground">Use -1 for unlimited</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-2">
                    <Label htmlFor="plan-products">Max Products</Label>
                    <Input
                      id="plan-products"
                      type="number"
                      min="-1"
                      value={editingPlan.maxProducts ?? 10}
                      onChange={(e) => updateField('maxProducts', Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-staff">Max Staff Members</Label>
                    <Input
                      id="plan-staff"
                      type="number"
                      min="-1"
                      value={editingPlan.maxStaff ?? 1}
                      onChange={(e) => updateField('maxStaff', Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-orders">Max Orders / Month</Label>
                    <Input
                      id="plan-orders"
                      type="number"
                      min="-1"
                      value={editingPlan.maxOrders ?? 50}
                      onChange={(e) => updateField('maxOrders', Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-storage">Storage (GB)</Label>
                    <Input
                      id="plan-storage"
                      type="number"
                      min="0"
                      step="0.1"
                      value={Number(((editingPlan.storageLimitMb ?? 100) / 1024).toFixed(2))}
                      onChange={(e) =>
                        updateField('storageLimitMb', Math.round(Number(e.target.value) * 1024))
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      {editingPlan.storageLimitMb ?? 0} MB
                    </p>
                  </div>
                </div>
              </fieldset>

              {/* Feature Toggles */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Feature Toggles</legend>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <ToggleField
                    id="plan-pos"
                    label="POS System"
                    checked={editingPlan.posEnabled ?? false}
                    onChange={(v) => updateField('posEnabled', v)}
                  />
                  <ToggleField
                    id="plan-accounting"
                    label="Accounting Features"
                    checked={editingPlan.accountingEnabled ?? false}
                    onChange={(v) => updateField('accountingEnabled', v)}
                  />
                  <ToggleField
                    id="plan-domain"
                    label="Custom Domain"
                    checked={editingPlan.customDomainEnabled ?? false}
                    onChange={(v) => updateField('customDomainEnabled', v)}
                  />
                  <ToggleField
                    id="plan-api"
                    label="API Access"
                    checked={editingPlan.apiAccessEnabled ?? false}
                    onChange={(v) => updateField('apiAccessEnabled', v)}
                  />
                  <ToggleField
                    id="plan-support"
                    label="Dedicated Support"
                    checked={editingPlan.dedicatedSupport ?? false}
                    onChange={(v) => updateField('dedicatedSupport', v)}
                  />
                </div>
              </fieldset>

              {/* Custom Features */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Custom Features</legend>
                <p className="text-xs text-muted-foreground">
                  Add custom feature descriptions displayed on the plan card. One per line.
                </p>
                <CustomFeaturesEditor
                  value={editingPlan.features ?? null}
                  onChange={(v) => updateField('features', v)}
                />
              </fieldset>

              {/* Visibility */}
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-foreground">Visibility</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ToggleField
                    id="plan-active"
                    label="Active"
                    checked={editingPlan.isActive ?? true}
                    onChange={(v) => updateField('isActive', v)}
                  />
                  <ToggleField
                    id="plan-public"
                    label="Publicly Visible"
                    checked={editingPlan.isPublic ?? true}
                    onChange={(v) => updateField('isPublic', v)}
                  />
                </div>
              </fieldset>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingPlan(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isCreating ? 'Create plan' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ToggleField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}

function CustomFeaturesEditor({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const [features, setFeatures] = useState<string[]>(() => {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [newFeature, setNewFeature] = useState('');

  const syncToParent = useCallback(
    (updated: string[]) => {
      setFeatures(updated);
      onChange(updated.length > 0 ? JSON.stringify(updated) : null);
    },
    [onChange]
  );

  const addFeature = () => {
    const trimmed = newFeature.trim();
    if (!trimmed) return;
    syncToParent([...features, trimmed]);
    setNewFeature('');
  };

  const removeFeature = (index: number) => {
    syncToParent(features.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          id="custom-feature-input"
          value={newFeature}
          onChange={(e) => setNewFeature(e.target.value)}
          placeholder="e.g. Priority email support"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addFeature();
            }
          }}
          aria-label="New custom feature"
        />
        <Button type="button" variant="outline" size="sm" onClick={addFeature}>
          <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
          Add
        </Button>
      </div>
      {features.length > 0 && (
        <ul className="space-y-1" aria-label="Custom features list">
          {features.map((feature, index) => (
            <li
              key={index}
              className="flex items-center justify-between rounded-md border px-3 py-1.5 text-sm"
            >
              <span>{feature}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => removeFeature(index)}
                aria-label={`Remove feature: ${feature}`}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
