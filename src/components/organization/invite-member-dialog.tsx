"use client";

/**
 * Invite Member Dialog Component
 * Dialog for inviting new members to an organization
 */

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, UserPlus, ShieldCheck, User, Eye } from "lucide-react";
import { useApiMutation } from "@/hooks/useApiQuery";

const inviteSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  role: z.enum(["ADMIN", "MEMBER", "VIEWER"], {
    message: "Please select a role",
  }),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

interface InviteMemberDialogProps {
  organizationSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  userRole?: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
}

const roleDescriptions = {
  ADMIN: "Can manage members and organization settings",
  MEMBER: "Can view and collaborate on organization resources",
  VIEWER: "Read-only access to organization resources",
};

export function InviteMemberDialog({
  organizationSlug,
  open,
  onOpenChange,
  onSuccess,
  userRole,
}: InviteMemberDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      role: "MEMBER",
    },
  });

  const inviteMutation = useApiMutation<
    { id: string; role: string; user: { email: string } },
    InviteFormValues
  >({
    method: "POST",
    onSuccess: (data) => {
      toast.success(`Invited ${data.user?.email || 'member'} successfully`);
      form.reset();
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(error || "Failed to invite member");
    },
  });

  const onSubmit = async (values: InviteFormValues) => {
    setIsSubmitting(true);
    try {
      await inviteMutation.mutate(
        `/api/organizations/${organizationSlug}/invite`,
        values
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Only OWNER can invite ADMINs
  const canInviteAdmin = userRole === 'OWNER';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Invite Team Member
          </DialogTitle>
          <DialogDescription>
            Invite a new member to your organization. They must have an existing account.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="teammate@example.com"
                      type="email"
                      autoComplete="email"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter the email of the person you want to invite
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {canInviteAdmin && (
                        <SelectItem value="ADMIN">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            <div className="flex flex-col">
                              <span>Admin</span>
                              <span className="text-xs text-muted-foreground">
                                {roleDescriptions.ADMIN}
                              </span>
                            </div>
                          </div>
                        </SelectItem>
                      )}
                      <SelectItem value="MEMBER">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <div className="flex flex-col">
                            <span>Member</span>
                            <span className="text-xs text-muted-foreground">
                              {roleDescriptions.MEMBER}
                            </span>
                          </div>
                        </div>
                      </SelectItem>
                      <SelectItem value="VIEWER">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4" />
                          <div className="flex flex-col">
                            <span>Viewer</span>
                            <span className="text-xs text-muted-foreground">
                              {roleDescriptions.VIEWER}
                            </span>
                          </div>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Send Invite
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
