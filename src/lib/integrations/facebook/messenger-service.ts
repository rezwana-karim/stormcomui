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
   * Check if messaging is within 24-hour window
   * 
   * Facebook Messenger policy requires messaging to be within 24 hours
   * of last customer message, unless using message tags.
   * 
   * @param conversationId - Database conversation ID
   * @returns True if within 24-hour window, false otherwise
   */
  async checkMessagingWindow(conversationId: string): Promise<{
    withinWindow: boolean;
    lastCustomerMessageAt?: Date;
    hoursRemaining?: number;
  }> {
    try {
      // Get last customer message from database
      const lastCustomerMessage = await prisma.facebookMessage.findFirst({
        where: {
          conversationId,
          isFromCustomer: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          createdAt: true,
        },
      });

      if (!lastCustomerMessage) {
        // No customer messages yet - not within window
        return {
          withinWindow: false,
        };
      }

      const now = new Date();
      const hoursSinceLastMessage =
        (now.getTime() - lastCustomerMessage.createdAt.getTime()) / (1000 * 60 * 60);

      const withinWindow = hoursSinceLastMessage < 24;
      const hoursRemaining = withinWindow
        ? Math.max(0, 24 - hoursSinceLastMessage)
        : 0;

      return {
        withinWindow,
        lastCustomerMessageAt: lastCustomerMessage.createdAt,
        hoursRemaining,
      };
    } catch (error) {
      console.error('Failed to check messaging window:', error);
      throw error;
    }
  }

  /**
   * Get available message tags for messaging outside 24-hour window
   * 
   * Message tags allow sending messages outside the 24-hour window
   * for specific use cases approved by Facebook.
   * 
   * @see https://developers.facebook.com/docs/messenger-platform/send-messages/message-tags
   */
  getAvailableMessageTags(): Array<{
    tag: string;
    name: string;
    description: string;
  }> {
    return [
      {
        tag: 'CONFIRMED_EVENT_UPDATE',
        name: 'Event Update',
        description: 'Send reminders or updates for an event a person has registered for',
      },
      {
        tag: 'POST_PURCHASE_UPDATE',
        name: 'Post-Purchase Update',
        description: 'Send order confirmation, shipping notifications, or receipt',
      },
      {
        tag: 'ACCOUNT_UPDATE',
        name: 'Account Update',
        description: 'Send account changes or activity notifications',
      },
      {
        tag: 'HUMAN_AGENT',
        name: 'Human Agent',
        description: 'Response from human agent to customer inquiry',
      },
    ];
  }

  /**
   * Send a message with a message tag (for messaging outside 24-hour window)
   * 
   * @param recipientId - Facebook user ID
   * @param message - Message text
   * @param tag - Message tag (e.g., POST_PURCHASE_UPDATE, HUMAN_AGENT)
   */
  async sendMessageWithTag(
    recipientId: string,
    message: string,
    tag: string
  ): Promise<SendMessageResponse> {
    try {
      // Validate tag
      const validTags = this.getAvailableMessageTags().map((t) => t.tag);
      if (!validTags.includes(tag)) {
        throw new Error(
          `Invalid message tag: ${tag}. Valid tags: ${validTags.join(', ')}`
        );
      }

      const response = await this.client.post<SendMessageResponse>(
        `/${this.pageId}/messages`,
        {
          recipient: {
            id: recipientId,
          },
          message: {
            text: message,
          },
          messaging_type: 'MESSAGE_TAG',
          tag: tag,
        }
      );

      return response;
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        if (error.isPermissionError()) {
          throw new Error(
            'Missing permissions to send messages. Please reconnect your Facebook page.'
          );
        }
        throw new Error(`Failed to send message with tag: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Send message only if within 24-hour messaging window
   * 
   * This enforces Facebook's messaging policy and prevents policy violations.
   * Returns null if outside window without appropriate tag.
   * 
   * @param conversationId - Database conversation ID
   * @param recipientId - Facebook user ID
   * @param message - Message text
   * @param tag - Optional message tag for messaging outside window
   */
  async sendWithinWindow(
    conversationId: string,
    recipientId: string,
    message: string,
    tag?: string
  ): Promise<SendMessageResponse | null> {
    try {
      // Check messaging window
      const windowCheck = await this.checkMessagingWindow(conversationId);

      // If within window, send normally
      if (windowCheck.withinWindow) {
        return await this.sendMessage(recipientId, message);
      }

      // Outside window - require tag
      if (!tag) {
        throw new Error(
          'Cannot send message outside 24-hour window without a message tag. ' +
            `Last customer message was ${windowCheck.hoursRemaining?.toFixed(1)} hours ago.`
        );
      }

      // Send with tag
      return await this.sendMessageWithTag(recipientId, message, tag);
    } catch (error) {
      console.error('Failed to send message with window check:', error);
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

