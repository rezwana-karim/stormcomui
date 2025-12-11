/**
 * Cash on Delivery Payment Component
 * Handles COD payment option for Bangladesh market
 */

'use client';

import { useState } from 'react';
import { Banknote, Phone, Calendar, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

interface CodPaymentProps {
  subtotal: number;
  shipping: number;
  tax: number;
  onPlaceOrder: (phoneNumber: string) => void;
  isSubmitting: boolean;
}

// Bangladesh phone validation: +880 or 880 or 01XXXXXXXXX
const BD_PHONE_REGEX = /^(\+880|880|0)?1[3-9]\d{8}$/;

// COD fee: BDT 50 for orders < 500, free for >= 500
const COD_FEE_THRESHOLD = 500;
const COD_FEE_AMOUNT = 50;

export function CodPayment({
  subtotal,
  shipping,
  tax,
  onPlaceOrder,
  isSubmitting,
}: CodPaymentProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  // Calculate COD fee
  const codFee = subtotal < COD_FEE_THRESHOLD ? COD_FEE_AMOUNT : 0;
  const total = subtotal + shipping + tax + codFee;

  // Calculate estimated delivery date (5-7 days from now)
  const estimatedDeliveryStart = new Date();
  estimatedDeliveryStart.setDate(estimatedDeliveryStart.getDate() + 5);
  const estimatedDeliveryEnd = new Date();
  estimatedDeliveryEnd.setDate(estimatedDeliveryEnd.getDate() + 7);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const validatePhone = (value: string) => {
    if (!value) {
      setPhoneError('Phone number is required');
      return false;
    }
    
    if (!BD_PHONE_REGEX.test(value)) {
      setPhoneError('Please enter a valid Bangladesh phone number (e.g., 01XXXXXXXXX)');
      return false;
    }
    
    setPhoneError('');
    return true;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPhoneNumber(value);
    
    // Clear error when user types
    if (phoneError) {
      setPhoneError('');
    }
  };

  const handlePhoneBlur = () => {
    if (phoneNumber) {
      validatePhone(phoneNumber);
    }
  };

  const handlePlaceOrder = () => {
    if (validatePhone(phoneNumber) && termsAccepted) {
      onPlaceOrder(phoneNumber);
    }
  };

  const isValid = BD_PHONE_REGEX.test(phoneNumber) && termsAccepted;

  return (
    <div className="space-y-6">
      {/* COD Information */}
      <Alert className="border-amber-200 bg-amber-50">
        <AlertCircle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-900">
          <div className="space-y-1">
            <p className="font-medium">নগদে পণ্য গ্রহণের সময় পেমেন্ট করুন</p>
            <p className="text-sm">Pay cash when you receive the products at your doorstep</p>
          </div>
        </AlertDescription>
      </Alert>

      {/* COD Fee Notice */}
      {codFee > 0 && (
        <Alert className="border-amber-200 bg-amber-50">
          <Banknote className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-900">
            <p className="text-sm">
              ৳{COD_FEE_AMOUNT} COD charge applies for orders under ৳{COD_FEE_THRESHOLD}.
              Orders ৳{COD_FEE_THRESHOLD} and above have free COD.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {/* Phone Number Input */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cod-phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>Contact Phone Number</span>
                <span className="text-xs text-muted-foreground">(যোগাযোগের ফোন নম্বর)</span>
              </Label>
              <Input
                id="cod-phone"
                type="tel"
                placeholder="01XXXXXXXXX"
                value={phoneNumber}
                onChange={handlePhoneChange}
                onBlur={handlePhoneBlur}
                className={phoneError ? 'border-red-500' : ''}
                aria-invalid={!!phoneError}
                aria-describedby={phoneError ? 'phone-error' : undefined}
              />
              {phoneError && (
                <p id="phone-error" className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {phoneError}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Enter your Bangladesh mobile number (01XXXXXXXXX format)
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Estimated Delivery */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Estimated Delivery</p>
              <p className="text-sm text-muted-foreground">
                {formatDate(estimatedDeliveryStart)} - {formatDate(estimatedDeliveryEnd)} (5-7 business days)
              </p>
              <p className="text-xs text-muted-foreground">
                আনুমানিক ডেলিভারি: ৫-৭ কার্যদিবস
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Order Breakdown */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal (সাবটোটাল)</span>
              <span>৳{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Shipping (শিপিং)</span>
              <span>৳{shipping.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Tax (ট্যাক্স)</span>
              <span>৳{tax.toFixed(2)}</span>
            </div>
            {codFee > 0 && (
              <div className="flex justify-between text-sm text-amber-700">
                <span>COD Fee (নগদ পেমেন্ট চার্জ)</span>
                <span>৳{codFee.toFixed(2)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-lg font-bold">
              <span>Total (মোট)</span>
              <span>৳{total.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terms and Conditions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="cod-terms"
              checked={termsAccepted}
              onCheckedChange={(checked) => setTermsAccepted(checked === true)}
              aria-label="Accept terms and conditions"
            />
            <div className="space-y-1 leading-none">
              <Label
                htmlFor="cod-terms"
                className="text-sm font-medium leading-relaxed cursor-pointer"
              >
                আমি প্রোডাক্ট রিসিভ করার সময় টাকা প্রদান করব
              </Label>
              <p className="text-xs text-muted-foreground">
                I agree to pay cash upon receiving the products
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Place Order Button */}
      <Button
        className="w-full"
        size="lg"
        onClick={handlePlaceOrder}
        disabled={!isValid || isSubmitting}
      >
        {isSubmitting ? (
          <>Processing...</>
        ) : (
          <>
            Place Order (অর্ডার করুন) - ৳{total.toFixed(2)}
          </>
        )}
      </Button>

      {/* Security Notice */}
      <p className="text-xs text-center text-muted-foreground">
        আপনার অর্ডার নিশ্চিত করার জন্য আপনি আমাদের শর্তাবলী এবং গোপনীয়তা নীতির সাথে সম্মত হচ্ছেন
        <br />
        By placing your order, you agree to our Terms of Service and Privacy Policy
      </p>
    </div>
  );
}
