import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  addDoc,
  query,
  orderBy,
  getDocs,
  updateDoc,
  doc,
  Timestamp,
  deleteDoc,
  where
} from '@angular/fire/firestore';
import { TenantService } from './tenant.service';

export type InquirySource = 'contact_page' | 'gallery_cta' | 'package_page' | 'promo_banner';

export interface ContactMessage {
  id?: string;
  tenantId: string; // Tenant/photographer ID (for multi-tenant isolation)
  name: string;
  email: string;
  phone?: string;
  inquiryType: string;
  packageInterest?: string;
  message: string;
  preferredContact: string;
  sessionDate?: string;
  status: 'new' | 'read' | 'archived';
  createdAt: Timestamp;
  readAt?: Timestamp;
  // Response time tracking (Analytics Pro)
  respondedAt?: Timestamp;
  responseTimeMinutes?: number;
  // Inquiry source tracking (Analytics Pro)
  source?: InquirySource;
}

@Injectable({
  providedIn: 'root'
})
export class ContactMessageService {
  private firestore: Firestore = inject(Firestore);
  private tenantService = inject(TenantService);
  private messagesCollection = collection(this.firestore, 'contact-messages');

  /**
   * Save a new contact message to Firestore
   */
  async createMessage(messageData: Omit<ContactMessage, 'id' | 'status' | 'createdAt' | 'tenantId'>): Promise<string> {
    try {
      // Get current tenant ID
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      const newMessage = {
        ...messageData,
        tenantId: currentTenant.id,
        status: 'new' as const,
        createdAt: Timestamp.now()
      };

      const docRef = await addDoc(this.messagesCollection, newMessage);
      return docRef.id;
    } catch (error) {
      console.error('Error creating contact message:', error);
      throw error;
    }
  }

  /**
   * Get all contact messages ordered by creation date (newest first) - tenant-scoped
   */
  async getAllMessages(): Promise<ContactMessage[]> {
    try {
      // Get current tenant ID
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      // TENANT ISOLATION: Filter by tenant ID
      const q = query(
        this.messagesCollection,
        where('tenantId', '==', currentTenant.id),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as ContactMessage));
    } catch (error) {
      console.error('Error fetching contact messages:', error);
      throw error;
    }
  }

  /**
   * Mark a message as read
   */
  async markAsRead(messageId: string): Promise<void> {
    try {
      const messageRef = doc(this.firestore, 'contact-messages', messageId);
      await updateDoc(messageRef, {
        status: 'read',
        readAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }

  /**
   * Archive a message
   */
  async archiveMessage(messageId: string): Promise<void> {
    try {
      const messageRef = doc(this.firestore, 'contact-messages', messageId);
      await updateDoc(messageRef, {
        status: 'archived'
      });
    } catch (error) {
      console.error('Error archiving message:', error);
      throw error;
    }
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId: string): Promise<void> {
    try {
      const messageRef = doc(this.firestore, 'contact-messages', messageId);
      await deleteDoc(messageRef);
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }

  /**
   * Get count of unread messages
   */
  async getUnreadCount(): Promise<number> {
    try {
      const messages = await this.getAllMessages();
      return messages.filter(msg => msg.status === 'new').length;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Mark a message as responded and calculate response time
   * This is called when the photographer sends a reply
   */
  async markAsResponded(messageId: string): Promise<void> {
    try {
      const messageRef = doc(this.firestore, 'contact-messages', messageId);

      // First get the message to calculate response time
      const messagesRef = collection(this.firestore, 'contact-messages');
      const q = query(messagesRef, where('id', '==', messageId));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        throw new Error('Message not found');
      }

      const messageData = snapshot.docs[0].data() as ContactMessage;
      const createdAt = messageData.createdAt.toDate();
      const respondedAt = new Date();
      const responseTimeMinutes = Math.round((respondedAt.getTime() - createdAt.getTime()) / (1000 * 60));

      await updateDoc(messageRef, {
        respondedAt: Timestamp.now(),
        responseTimeMinutes,
      });
    } catch (error) {
      console.error('Error marking message as responded:', error);
      throw error;
    }
  }

  /**
   * Create a message with source tracking
   */
  async createMessageWithSource(
    messageData: Omit<ContactMessage, 'id' | 'status' | 'createdAt' | 'tenantId'>,
    source: InquirySource
  ): Promise<string> {
    try {
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      const newMessage = {
        ...messageData,
        tenantId: currentTenant.id,
        status: 'new' as const,
        createdAt: Timestamp.now(),
        source,
      };

      const docRef = await addDoc(this.messagesCollection, newMessage);
      return docRef.id;
    } catch (error) {
      console.error('Error creating contact message:', error);
      throw error;
    }
  }

  /**
   * Get messages with response time data (for analytics)
   */
  async getMessagesWithResponseMetrics(): Promise<ContactMessage[]> {
    try {
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      const q = query(
        this.messagesCollection,
        where('tenantId', '==', currentTenant.id),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as ContactMessage));
    } catch (error) {
      console.error('Error fetching messages with metrics:', error);
      throw error;
    }
  }
}
