/**
 * Facebook Messenger Service
 * 
 * Handles Facebook Messenger integration including:
 * - Fetching conversations from Graph API
 * - Retrieving messages for conversations
 * - Sending messages to customers
 * - Marking conversations as read
 * - Syncing conversations to database
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient, FacebookAPIError } from './graph-api-client';
import { decrypt } from './encryption';

/**
 * Facebook conversation from Graph API
 */
export interface FacebookConversationData {
  id: string;
  participants: {
    data: Array<{
      id: string;
      name: string;
      email?: string;
    }>;
  };
  messages?: {
    data: Array<{
      id: string;
      from: {
        id: string;
        name: string;
      };
      to?: {
        data: Array<{
          id: string;
          name?: string;
        }>;
      };
      message: string;
      created_time: string;
    }>;
    paging?: {
      cursors?: {
        before?: string;
        after?: string;
      };
      next?: string;
    };
  };
  updated_time: string;
  unread_count?: number;
  message_count?: number;
}

/**
 * Facebook message from Graph API
 */
export interface FacebookMessageData {
  id: string;
  from: {
    id: string;
    name: string;
    email?: string;
  };
  to?: {
    data: Array<{
      id: string;
      name?: string;
    }>;
  };
  message: string;
  attachments?: {
    data: Array<{
      id: string;
      mime_type: string;
      name: string;
      image_data?: {
        url: string;
        preview_url?: string;
      };
      video_data?: {
        url: string;
      };
    }>;
  };
  created_time: string;
  tags?: {
    data: Array<{
      name: string;
    }>;
  };
}

/**
 * Paginated messages response
 */
export interface PaginatedMessages {
  messages: FacebookMessageData[];
  paging?: {
    cursors?: {
      before?: string;
      after?: string;
    };
    next?: string;
    previous?: string;
  };
}

/**
 * Send message response
 */
export interface SendMessageResponse {
  message_id: string;
  recipient_id: string;
}

/**
 * Messenger Service
 */
export class MessengerService {
  private client: FacebookGraphAPIClient;
  private pageId: string;

  constructor(client: FacebookGraphAPIClient, pageId: string) {
    this.client = client;
    this.pageId = pageId;
  }

  /**
   * Fetch conversations from Graph API
   */
  async fetchConversations(options?: {
    limit?: number;
    after?: string;
  }): Promise<{
    conversations: FacebookConversationData[];
    paging?: {
      cursors?: {
        before?: string;
        after?: string;
      };
      next?: string;
    };
  }> {
    try {
      const params: Record<string, string | number> = {
        fields: 'id,participants,updated_time,unread_count,message_count,messages.limit(1){from,message,created_time}',
        limit: options?.limit || 25,
      };

      if (options?.after) {
        params.after = options.after;
      }

      const response = await this.client.get<{
        data: FacebookConversationData[];
        paging?: {
          cursors?: {
            before?: string;
            after?: string;
          };
          next?: string;
        };
      }>(`/${this.pageId}/conversations`, params);

      return {
        conversations: response.data || [],
        paging: response.paging,
      };
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        throw new Error(`Facebook API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get messages for a specific conversation
   */
  async getConversationMessages(
    conversationId: string,
    options?: {
      limit?: number;
      after?: string;
      before?: string;
    }
  ): Promise<PaginatedMessages> {
    try {
      const params: Record<string, string | number> = {
        fields: 'id,from,to,message,attachments,created_time,tags',
        limit: options?.limit || 25,
      };

      if (options?.after) {
        params.after = options.after;
      }

      if (options?.before) {
        params.before = options.before;
      }

      const response = await this.client.get<{
        data: FacebookMessageData[];
        paging?: {
          cursors?: {
            before?: string;
            after?: string;
          };
          next?: string;
          previous?: string;
        };
      }>(`/${conversationId}/messages`, params);

      return {
        messages: response.data || [],
        paging: response.paging,
      };
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        throw new Error(`Facebook API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Send a message to a conversation
   */
  async sendMessage(
    recipientId: string,
    message: string
  ): Promise<SendMessageResponse> {
    try {
      const response = await this.client.post<SendMessageResponse>(
        `/${this.pageId}/messages`,
        {
          recipient: {
            id: recipientId,
          },
          message: {
            text: message,
          },
        }
      );

      return response;
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        if (error.isPermissionError()) {
          throw new Error('Missing permissions to send messages. Please reconnect your Facebook page.');
        }
        throw new Error(`Failed to send message: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Mark a conversation as read
   */
  async markAsRead(conversationId: string): Promise<boolean> {
    try {
      // Facebook marks messages as read via separate endpoint
      await this.client.post(`/${conversationId}/messages`, {
        recipient: { id: conversationId },
        sender_action: 'mark_seen',
      });

      return true;
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        console.error('Failed to mark conversation as read:', error.message);
        return false;
      }
      throw error;
    }
  }

  /**
   * Sync conversations to database
   * 
   * Fetches conversations from Facebook and syncs them to the database.
   * Updates existing conversations and creates new ones.
   */
  async syncConversations(integrationId: string): Promise<{
    synced: number;
    created: number;
    updated: number;
    errors: number;
  }> {
    let synced = 0;
    let created = 0;
    let updated = 0;
    let errors = 0;
    let hasMore = true;
    let after: string | undefined;

    try {
      while (hasMore) {
        const { conversations, paging } = await this.fetchConversations({
          limit: 25,
          after,
        });

        for (const conv of conversations) {
          try {
            // Get customer info (first non-page participant)
            const customer = conv.participants.data.find(
              (p) => p.id !== this.pageId
            );

            // Get last message snippet
            const lastMessage = conv.messages?.data?.[0];
            const snippet = lastMessage?.message || null;
            const lastMessageAt = conv.updated_time
              ? new Date(conv.updated_time)
              : null;

            // Upsert conversation
            const existing = await prisma.facebookConversation.findUnique({
              where: {
                integrationId_conversationId: {
                  integrationId,
                  conversationId: conv.id,
                },
              },
            });

            if (existing) {
              await prisma.facebookConversation.update({
                where: { id: existing.id },
                data: {
                  customerName: customer?.name || null,
                  customerEmail: customer?.email || null,
                  unreadCount: conv.unread_count || 0,
                  messageCount: conv.message_count || 0,
                  snippet,
                  lastMessageAt,
                  updatedAt: new Date(),
                },
              });
              updated++;
            } else {
              await prisma.facebookConversation.create({
                data: {
                  integrationId,
                  conversationId: conv.id,
                  customerId: customer?.id || null,
                  customerName: customer?.name || null,
                  customerEmail: customer?.email || null,
                  unreadCount: conv.unread_count || 0,
                  messageCount: conv.message_count || 0,
                  snippet,
                  lastMessageAt,
                },
              });
              created++;
            }

            synced++;
          } catch (error) {
            console.error(`Failed to sync conversation ${conv.id}:`, error);
            errors++;
          }
        }

        // Check if there are more pages
        hasMore = !!paging?.next;
        after = paging?.cursors?.after;
      }

      return { synced, created, updated, errors };
    } catch (error) {
      console.error('Failed to sync conversations:', error);
      throw error;
    }
  }

  /**
   * Sync messages for a specific conversation
   */
  async syncConversationMessages(
    conversationDbId: string,
    conversationId: string
  ): Promise<{
    synced: number;
    created: number;
    errors: number;
  }> {
    let synced = 0;
    let created = 0;
    let errors = 0;
    let hasMore = true;
    let after: string | undefined;

    try {
      while (hasMore) {
        const { messages, paging } = await this.getConversationMessages(
          conversationId,
          {
            limit: 50,
            after,
          }
        );

        for (const msg of messages) {
          try {
            // Check if message already exists
            const existing = await prisma.facebookMessage.findUnique({
              where: { facebookMessageId: msg.id },
            });

            if (!existing) {
              // Determine if message is from customer
              const isFromCustomer = msg.from.id !== this.pageId;

              // Prepare attachments JSON
              const attachments = msg.attachments?.data
                ? JSON.stringify(msg.attachments.data)
                : null;

              await prisma.facebookMessage.create({
                data: {
                  conversationId: conversationDbId,
                  facebookMessageId: msg.id,
                  text: msg.message || null,
                  attachments,
                  fromUserId: msg.from.id,
                  fromUserName: msg.from.name,
                  toUserId: msg.to?.data?.[0]?.id || null,
                  isFromCustomer,
                  isRead: true, // Messages synced from API are considered read
                  createdAt: new Date(msg.created_time),
                },
              });

              created++;
            }

            synced++;
          } catch (error) {
            console.error(`Failed to sync message ${msg.id}:`, error);
            errors++;
          }
        }

        // Check if there are more pages
        hasMore = !!paging?.next;
        after = paging?.cursors?.after;

        // Limit to prevent excessive API calls
        if (synced >= 100) {
          break;
        }
      }

      return { synced, created, errors };
    } catch (error) {
      console.error('Failed to sync messages:', error);
      throw error;
    }
  }
}

/**
 * Create a MessengerService instance for a store
 */
export async function createMessengerService(
  storeId: string
): Promise<MessengerService | null> {
  // Get integration with decrypted access token
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
    select: {
      id: true,
      pageId: true,
      accessToken: true,
      isActive: true,
      messengerEnabled: true,
    },
  });

  if (!integration || !integration.isActive || !integration.messengerEnabled) {
    return null;
  }

  // Decrypt access token
  const accessToken = decrypt(integration.accessToken);

  // Create Graph API client
  const client = new FacebookGraphAPIClient({
    accessToken,
    appSecret: process.env.FACEBOOK_APP_SECRET,
  });

  return new MessengerService(client, integration.pageId);
}
