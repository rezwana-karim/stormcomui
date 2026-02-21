/**
 * Facebook Conversions API Dashboard
 * 
 * Comprehensive UI for managing Meta Conversions API events:
 * - View all conversion events with filtering and pagination
 * - Monitor retry queue status
 * - View event metrics (EMQ, dedup rate, data freshness)
 * - Test event sender for validation
 * 
 * @see https://developers.facebook.com/docs/marketing-api/conversions-api
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Ban,
  Copy,
  Activity,
  BarChart3,
  Send,
  Play,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Zap,
} from 'lucide-react';

// Types
type ConversionEventStatus = 'PENDING' | 'SENT' | 'FAILED' | 'DUPLICATE' | 'EXHAUSTED';

interface ConversionEvent {
  id: string;
  eventName: string;
  eventId: string;
  eventTime: number;
  eventSourceUrl: string | null;
  actionSource: string;
  status: ConversionEventStatus;
  retryCount: number;
  maxRetries: number;
  nextRetryAt: string | null;
  sentAt: string | null;
  lastRetryAt: string | null;
  errorMessage: string | null;
  errorCode: number | null;
  fbtraceId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface EventStats {
  sent: number;
  failed: number;
  pending: number;
  exhausted: number;
  duplicate: number;
  total: number;
}

interface RetryQueueStats {
  pending: number;
  failed: number;
  exhausted: number;
  retryable: number;
}

interface EventNameCount {
  name: string;
  count: number;
}

interface ConversionsDashboardProps {
  integrationId?: string;
  countryCode?: string;
}

// Status badge component
function StatusBadge({ status }: { status: ConversionEventStatus }) {
  const config: Record<ConversionEventStatus, { color: string; icon: typeof CheckCircle2; label: string }> = {
    SENT: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2, label: 'Sent' },
    FAILED: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', icon: XCircle, label: 'Failed' },
    PENDING: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock, label: 'Pending' },
    DUPLICATE: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', icon: Copy, label: 'Duplicate' },
    EXHAUSTED: { color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300', icon: Ban, label: 'Exhausted' },
  };

  const { color, icon: Icon, label } = config[status] || config.PENDING;

  return (
    <Badge variant="outline" className={`gap-1 ${color}`}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}

// Metric card component
function MetricCard({ 
  title, 
  value, 
  description, 
  icon: Icon, 
  trend,
  color = 'text-primary',
}: { 
  title: string; 
  value: number | string; 
  description?: string;
  icon: typeof Activity;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <div className="text-2xl font-bold">{value}</div>
          {trend && (
            trend === 'up' ? (
              <TrendingUp className="h-4 w-4 text-green-500" />
            ) : trend === 'down' ? (
              <TrendingDown className="h-4 w-4 text-red-500" />
            ) : null
          )}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ConversionsDashboard({ integrationId: _integrationId }: ConversionsDashboardProps) {
  // State
  const [events, setEvents] = useState<ConversionEvent[]>([]);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [retryStats, setRetryStats] = useState<RetryQueueStats | null>(null);
  const [eventNames, setEventNames] = useState<EventNameCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingRetry, setProcessingRetry] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [eventNameFilter, setEventNameFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Test event dialog
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [testEventName, setTestEventName] = useState('PageView');
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  // Fetch events
  const fetchEvents = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (eventNameFilter && eventNameFilter !== 'all') params.set('eventName', eventNameFilter);
      if (searchQuery) params.set('search', searchQuery);

      const response = await fetch(`/api/integrations/facebook/conversions?${params}`, {
        credentials: 'include',
      });
      const data = await response.json();

      if (data.success) {
        setEvents(data.events || []);
        setStats(data.stats);
        setEventNames(data.eventNames || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalCount(data.pagination?.totalCount || 0);
      } else {
        toast.error(data.error || 'Failed to fetch events');
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      toast.error('Failed to fetch conversion events');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, limit, statusFilter, eventNameFilter, searchQuery]);

  // Fetch retry queue stats
  const fetchRetryStats = useCallback(async () => {
    try {
      const response = await fetch('/api/integrations/facebook/conversions/retry', {
        credentials: 'include',
      });
      const data = await response.json();

      if (data.success) {
        setRetryStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching retry stats:', error);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchEvents();
    fetchRetryStats();
  }, [fetchEvents, fetchRetryStats]);

  // Process retry queue
  const handleProcessRetry = async () => {
    setProcessingRetry(true);
    try {
      const response = await fetch('/api/integrations/facebook/conversions/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 50 }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(
          `Processed ${data.processed} events: ${data.successful} sent, ${data.failed} failed, ${data.exhausted} exhausted`
        );
        fetchEvents(true);
        fetchRetryStats();
      } else {
        toast.error(data.error || 'Failed to process retry queue');
      }
    } catch (error) {
      console.error('Error processing retry:', error);
      toast.error('Failed to process retry queue');
    } finally {
      setProcessingRetry(false);
    }
  };

  // Send test event
  const handleSendTestEvent = async () => {
    setSendingTest(true);
    try {
      const eventData = {
        eventName: testEventName,
        eventId: `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        eventSourceUrl: window.location.href,
        userData: {
          email: testEmail || undefined,
          clientIpAddress: '0.0.0.0',
          clientUserAgent: navigator.userAgent,
        },
        customData: testEventName === 'Purchase' ? {
          currency: 'USD',
          value: 99.99,
        } : undefined,
      };

      const response = await fetch('/api/integrations/facebook/conversions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });

      const data = await response.json();

      if (data.success || data.persisted) {
        toast.success(
          data.success
            ? `Test event sent! Events received: ${data.eventsReceived}`
            : `Event persisted (will retry). Error: ${data.error}`
        );
        setTestDialogOpen(false);
        fetchEvents(true);
      } else {
        toast.error(data.error || 'Failed to send test event');
      }
    } catch (error) {
      console.error('Error sending test event:', error);
      toast.error('Failed to send test event');
    } finally {
      setSendingTest(false);
    }
  };

  // Copy event ID to clipboard
  const copyEventId = (eventId: string) => {
    navigator.clipboard.writeText(eventId);
    toast.success('Event ID copied to clipboard');
  };

  // Format date for display
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString();
  };

  // Calculate success rate
  const successRate = stats 
    ? Math.round((stats.sent / Math.max(stats.total - stats.duplicate, 1)) * 100)
    : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Events Sent"
          value={stats?.sent || 0}
          description={`${successRate}% success rate`}
          icon={CheckCircle2}
          color="text-green-600"
          trend={successRate >= 90 ? 'up' : successRate < 70 ? 'down' : 'neutral'}
        />
        <MetricCard
          title="Failed Events"
          value={stats?.failed || 0}
          description={`${retryStats?.retryable || 0} ready for retry`}
          icon={XCircle}
          color="text-red-600"
        />
        <MetricCard
          title="Pending"
          value={stats?.pending || 0}
          description="Queued for processing"
          icon={Clock}
          color="text-yellow-600"
        />
        <MetricCard
          title="Deduplicated"
          value={stats?.duplicate || 0}
          description="Duplicate events prevented"
          icon={Copy}
          color="text-blue-600"
        />
      </div>

      {/* Retry Queue Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Retry Queue
              </CardTitle>
              <CardDescription>
                Failed events awaiting retry with exponential backoff
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchRetryStats}
                disabled={refreshing}
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                size="sm"
                onClick={handleProcessRetry}
                disabled={processingRetry || (retryStats?.retryable || 0) === 0}
              >
                {processingRetry ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Process Queue
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{retryStats?.pending || 0}</div>
              <div className="text-xs text-muted-foreground">Pending</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-red-600">{retryStats?.failed || 0}</div>
              <div className="text-xs text-muted-foreground">Failed</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">{retryStats?.retryable || 0}</div>
              <div className="text-xs text-muted-foreground">Ready for Retry</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-gray-600">{retryStats?.exhausted || 0}</div>
              <div className="text-xs text-muted-foreground">Exhausted</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Events Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Conversion Events
              </CardTitle>
              <CardDescription>
                {totalCount} total events • Page {page} of {totalPages}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Filters */}
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="SENT">Sent</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="DUPLICATE">Duplicate</SelectItem>
                  <SelectItem value="EXHAUSTED">Exhausted</SelectItem>
                </SelectContent>
              </Select>

              <Select value={eventNameFilter} onValueChange={(v) => { setEventNameFilter(v); setPage(1); }}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="All Events" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  {eventNames.map(en => (
                    <SelectItem key={en.name} value={en.name}>
                      {en.name} ({en.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                placeholder="Search event ID..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="w-[180px]"
              />

              <Button
                variant="outline"
                size="icon"
                onClick={() => fetchEvents(true)}
                disabled={refreshing}
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>

              <Button onClick={() => setTestDialogOpen(true)}>
                <Send className="mr-2 h-4 w-4" />
                Test Event
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Event ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Retry</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Sent At</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No conversion events found
                    </TableCell>
                  </TableRow>
                ) : (
                  events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell>
                        <div className="font-medium">{event.eventName}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {event.eventSourceUrl || '—'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => copyEventId(event.eventId)}
                                className="font-mono text-xs hover:underline cursor-pointer"
                              >
                                {event.eventId.slice(0, 12)}...
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{event.eventId}</p>
                              <p className="text-xs text-muted-foreground">Click to copy</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={event.status} />
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {event.retryCount}/{event.maxRetries}
                        </div>
                        {event.nextRetryAt && event.status === 'FAILED' && (
                          <div className="text-xs text-muted-foreground">
                            Next: {formatDate(event.nextRetryAt)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDate(event.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDate(event.sentAt)}
                      </TableCell>
                      <TableCell>
                        {event.errorMessage && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <AlertCircle className="h-4 w-4 text-red-500 cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[300px]">
                                <p className="font-medium">Error</p>
                                <p className="text-xs">{event.errorMessage}</p>
                                {event.errorCode && (
                                  <p className="text-xs text-muted-foreground">Code: {event.errorCode}</p>
                                )}
                                {event.fbtraceId && (
                                  <p className="text-xs text-muted-foreground">Trace: {event.fbtraceId}</p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, totalCount)} of {totalCount}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Event Manager Link */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Meta Events Manager
          </CardTitle>
          <CardDescription>
            View detailed event metrics, Event Match Quality (EMQ), and deduplication rates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="text-sm">
                Monitor these metrics in Meta Events Manager for optimal ad performance:
              </p>
              <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                <li><strong>Event Match Quality:</strong> How well customer data matches Facebook accounts</li>
                <li><strong>Deduplication Rate:</strong> Pixel vs Conversions API event dedup percentage</li>
                <li><strong>Data Freshness:</strong> Time delay between events and API receipt</li>
              </ul>
            </div>
            <Button variant="outline" asChild>
              <a
                href="https://business.facebook.com/events_manager2"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Open Events Manager
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Test Event Dialog */}
      <Dialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Test Event</DialogTitle>
            <DialogDescription>
              Send a test conversion event to validate your integration. Use a test email or leave blank.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="event-name">Event Name</Label>
              <Select value={testEventName} onValueChange={setTestEventName}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PageView">PageView</SelectItem>
                  <SelectItem value="ViewContent">ViewContent</SelectItem>
                  <SelectItem value="AddToCart">AddToCart</SelectItem>
                  <SelectItem value="InitiateCheckout">InitiateCheckout</SelectItem>
                  <SelectItem value="Purchase">Purchase</SelectItem>
                  <SelectItem value="Lead">Lead</SelectItem>
                  <SelectItem value="CompleteRegistration">CompleteRegistration</SelectItem>
                  <SelectItem value="Search">Search</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="test-email">Email (optional)</Label>
              <Input
                id="test-email"
                type="email"
                placeholder="test@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Email will be hashed before sending to Meta
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendTestEvent} disabled={sendingTest}>
              {sendingTest ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send Test Event
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
