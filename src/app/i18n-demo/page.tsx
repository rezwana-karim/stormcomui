'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  formatBengaliCurrency,
  formatBengaliDate,
  formatBengaliPhone,
  toBengaliNumerals,
  toWesternNumerals,
  getBengaliGreeting,
  getBengaliMonth,
  getBengaliDay,
} from '@/lib/utils/bengali-numbers';
import {
  calculateSMSCost,
  detectSMSEncoding,
  getSMSEncodingInfo,
  splitSMS,
} from '@/lib/utils/sms-counter';

export default function I18nDemoPage() {
  const [amount, setAmount] = useState(1234.5);
  const [phoneNumber, setPhoneNumber] = useState('+8801812345678');
  const [smsText, setSmsText] = useState('আপনার অর্ডার নিশ্চিত হয়েছে। ধন্যবাদ!');
  const [number, setNumber] = useState('12345');

  const smsCalc = calculateSMSCost(smsText);
  const smsParts = splitSMS(smsText);

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Bengali Localization Demo</h1>
        <p className="text-muted-foreground">
          Interactive demonstration of Bengali number formatting, SMS encoding, and translation features
        </p>
      </div>

      <Tabs defaultValue="numbers" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="numbers">Number Formatting</TabsTrigger>
          <TabsTrigger value="dates">Date & Time</TabsTrigger>
          <TabsTrigger value="sms">SMS Encoding</TabsTrigger>
          <TabsTrigger value="greetings">Greetings</TabsTrigger>
        </TabsList>

        {/* Number Formatting Tab */}
        <TabsContent value="numbers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Currency Formatting</CardTitle>
              <CardDescription>
                Format currency in Bengali with optional Bengali numerals
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="amount">Amount (BDT)</Label>
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Western Numerals</h4>
                  <p className="text-2xl">{formatBengaliCurrency(amount)}</p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Bengali Numerals</h4>
                  <p className="text-2xl">
                    {formatBengaliCurrency(amount, { useBengaliNumerals: true })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Number Conversion</CardTitle>
              <CardDescription>
                Convert between Western and Bengali numerals
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="number">Number</Label>
                <Input
                  id="number"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">To Bengali</h4>
                  <p className="text-2xl">{toBengaliNumerals(number)}</p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">To Western</h4>
                  <p className="text-2xl">{toWesternNumerals(number)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Phone Number Formatting</CardTitle>
              <CardDescription>
                Format Bangladesh phone numbers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="mt-1"
                  placeholder="+8801812345678"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Western Numerals</h4>
                  <p className="text-xl">{formatBengaliPhone(phoneNumber)}</p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Bengali Numerals</h4>
                  <p className="text-xl">
                    {formatBengaliPhone(phoneNumber, { useBengaliNumerals: true })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Date & Time Tab */}
        <TabsContent value="dates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Date Formatting</CardTitle>
              <CardDescription>
                Format dates in Bengali locale
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Western Numerals</h4>
                  <p className="text-xl">{formatBengaliDate(new Date())}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatBengaliDate(new Date(), { format: 'short' })}
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Bengali Numerals</h4>
                  <p className="text-xl">
                    {formatBengaliDate(new Date(), { useBengaliNumerals: true })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatBengaliDate(new Date(), {
                      format: 'short',
                      useBengaliNumerals: true,
                    })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bengali Calendar</CardTitle>
              <CardDescription>
                Month and day names in Bengali
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Current Month</h4>
                  <p className="text-xl">{getBengaliMonth(new Date().getMonth())}</p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Current Day</h4>
                  <p className="text-xl">{getBengaliDay(new Date().getDay())}</p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Current Time</h4>
                  <p className="text-xl">
                    {toBengaliNumerals(new Date().toLocaleTimeString('bn-BD'))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SMS Encoding Tab */}
        <TabsContent value="sms" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SMS Character Counter</CardTitle>
              <CardDescription>
                UTF-16 encoding for Bengali text (70 chars/SMS vs 160 for English)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="smsText">SMS Message</Label>
                <textarea
                  id="smsText"
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  className="mt-1 w-full min-h-[120px] p-3 rounded-md border border-input bg-background"
                  placeholder="Type your message..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Encoding</h4>
                  <p className="text-xl">{smsCalc.encoding}</p>
                  <p className="text-sm text-muted-foreground">
                    {getSMSEncodingInfo(smsCalc.encoding)}
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Character Count</h4>
                  <p className="text-xl">
                    {smsCalc.charCount} / {smsCalc.maxCharsPerSMS}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {smsCalc.remainingChars} characters remaining
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">SMS Count</h4>
                  <p className="text-xl">{smsCalc.smsCount} SMS</p>
                  {smsCalc.smsCount > 1 && (
                    <p className="text-sm text-muted-foreground">
                      Split at {smsCalc.maxCharsMultipart} chars/part
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Cost</h4>
                  <p className="text-xl">৳{smsCalc.costBDT.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">
                    @ ৳1.00 per SMS
                  </p>
                </div>
              </div>

              {smsParts.length > 1 && (
                <div className="space-y-2">
                  <h4 className="font-semibold">SMS Parts ({smsParts.length})</h4>
                  <div className="space-y-1">
                    {smsParts.map((part, index) => (
                      <div key={index} className="p-2 bg-muted rounded text-sm">
                        <span className="font-semibold">Part {index + 1}:</span> {part}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSmsText('Hello! Your order has been confirmed.')}
                >
                  English Example (GSM-7)
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setSmsText('আপনার অর্ডার নিশ্চিত হয়েছে। ধন্যবাদ!')
                  }
                >
                  Bengali Example (UTF-16)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Greetings Tab */}
        <TabsContent value="greetings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Time-based Greetings</CardTitle>
              <CardDescription>
                Dynamic greetings based on current time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <h2 className="text-4xl font-bold mb-4">{getBengaliGreeting()}</h2>
                <p className="text-muted-foreground">
                  Current time: {new Date().toLocaleTimeString('bn-BD')}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cultural Adaptations</CardTitle>
              <CardDescription>
                Bengali cultural context and formatting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Formal Address</h4>
                  <p className="text-xl">আপনি (You - formal)</p>
                  <p className="text-sm text-muted-foreground">
                    Used in e-commerce communications
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Currency Symbol</h4>
                  <p className="text-xl">৳ (Taka)</p>
                  <p className="text-sm text-muted-foreground">
                    Bengali Taka symbol (U+09F3)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
