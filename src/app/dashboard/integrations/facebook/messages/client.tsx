/**
 * Facebook Messenger Page Client Component
 * 
 * Handles client-side state and layout for messenger conversations
 */

'use client';

import { useState } from 'react';
import { MessengerInbox } from '@/components/integrations/facebook/messenger-inbox';
import { MessageThread } from '@/components/integrations/facebook/message-thread';
import { Card } from '@/components/ui/card';
import { MessageCircle } from 'lucide-react';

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

export function MessengerPageClient() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);

  const handleConversationSelect = (conversation: Conversation) => {
    setSelectedConversation(conversation);
  };

  const handleMessageSent = () => {
    // Could trigger inbox refresh here if needed
  };

  return (
    <div className="h-[calc(100vh-4rem)]">
      <div className="container mx-auto h-full p-4">
        <div className="flex h-full gap-4">
          {/* Inbox - Left Column */}
          <Card className="w-full md:w-96 lg:w-[400px] shrink-0">
            <MessengerInbox
              selectedConversationId={selectedConversation?.id}
              onSelectConversation={handleConversationSelect}
            />
          </Card>

          {/* Thread - Right Column */}
          <Card className="flex-1 hidden md:flex flex-col overflow-hidden">
            {selectedConversation ? (
              <MessageThread
                conversationId={selectedConversation.id}
                conversation={selectedConversation}
                onMessageSent={handleMessageSent}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center p-8">
                <MessageCircle className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Select a conversation
                </h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Choose a conversation from the inbox to view messages and reply to customers
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Mobile: Show thread in full screen when selected */}
      {selectedConversation && (
        <div className="fixed inset-0 z-50 bg-background md:hidden">
          <div className="h-full">
            <Card className="h-full rounded-none border-0">
              <MessageThread
                conversationId={selectedConversation.id}
                conversation={selectedConversation}
                onMessageSent={handleMessageSent}
              />
            </Card>
          </div>
          <button
            onClick={() => setSelectedConversation(null)}
            className="absolute top-4 left-4 p-2 rounded-lg bg-background/80 backdrop-blur-sm hover:bg-background"
            title="Back to inbox"
            aria-label="Back to inbox"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
