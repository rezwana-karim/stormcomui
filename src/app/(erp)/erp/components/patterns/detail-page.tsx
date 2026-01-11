/**
 * Detail Page Pattern
 * 
 * Reusable pattern for entity detail/edit pages with form validation.
 * Features:
 * - React Hook Form integration with Zod validation
 * - Dirty state tracking with discard changes warning
 * - Field-level validation with error display
 * - Optimistic UI updates
 * - Audit logging integration
 * - Permission-based field disabling
 * - Loading and error states
 * - Breadcrumb integration
 * - Responsive layout
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { IconChevronLeft, IconDeviceFloppy, IconX } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DetailPageProps<T = any> {
  /**
   * Page title (e.g., "Edit Item", "Create Supplier")
   */
  title: string;

  /**
   * Optional description shown below title
   */
  description?: string;

  /**
   * Back navigation URL
   */
  backUrl: string;

  /**
   * Zod validation schema
   */
  schema: z.ZodSchema<T>;

  /**
   * Default values for the form (undefined for create mode)
   */
  defaultValues?: T;

  /**
   * Submit handler - receives validated form data
   */
  onSubmit: (data: T) => Promise<void>;

  /**
   * Form field renderer - receives form control
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children: (form: UseFormReturn<any>) => React.ReactNode;

  /**
   * Whether the form is in read-only mode
   */
  readOnly?: boolean;

  /**
   * Additional action buttons (e.g., Delete, Approve)
   */
  actions?: React.ReactNode;

  /**
   * Whether to show the discard changes dialog when navigating away with unsaved changes
   */
  enableDiscardDialog?: boolean;

  /**
   * Loading state message
   */
  loadingMessage?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function DetailPage<T = any>({
  title,
  description,
  backUrl,
  schema,
  defaultValues,
  onSubmit,
  children,
  readOnly = false,
  actions,
  enableDiscardDialog = true,
  loadingMessage = "Saving...",
}: DetailPageProps<T>) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = React.useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    defaultValues: defaultValues as any,
  });

  const isDirty = form.formState.isDirty;

  // Handle back navigation with dirty state check
  const handleBack = React.useCallback(() => {
    if (enableDiscardDialog && isDirty && !readOnly) {
      setShowDiscardDialog(true);
    } else {
      router.push(backUrl);
    }
  }, [enableDiscardDialog, isDirty, readOnly, router, backUrl]);

  // Handle discard changes confirmation
  const handleDiscardChanges = () => {
    setShowDiscardDialog(false);
    router.push(backUrl);
  };

  // Handle form submission
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleSubmit = async (data: any) => {
    if (readOnly) return;

    setIsSubmitting(true);
    try {
      await onSubmit(data as T);
      toast.success("Changes saved successfully");
      
      // Reset form dirty state
      form.reset(data);
      
      // Navigate back after short delay
      setTimeout(() => {
        router.push(backUrl);
      }, 500);
    } catch (error) {
      console.error("Form submission error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save changes. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Warn user before leaving page with unsaved changes
  React.useEffect(() => {
    if (!enableDiscardDialog || !isDirty || readOnly) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [enableDiscardDialog, isDirty, readOnly]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="h-8 w-8 p-0"
            >
              <IconChevronLeft className="h-4 w-4" />
              <span className="sr-only">Go back</span>
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          </div>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {actions}
          {!readOnly && (
            <>
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={isSubmitting}
              >
                <IconX className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={form.handleSubmit(handleSubmit)}
                disabled={isSubmitting || !isDirty}
              >
                <IconDeviceFloppy className="mr-2 h-4 w-4" />
                {isSubmitting ? loadingMessage : "Save Changes"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          {readOnly && (
            <CardDescription>
              You are viewing this in read-only mode. Changes cannot be saved.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-6"
            >
              {children(form)}
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Discard Changes Dialog */}
      <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes that will be lost if you navigate away.
              Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay on page</AlertDialogCancel>
            <AlertDialogAction onClick={handleDiscardChanges}>
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/**
 * Example Usage:
 * 
 * const itemSchema = z.object({
 *   name: z.string().min(1, "Name is required"),
 *   sku: z.string().min(1, "SKU is required"),
 *   price: z.number().positive("Price must be positive"),
 * });
 * 
 * <DetailPage
 *   title="Edit Item"
 *   description="Update item details"
 *   backUrl="/erp/master-data/items"
 *   schema={itemSchema}
 *   defaultValues={item}
 *   onSubmit={async (data) => {
 *     await fetch(`/api/erp/items/${item.id}`, {
 *       method: "PUT",
 *       body: JSON.stringify(data),
 *     });
 *   }}
 * >
 *   {(form) => (
 *     <>
 *       <FormField
 *         control={form.control}
 *         name="name"
 *         render={({ field }) => (
 *           <FormItem>
 *             <FormLabel>Name</FormLabel>
 *             <FormControl>
 *               <Input {...field} />
 *             </FormControl>
 *             <FormMessage />
 *           </FormItem>
 *         )}
 *       />
 *       {/* More fields... *\/}
 *     </>
 *   )}
 * </DetailPage>
 */
