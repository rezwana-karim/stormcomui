"use client";

/**
 * Organization Settings Form Component
 * Form for editing organization details
 */

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Building2, Save, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { useRouter } from "next/navigation";

const settingsSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  image: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

interface Organization {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  userRole?: string;
  store?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  _count?: {
    memberships: number;
    projects: number;
  };
}

interface OrganizationSettingsFormProps {
  organizationSlug: string;
}

export function OrganizationSettingsForm({
  organizationSlug,
}: OrganizationSettingsFormProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch organization details
  const { data: organization, loading, error, refetch } = useApiQuery<Organization>({
    url: `/api/organizations/${organizationSlug}`,
    enabled: !!organizationSlug,
  });

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: "",
      image: "",
    },
  });

  // Update form when data loads
  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name,
        image: organization.image || "",
      });
    }
  }, [organization, form]);

  // Update mutation
  const updateMutation = useApiMutation<Organization, SettingsFormValues>({
    method: "PATCH",
    onSuccess: () => {
      toast.success("Organization updated successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(error || "Failed to update organization");
    },
  });

  // Delete mutation
  const deleteMutation = useApiMutation<{ success: boolean }, undefined>({
    method: "DELETE",
    onSuccess: () => {
      toast.success("Organization deleted successfully");
      router.push("/dashboard");
    },
    onError: (error) => {
      toast.error(error || "Failed to delete organization");
    },
  });

  const onSubmit = async (values: SettingsFormValues) => {
    setIsSaving(true);
    try {
      await updateMutation.mutate(
        `/api/organizations/${organizationSlug}`,
        values
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteMutation.mutate(
        `/api/organizations/${organizationSlug}`,
        undefined
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const isOwner = organization?.userRole === "OWNER";
  const canEdit = organization?.userRole === "OWNER" || organization?.userRole === "ADMIN";

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-[200px]" />
            <Skeleton className="h-4 w-[300px]" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !organization) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Failed to load organization details. Please try again.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Organization Settings
          </CardTitle>
          <CardDescription>
            Manage your organization&apos;s profile and settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Organization Preview */}
              <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/50">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={organization.image || undefined} />
                  <AvatarFallback className="text-lg">
                    {organization.name[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold">{organization.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Slug: {organization.slug}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {organization._count?.memberships || 0} members
                    {organization.store && ` • Store: ${organization.store.name}`}
                  </p>
                </div>
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="My Organization"
                        disabled={!canEdit}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      This is your organization&apos;s display name
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logo URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://example.com/logo.png"
                        type="url"
                        disabled={!canEdit}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter a URL for your organization&apos;s logo
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {canEdit && (
                <div className="flex justify-end">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      {isOwner && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              Irreversible and destructive actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 border border-destructive/30 rounded-lg">
              <div>
                <h4 className="font-medium">Delete Organization</h4>
                <p className="text-sm text-muted-foreground">
                  Permanently delete this organization and all its data
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={isDeleting}>
                    {isDeleting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Delete Organization
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the
                      organization <strong>{organization.name}</strong> and remove all
                      associated data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete Organization
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
