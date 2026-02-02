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
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { 
  Loader2, 
  Send, 
  MessageSquare, 
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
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

interface MessageTag {
  tag: string;
  name: string;
  description: string;
}

const MESSAGE_TAGS: MessageTag[] = [
  {
    tag: 'POST_PURCHASE_UPDATE',
    name: 'Post-Purchase Update',
    description: 'Order status, shipping updates, delivery confirmations',
  },
  {
    tag: 'CONFIRMED_EVENT_UPDATE',
    name: 'Event Update',
    description: 'Updates about confirmed events or appointments',
  },
  {
    tag: 'ACCOUNT_UPDATE',
    name: 'Account Update',
    description: 'Changes to account settings or information',
  },
  {
    tag: 'HUMAN_AGENT',
    name: 'Human Agent',
    description: 'Live agent support response',
  },
];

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
  const [withinWindow, setWithinWindow] = useState(true);
  const [hoursRemaining, setHoursRemaining] = useState<number | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>('');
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

  // Check messaging window
  const checkMessagingWindow = useCallback(async () => {
    if (!messages.length || !conversation?.customerId) return;

    try {
      // Find the last customer message
      const lastCustomerMessage = [...messages]
        .reverse()
        .find((m) => m.isFromCustomer);

      if (!lastCustomerMessage) {
        // No customer messages yet, assume within window
        setWithinWindow(true);
        setHoursRemaining(null);
        return;
      }

      const lastMessageTime = new Date(lastCustomerMessage.createdAt);
      const now = new Date();
      const diffMs = now.getTime() - lastMessageTime.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      // Facebook's 24-hour messaging window
      const isWithinWindow = diffHours < 24;
      const remaining = isWithinWindow ? Math.floor(24 - diffHours) : 0;

      setWithinWindow(isWithinWindow);
      setHoursRemaining(remaining);
    } catch (error) {
      console.error('Failed to check messaging window:', error);
      // Default to assuming within window on error
      setWithinWindow(true);
      setHoursRemaining(null);
    }
  }, [messages, conversation?.customerId]);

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

  // Check messaging window when messages change
  useEffect(() => {
    checkMessagingWindow();
  }, [messages, checkMessagingWindow]);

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

    // Check if tag is required but not selected
    if (!withinWindow && !selectedTag) {
      toast.error('Please select a message tag to send outside the 24-hour window');
      return;
    }

    setSending(true);

    try {
      const requestBody: {
        conversationId: string;
        recipientId: string;
        message: string;
        messageTag?: string;
      } = {
        conversationId,
        recipientId: conversation.customerId,
        message: messageText.trim(),
      };

      // Add message tag if outside window
      if (!withinWindow && selectedTag) {
        requestBody.messageTag = selectedTag;
      }

      const response = await fetch('/api/integrations/facebook/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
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
      setSelectedTag(''); // Reset tag selection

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
        {/* Messaging Window Status */}
        <div className="mb-3 space-y-2">
          <div className="flex items-center justify-between">
            <Badge 
              variant={withinWindow ? 'default' : 'destructive'}
              className="flex items-center gap-1.5"
            >
              {withinWindow ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Within messaging window
                  {hoursRemaining !== null && ` (${hoursRemaining}h remaining)`}
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  Outside 24-hour window
                </>
              )}
            </Badge>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Facebook requires businesses to respond within 24 hours of receiving 
                    a customer message. Outside this window, a message tag must be selected.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Warning Alert */}
          {!withinWindow && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Message Tag Required</AlertTitle>
              <AlertDescription>
                Select an appropriate message tag to send outside the 24-hour window.
              </AlertDescription>
            </Alert>
          )}

          {/* Tag Selector */}
          {!withinWindow && (
            <Select value={selectedTag} onValueChange={setSelectedTag}>
              <SelectTrigger>
                <SelectValue placeholder="Select message tag" />
              </SelectTrigger>
              <SelectContent>
                {MESSAGE_TAGS.map((tag) => (
                  <SelectItem key={tag.tag} value={tag.tag}>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{tag.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {tag.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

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
            disabled={
              sending || 
              !messageText.trim() || 
              !conversation?.customerId ||
              (!withinWindow && !selectedTag)
            }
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
