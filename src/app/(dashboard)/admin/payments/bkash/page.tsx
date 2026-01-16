// src/app/(dashboard)/admin/payments/bkash/page.tsx
// Admin bKash Payments Dashboard - View and manage bKash transactions
"use client";

import { useState, useEffect, useCallback } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  RefreshCw, 
  Search, 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Clock,
  AlertCircle,
  CreditCard,
  DollarSign,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';

interface BkashPayment {
  id: string;
  orderId: string;
  status: string;
  amount: number;
  currency: string;
  bkashPaymentId: string | null;
  createdAt: string;
  updatedAt: string;
  order?: {
    orderNumber: string;
    customerEmail: string;
  };
  metadata?: {
    trxId?: string;
    customerMsisdn?: string;
    payerReference?: string;
  };
}

interface PaymentStats {
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  pendingTransactions: number;
  totalAmount: number;
  successRate: number;
}

export default function BkashPaymentsPage() {
  const [payments, setPayments] = useState<BkashPayment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<BkashPayment | null>(null);

  // Fetch payments - would need a real API endpoint
  const fetchPayments = useCallback(async () => {
    setIsLoading(true);
    try {
      // TODO: Replace with actual API call
      // const response = await fetch('/api/admin/payments/bkash');
      // const data = await response.json();
      
      // Mock data for demonstration
      setPayments([]);
      setStats({
        totalTransactions: 0,
        successfulTransactions: 0,
        failedTransactions: 0,
        pendingTransactions: 0,
        totalAmount: 0,
        successRate: 0,
      });
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      toast.error('Failed to load payments');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Query payment status from bKash
  const handleQueryPayment = async (paymentId: string) => {
    try {
      const response = await fetch('/api/bkash/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentID: paymentId }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Payment status retrieved', {
          description: `Status: ${data.transactionStatus}`,
        });
      } else {
        toast.error('Failed to query payment', {
          description: data.error || 'Unknown error',
        });
      }
    } catch (error) {
      console.error('Query error:', error);
      toast.error('Failed to query payment status');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'SUCCEEDED':
      case 'COMPLETED':
        return <Badge className="bg-green-100 text-green-700">Completed</Badge>;
      case 'PENDING':
      case 'INITIATED':
        return <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>;
      case 'FAILED':
        return <Badge className="bg-red-100 text-red-700">Failed</Badge>;
      case 'REFUNDED':
        return <Badge className="bg-blue-100 text-blue-700">Refunded</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredPayments = payments.filter(payment => 
    payment.bkashPaymentId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    payment.order?.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    payment.order?.customerEmail.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">bKash Payments</h1>
          <p className="text-muted-foreground">
            Manage and monitor bKash payment transactions
          </p>
        </div>
        <Button onClick={fetchPayments} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTransactions}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">৳{stats.totalAmount.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingTransactions}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>All bKash payment transactions</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by payment ID, order..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment ID</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No bKash transactions found
                  </TableCell>
                </TableRow>
              ) : (
                filteredPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-sm">
                      {payment.bkashPaymentId || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{payment.order?.orderNumber}</div>
                      <div className="text-sm text-muted-foreground">
                        {payment.order?.customerEmail}
                      </div>
                    </TableCell>
                    <TableCell>৳{payment.amount.toLocaleString()}</TableCell>
                    <TableCell>{getStatusBadge(payment.status)}</TableCell>
                    <TableCell>
                      {new Date(payment.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => payment.bkashPaymentId && handleQueryPayment(payment.bkashPaymentId)}
                        disabled={!payment.bkashPaymentId}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Configuration Status */}
      <Card>
        <CardHeader>
          <CardTitle>Configuration Status</CardTitle>
          <CardDescription>bKash API integration settings</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="status">
            <TabsList>
              <TabsTrigger value="status">Status</TabsTrigger>
              <TabsTrigger value="endpoints">API Endpoints</TabsTrigger>
              <TabsTrigger value="help">Help</TabsTrigger>
            </TabsList>
            
            <TabsContent value="status" className="space-y-4 pt-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center gap-3 p-4 border rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <div className="font-medium">API Configuration</div>
                    <div className="text-sm text-muted-foreground">
                      Environment variables are set
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 border rounded-lg">
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                  <div>
                    <div className="font-medium">Sandbox Mode</div>
                    <div className="text-sm text-muted-foreground">
                      Using sandbox environment for testing
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="endpoints" className="pt-4">
              <div className="space-y-2 font-mono text-sm">
                <div className="p-2 bg-muted rounded">
                  <span className="text-green-600">POST</span> /api/bkash/create - Initiate payment
                </div>
                <div className="p-2 bg-muted rounded">
                  <span className="text-green-600">POST</span> /api/bkash/execute - Execute payment
                </div>
                <div className="p-2 bg-muted rounded">
                  <span className="text-blue-600">GET</span> /api/bkash/callback - Payment callback
                </div>
                <div className="p-2 bg-muted rounded">
                  <span className="text-green-600">POST</span> /api/bkash/query - Query payment status
                </div>
                <div className="p-2 bg-muted rounded">
                  <span className="text-orange-600">POST</span> /api/bkash/refund - Process refund
                </div>
              </div>
            </TabsContent>

            <TabsContent value="help" className="pt-4">
              <div className="prose prose-sm max-w-none">
                <h4>bKash Integration Guide</h4>
                <ol className="space-y-2">
                  <li>Configure environment variables with your bKash credentials</li>
                  <li>Test in sandbox mode before going to production</li>
                  <li>Update BKASH_BASE_URL for production</li>
                  <li>Set up webhook listener for real-time notifications</li>
                </ol>
                <p className="text-muted-foreground mt-4">
                  For more details, visit the{' '}
                  <a 
                    href="https://developer.bka.sh/docs" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    bKash Developer Portal
                  </a>
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
