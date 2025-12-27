/**
 * Facebook Messages List Component
 * 
 * List of customer messages from Facebook Messenger.
 * Shows unread count, message preview, and reply functionality.
 * 
 * @module components/integrations/facebook/facebook-messages-list
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import { MessageCircle, Reply, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface FacebookMessage {
  id: string;
  facebookUserId: string;
  customerName?: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  hasReplied: boolean;
}

interface FacebookMessagesListProps {
  messages: FacebookMessage[];
  onRefresh?: () => void;
}

export function FacebookMessagesList({ messages, onRefresh }: FacebookMessagesListProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'replied'>('all');
  const [replyingTo, setReplyingTo] = useState<FacebookMessage | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const handleSendReply = async () => {
    if (!replyingTo || !replyText.trim()) return;

    setSending(true);
    try {
      const response = await fetch('/api/facebook/messages/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: replyingTo.id,
          reply: replyText,
        }),
      });

      if (!response.ok) throw new Error('Failed to send reply');

      toast.success('Reply sent successfully');
      setReplyingTo(null);
      setReplyText('');
      onRefresh?.();
    } catch (error) {
      toast.error('Failed to send reply');
      console.error('Reply error:', error);
    } finally {
      setSending(false);
    }
  };

  const filteredMessages = messages.filter((msg) => {
    if (filter === 'unread') return !msg.isRead;
    if (filter === 'replied') return msg.hasReplied;
    return true;
  });

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-muted-foreground" />
            <h3 className="font-medium">Customer Messages</h3>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="rounded-full">
                {unreadCount}
              </Badge>
            )}
          </div>
          <Select value={filter} onValueChange={(value) => setFilter(value as 'all' | 'unread' | 'replied')}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Messages</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="replied">Replied</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          {filteredMessages.length > 0 ? (
            filteredMessages.map((message) => (
              <Card 
                key={message.id}
                className={!message.isRead ? 'border-blue-500 dark:border-blue-600' : ''}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-medium">
                          {message.customerName || `User ${message.facebookUserId.slice(0, 8)}`}
                        </p>
                        {!message.isRead && (
                          <Badge variant="destructive" className="rounded-full text-xs">
                            New
                          </Badge>
                        )}
                        {message.hasReplied && (
                          <Badge variant="outline" className="text-xs">
                            Replied
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {message.message}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {getRelativeTime(message.createdAt)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReplyingTo(message)}
                      className="gap-1 shrink-0"
                    >
                      <Reply className="h-3 w-3" />
                      Reply
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center justify-center text-center">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">
                    {filter === 'all'
                      ? 'No messages yet'
                      : filter === 'unread'
                      ? 'No unread messages'
                      : 'No replied messages'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Customer messages from Facebook Messenger will appear here
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {replyingTo && (
        <Dialog open onOpenChange={() => setReplyingTo(null)}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Reply to Customer</DialogTitle>
              <DialogDescription>
                Replying to {replyingTo.customerName || `User ${replyingTo.facebookUserId.slice(0, 8)}`}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="bg-muted rounded-lg p-3">
                <p className="text-sm text-muted-foreground mb-1">Original Message:</p>
                <p className="text-sm">{replyingTo.message}</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="reply" className="text-sm font-medium">
                  Your Reply
                </label>
                <Textarea
                  id="reply"
                  placeholder="Type your reply here..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={4}
                  disabled={sending}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReplyingTo(null)}
                disabled={sending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSendReply}
                disabled={sending || !replyText.trim()}
              >
                {sending ? 'Sending...' : 'Send Reply'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
