/**
 * Message Thread Component
 * 
 * Displays messages for a conversation with:
 * - Message list grouped by sender
 * - Timestamp display
 * - Send message form
 * - Auto-scroll to latest message
 * - Loading and empty states
 */

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Loader2, Send, MessageSquare, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  facebookMessageId: string;
  text: string | null;
  attachments: Array<{
    id: string;
    mime_type: string;
    name: string;
    image_data?: {
      url: string;
      preview_url?: string;
    };
  }> | null;
  fromUserId: string;
  fromUserName: string | null;
  toUserId: string | null;
  isFromCustomer: boolean;
  isRead: boolean;
  createdAt: Date;
}

interface Conversation {
  id: string;
  conversationId: string;
  customerId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  unreadCount: number;
}

interface Props {
  conversationId: string;
  conversation?: Conversation | null;
  onMessageSent?: () => void;
}

export function MessageThread({ conversationId, conversation, onMessageSent }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const scrollToBottomRef = useRef<HTMLDivElement>(null);
  const isInitialLoad = useRef(true);

  // Mark conversation as read
  const markAsRead = useCallback(async () => {
    try {
      await fetch(
        `/api/integrations/facebook/messages/${conversationId}/read`,
        {
          method: 'PATCH',
        }
      );
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  }, [conversationId]);

  // Fetch messages
  const fetchMessages = useCallback(async (sync = false, cursor?: string | null) => {
    try {
      if (sync) {
        setSyncing(true);
      } else if (!cursor) {
        setLoading(true);
      }

      const params = new URLSearchParams({
        limit: '50',
      });

      if (cursor) {
        params.set('cursor', cursor);
      }

      if (sync) {
        params.set('sync', 'true');
      }

      const response = await fetch(
        `/api/integrations/facebook/messages/${conversationId}?${params}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch messages');
      }

      // Reverse messages to show oldest first
      const reversedMessages = [...data.messages].reverse();

      if (cursor) {
        // Load more - prepend older messages
        setMessages((prev) => [...reversedMessages, ...prev]);
      } else {
        // Initial load or refresh
        setMessages(reversedMessages);
      }

      setHasMore(data.pagination.hasMore);
      setNextCursor(data.pagination.nextCursor);

      // Mark as read
      if (conversation?.unreadCount && conversation.unreadCount > 0) {
        markAsRead();
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to load messages'
      );
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [conversationId, conversation?.unreadCount, markAsRead]);

  // Initial load
  useEffect(() => {
    fetchMessages(false);
    isInitialLoad.current = true;
  }, [fetchMessages]);

  // Auto-scroll to bottom on initial load or new message
  useEffect(() => {
    if (isInitialLoad.current && messages.length > 0) {
      scrollToBottomRef.current?.scrollIntoView({ behavior: 'instant' });
      isInitialLoad.current = false;
    }
  }, [messages]);

  // Handle send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!messageText.trim() || !conversation?.customerId) {
      return;
    }

    setSending(true);

    try {
      const response = await fetch('/api/integrations/facebook/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId,
          recipientId: conversation.customerId,
          message: messageText.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      // Add message to local state
      const newMessage: Message = {
        id: data.messageId,
        facebookMessageId: data.messageId,
        text: messageText.trim(),
        attachments: null,
        fromUserId: 'page',
        fromUserName: null,
        toUserId: conversation.customerId,
        isFromCustomer: false,
        isRead: true,
        createdAt: new Date(),
      };

      setMessages((prev) => [...prev, newMessage]);
      setMessageText('');

      // Scroll to bottom
      setTimeout(() => {
        scrollToBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      // Notify parent
      onMessageSent?.();

      toast.success('Message sent');
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to send message'
      );
    } finally {
      setSending(false);
    }
  };

  // Handle sync
  const handleSync = () => {
    fetchMessages(true);
  };

  // Handle load more
  const handleLoadMore = () => {
    if (hasMore && nextCursor) {
      fetchMessages(false, nextCursor);
    }
  };

  // Format timestamp
  const formatTimestamp = (date: Date) => {
    const messageDate = new Date(date);
    const now = new Date();
    const isToday = messageDate.toDateString() === now.toDateString();

    if (isToday) {
      return messageDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    }

    return messageDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Get initials
  const getInitials = (name: string | null) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src="" alt={conversation?.customerName || 'Customer'} />
              <AvatarFallback>
                {getInitials(conversation?.customerName || null)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold">
                {conversation?.customerName || 'Unknown Customer'}
              </h2>
              {conversation?.customerEmail && (
                <p className="text-xs text-muted-foreground">
                  {conversation.customerEmail}
                </p>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSync}
            disabled={syncing}
          >
            <RefreshCw className={cn('h-4 w-4', syncing && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {hasMore && (
          <div className="flex justify-center mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLoadMore}
            >
              Load older messages
            </Button>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
            <p className="text-sm text-muted-foreground">
              Send a message to start the conversation
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex gap-3',
                  !message.isFromCustomer && 'flex-row-reverse'
                )}
              >
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src="" alt={message.fromUserName || 'User'} />
                  <AvatarFallback>
                    {getInitials(message.fromUserName)}
                  </AvatarFallback>
                </Avatar>

                <div
                  className={cn(
                    'flex flex-col gap-1',
                    !message.isFromCustomer && 'items-end'
                  )}
                >
                  <Card
                    className={cn(
                      'p-3 max-w-md',
                      message.isFromCustomer
                        ? 'bg-muted'
                        : 'bg-primary text-primary-foreground'
                    )}
                  >
                    {message.text && (
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {message.text}
                      </p>
                    )}
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {message.attachments.map((attachment) => (
                          <div key={attachment.id}>
                            {attachment.image_data?.url && (
                              <div className="relative">
                                <Image
                                  src={attachment.image_data.url}
                                  alt={attachment.name}
                                  width={400}
                                  height={300}
                                  className="rounded max-w-full h-auto"
                                  unoptimized
                                />
                              </div>
                            )}
                            {!attachment.image_data && (
                              <p className="text-xs">{attachment.name}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                  <span className="text-xs text-muted-foreground px-1">
                    {formatTimestamp(message.createdAt)}
                  </span>
                </div>
              </div>
            ))}
            <div ref={scrollToBottomRef} />
          </div>
        )}
      </ScrollArea>

      {/* Send message form */}
      <div className="border-t p-4">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Textarea
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Type a message..."
            className="min-h-[60px] resize-none"
            disabled={sending || !conversation?.customerId}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending || !messageText.trim() || !conversation?.customerId}
            className="h-[60px] w-[60px]"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
        {!conversation?.customerId && (
          <p className="text-xs text-muted-foreground mt-2">
            Cannot send messages to this conversation
          </p>
        )}
      </div>
    </div>
  );
}
