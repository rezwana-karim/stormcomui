"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Ban } from "lucide-react";

/**
 * Public payment cancellation page
 * Displays cancellation message without requiring authentication
 */
export default function PaymentCancelledPage() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100">
            <Ban className="h-6 w-6 text-yellow-600" />
          </div>
          <CardTitle>Payment Cancelled</CardTitle>
          <CardDescription>
            You cancelled the payment process. No charges were made.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your subscription has not been changed. You can try upgrading again at any time.
          </p>
          <div className="space-y-2">
            <Button
              onClick={() => router.push("/login?callbackUrl=/settings/billing")}
              className="w-full"
            >
              Go to Billing
            </Button>
            <Button
              onClick={() => router.push("/")}
              className="w-full"
              variant="outline"
            >
              Return Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
