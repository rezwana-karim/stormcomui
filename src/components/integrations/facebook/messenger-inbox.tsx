/**
 * Messenger Inbox Component
 * 
 * Displays a list of Facebook Messenger conversations with:
 * - Search functionality
 * - Filter by unread
 * - Conversation cards with avatar, name, snippet, timestamp
 * - Unread badge
 * - Click to select conversation
 * - Refresh button
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, RefreshCw, MessageCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Conversation {
  id: string;
  conversationId: string;
  customerId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  messageCount: number;
  unreadCount: number;
  snippet: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface Props {
  selectedConversationId?: string;
  onSelectConversation: (conversation: Conversation) => void;
}

export function MessengerInbox({ selectedConversationId, onSelectConversation }: Props) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch conversations
  const fetchConversations = useCallback(async (sync = false) => {
    try {
      if (sync) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = new URLSearchParams({
        limit: '25',
        page: '1',
      });

      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }

      if (filter === 'unread') {
        params.set('unreadOnly', 'true');
      }

      if (sync) {
        params.set('sync', 'true');
      }

      const response = await fetch(`/api/integrations/facebook/messages?${params}`, {
        credentials: 'include',
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch conversations');
      }

      setConversations(data.conversations);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to load conversations'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch, filter]);

  // Initial load
  useEffect(() => {
    fetchConversations(false);
  }, [fetchConversations]);

  // Handle refresh
  const handleRefresh = () => {
    fetchConversations(true);
  };

  // Format timestamp
  const formatTimestamp = (date: Date | null) => {
    if (!date) return '';

    const now = new Date();
    const messageDate = new Date(date);
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return messageDate.toLocaleDateString();
  };

  // Get initials for avatar
  const getInitials = (name: string | null) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Conversations</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Filter */}
        <Select value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All conversations</SelectItem>
            <SelectItem value="unread">Unread only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No conversations</h3>
            <p className="text-sm text-muted-foreground">
              {filter === 'unread'
                ? 'No unread conversations'
                : 'Your Messenger conversations will appear here'}
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => onSelectConversation(conversation)}
                className={cn(
                  'w-full p-4 text-left transition-colors hover:bg-muted/50',
                  selectedConversationId === conversation.id && 'bg-muted'
                )}
              >
                <div className="flex gap-3">
                  {/* Avatar */}
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src="" alt={conversation.customerName || 'Customer'} />
                    <AvatarFallback>
                      {getInitials(conversation.customerName)}
                    </AvatarFallback>
                  </Avatar>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold truncate">
                        {conversation.customerName || 'Unknown Customer'}
                      </h3>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(conversation.lastMessageAt)}
                      </span>
                    </div>

                    {conversation.customerEmail && (
                      <p className="text-xs text-muted-foreground truncate mb-1">
                        {conversation.customerEmail}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground truncate flex-1">
                        {conversation.snippet || 'No messages yet'}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <Badge variant="default" className="h-5 min-w-5 px-1.5 text-xs">
                          {conversation.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
