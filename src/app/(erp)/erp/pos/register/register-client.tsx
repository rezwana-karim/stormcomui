"use client";

import * as React from "react";
import { IconBarcode, IconCash, IconCreditCard, IconTrash, IconPrinter } from "@tabler/icons-react";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface SearchItem {
  id: string;
  name: string;
  sku: string;
  standardCost: number | null;
  requiresPrescription: boolean;
}

interface CartItem {
  id: string;
  itemId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  lotId?: string;
  prescriptionId?: string;
}

interface CurrentShift {
  id: string;
  shiftNumber: string;
  cashierId: string;
  openedAt: Date | string;
  openingCash: number;
  status: string;
}

const saleSchema = z.object({
  customerId: z.string().optional(),
  paymentMethod: z.enum(["CASH", "CARD", "INSURANCE", "MOBILE_MONEY"]),
  amountReceived: z.number().positive(),
  prescriptionId: z.string().optional(),
});

type SaleFormData = z.infer<typeof saleSchema>;

export default function POSRegister({ currentShift }: { currentShift: CurrentShift | null }) {
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<SearchItem[]>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const form = useForm<SaleFormData>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      paymentMethod: "CASH",
      amountReceived: 0,
    },
  });

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.15; // 15% tax
  const total = subtotal + tax;

  const handleSearch = React.useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const res = await fetch(`/api/erp/items?search=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("Search failed");
      const items = await res.json();
      setSearchResults(items);
    } catch (error) {
      toast.error("Failed to search items");
      console.error(error);
    }
  }, []);

  const handleBarcodeSearch = React.useCallback(async (barcode: string) => {
    try {
      const res = await fetch(`/api/erp/items?barcode=${encodeURIComponent(barcode)}`);
      if (!res.ok) throw new Error("Item not found");
      const item = await res.json();
      
      if (item) {
        addToCart(item);
        setSearchQuery("");
        setSearchResults([]);
      }
    } catch (error) {
      toast.error("Item not found");
      console.error(error);
    }
  }, []);

  const addToCart = (item: SearchItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.itemId === item.id);
      if (existing) {
        return prev.map((i) =>
          i.itemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: `cart-${Date.now()}`,
          itemId: item.id,
          name: item.name,
          sku: item.sku,
          price: item.standardCost || 0,
          quantity: 1,
        },
      ];
    });
    toast.success(`${item.name} added to cart`);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  const updateQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === cartItemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleCompleteSale = async (data: SaleFormData) => {
    if (!currentShift) {
      toast.error("No active shift. Please open a shift first.");
      return;
    }

    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    if (data.paymentMethod === "CASH" && data.amountReceived < total) {
      toast.error("Insufficient payment amount");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch("/api/pos/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: currentShift.id,
          customerId: data.customerId,
          paymentMethod: data.paymentMethod,
          subtotal,
          taxAmount: tax,
          totalAmount: total,
          amountReceived: data.amountReceived,
          changeGiven: data.paymentMethod === "CASH" ? data.amountReceived - total : 0,
          lines: cart.map((item) => ({
            itemId: item.itemId,
            lotId: item.lotId,
            quantity: item.quantity,
            unitPrice: item.price,
            lineTotal: item.price * item.quantity,
            prescriptionId: item.prescriptionId,
          })),
        }),
      });

      if (!res.ok) throw new Error("Failed to complete sale");

      const sale = await res.json();
      toast.success(`Sale completed! Receipt #${sale.receiptNumber}`);
      
      // Reset cart and form
      setCart([]);
      form.reset();

      // Print receipt (optional)
      // printReceipt(sale);
    } catch (error) {
      toast.error("Failed to complete sale");
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const query = searchQuery.trim();
        
        // Check if it's a barcode (numeric and length > 8)
        if (/^\d{8,}$/.test(query)) {
          handleBarcodeSearch(query);
        } else {
          handleSearch(query);
        }
      }
    },
    [searchQuery, handleBarcodeSearch, handleSearch]
  );

  if (!currentShift) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Active Shift</CardTitle>
          <CardDescription>
            Please open a cashier shift before processing sales
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button onClick={() => window.location.href = "/erp/pos/shifts"}>
            Open Shift
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Cart Section */}
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Current Sale</CardTitle>
                <CardDescription>
                  Shift: {currentShift.shiftNumber} • Started {new Date(currentShift.openedAt).toLocaleTimeString()}
                </CardDescription>
              </div>
              <Badge variant="success">Shift Active</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <IconBarcode className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Scan barcode or search item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => handleSearch(searchQuery)}>Search</Button>
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <Card>
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => addToCart(item)}
                        className="w-full text-left p-2 hover:bg-muted rounded-md"
                      >
                        <div className="font-medium">{item.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {item.sku} • ${item.standardCost?.toFixed(2) || "0.00"}
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Cart Items */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead className="w-24">Qty</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cart.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Cart is empty. Scan or search for items.
                    </TableCell>
                  </TableRow>
                ) : (
                  cart.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.sku}</div>
                      </TableCell>
                      <TableCell>${item.price.toFixed(2)}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(item.id, parseInt(e.target.value) || 1)
                          }
                          className="w-20"
                        />
                      </TableCell>
                      <TableCell>${(item.price * item.quantity).toFixed(2)}</TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <IconTrash className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Payment Section */}
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-medium">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (15%):</span>
                <span className="font-medium">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCompleteSale)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Method</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="CASH">Cash</SelectItem>
                          <SelectItem value="CARD">Card</SelectItem>
                          <SelectItem value="INSURANCE">Insurance</SelectItem>
                          <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amountReceived"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount Received</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {form.watch("paymentMethod") === "CASH" && form.watch("amountReceived") > total && (
                  <div className="p-3 bg-muted rounded-md">
                    <div className="text-sm">Change:</div>
                    <div className="text-2xl font-bold">
                      ${(form.watch("amountReceived") - total).toFixed(2)}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1" disabled={isProcessing}>
                    <IconCash className="mr-2 h-4 w-4" />
                    Complete Sale
                  </Button>
                  <Button type="button" variant="outline" disabled={isProcessing}>
                    <IconPrinter className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
