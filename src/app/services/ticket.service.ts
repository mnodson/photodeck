import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp
} from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import {
  Ticket,
  TicketResponse,
  TicketAuditEntry,
  TicketStatus,
  TicketPriority,
  CreateTicketRequest,
  AddResponseRequest,
  TICKET_STATUS_LABELS,
  TICKET_PRIORITY_LABELS
} from '../models/ticket.model';
import { AuthService } from './auth.service';
import { TenantService } from './tenant.service';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);

  private readonly COLLECTION = 'support-tickets';

  /**
   * Get all tickets for the current tenant (user view)
   */
  getUserTickets(): Observable<Ticket[]> {
    return from(this.getUserTicketsAsync());
  }

  private async getUserTicketsAsync(): Promise<Ticket[]> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      return [];
    }

    const ticketsRef = collection(this.firestore, this.COLLECTION);
    const q = query(
      ticketsRef,
      where('tenantId', '==', tenantId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Ticket));
  }

  /**
   * Get all tickets across all tenants (super admin view)
   */
  getAllTickets(): Observable<Ticket[]> {
    return from(this.getAllTicketsAsync());
  }

  private async getAllTicketsAsync(): Promise<Ticket[]> {
    const ticketsRef = collection(this.firestore, this.COLLECTION);
    const q = query(ticketsRef, orderBy('createdAt', 'desc'));

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Ticket));
  }

  /**
   * Get a single ticket by ID
   */
  getTicketById(ticketId: string): Observable<Ticket | null> {
    return from(this.getTicketByIdAsync(ticketId));
  }

  private async getTicketByIdAsync(ticketId: string): Promise<Ticket | null> {
    const docRef = doc(this.firestore, this.COLLECTION, ticketId);
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) {
      return null;
    }

    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Ticket;
  }

  /**
   * Create a new ticket
   */
  async createTicket(request: CreateTicketRequest): Promise<string> {
    const user = this.authService.currentUser();
    const userProfile = this.authService.userProfile();
    const tenant = this.tenantService.currentTenant();

    if (!user || !tenant) {
      throw new Error('User or tenant not found');
    }

    const now = Timestamp.now();
    const userName = user.displayName || userProfile?.email || 'Unknown';

    // Initial audit entry for ticket creation
    const createdAudit: TicketAuditEntry = {
      id: this.generateId(),
      action: 'created',
      performedBy: userName,
      performedByEmail: user.email || '',
      newValue: 'open',
      createdAt: now
    };

    const ticket: Omit<Ticket, 'id'> = {
      tenantId: tenant.id,
      userId: user.uid,
      userEmail: user.email || '',
      userName: userName,
      tenantName: tenant.businessName,
      subject: request.subject,
      description: request.description,
      category: request.category,
      priority: request.priority,
      status: 'open',
      responses: [],
      auditLog: [createdAudit],
      createdAt: now,
      updatedAt: now
    };

    const ticketsRef = collection(this.firestore, this.COLLECTION);
    const docRef = await addDoc(ticketsRef, ticket);

    return docRef.id;
  }

  /**
   * Add a response to a ticket
   */
  async addResponse(ticketId: string, request: AddResponseRequest): Promise<void> {
    const user = this.authService.currentUser();
    const userProfile = this.authService.userProfile();
    const isAdmin = this.authService.isSuperAdmin();

    if (!user) {
      throw new Error('User not found');
    }

    const ticket = await this.getTicketByIdAsync(ticketId);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const now = Timestamp.now();

    const response: TicketResponse = {
      id: this.generateId(),
      ticketId: ticketId,
      authorId: user.uid,
      authorEmail: user.email || '',
      authorName: user.displayName || userProfile?.email || 'Unknown',
      isAdminResponse: isAdmin,
      message: request.message,
      createdAt: now
    };

    const updatedResponses = [...ticket.responses, response];

    const docRef = doc(this.firestore, this.COLLECTION, ticketId);
    await updateDoc(docRef, {
      responses: updatedResponses,
      updatedAt: now,
      lastResponseAt: now,
      lastResponseBy: isAdmin ? 'admin' : 'user',
      // Update status based on who responded
      status: isAdmin ? 'awaiting_response' : (ticket.status === 'awaiting_response' ? 'in_progress' : ticket.status)
    });
  }

  /**
   * Update ticket status
   */
  async updateStatus(ticketId: string, status: TicketStatus): Promise<void> {
    const user = this.authService.currentUser();
    const userProfile = this.authService.userProfile();
    const ticket = await this.getTicketByIdAsync(ticketId);

    if (!user || !ticket) {
      throw new Error('User or ticket not found');
    }

    // Skip if status hasn't changed
    if (ticket.status === status) {
      return;
    }

    const docRef = doc(this.firestore, this.COLLECTION, ticketId);
    const now = Timestamp.now();
    const userName = user.displayName || userProfile?.email || 'Unknown';

    // Create audit entry for status change
    const auditEntry: TicketAuditEntry = {
      id: this.generateId(),
      action: 'status_change',
      performedBy: userName,
      performedByEmail: user.email || '',
      previousValue: TICKET_STATUS_LABELS[ticket.status],
      newValue: TICKET_STATUS_LABELS[status],
      createdAt: now
    };

    const updatedAuditLog = [...(ticket.auditLog || []), auditEntry];

    const updates: Record<string, any> = {
      status,
      auditLog: updatedAuditLog,
      updatedAt: now
    };

    if (status === 'closed' || status === 'resolved') {
      updates['closedAt'] = now;
    }

    await updateDoc(docRef, updates);
  }

  /**
   * Update ticket priority
   */
  async updatePriority(ticketId: string, priority: TicketPriority): Promise<void> {
    const user = this.authService.currentUser();
    const userProfile = this.authService.userProfile();
    const ticket = await this.getTicketByIdAsync(ticketId);

    if (!user || !ticket) {
      throw new Error('User or ticket not found');
    }

    // Skip if priority hasn't changed
    if (ticket.priority === priority) {
      return;
    }

    const docRef = doc(this.firestore, this.COLLECTION, ticketId);
    const now = Timestamp.now();
    const userName = user.displayName || userProfile?.email || 'Unknown';

    // Create audit entry for priority change
    const auditEntry: TicketAuditEntry = {
      id: this.generateId(),
      action: 'priority_change',
      performedBy: userName,
      performedByEmail: user.email || '',
      previousValue: TICKET_PRIORITY_LABELS[ticket.priority],
      newValue: TICKET_PRIORITY_LABELS[priority],
      createdAt: now
    };

    const updatedAuditLog = [...(ticket.auditLog || []), auditEntry];

    await updateDoc(docRef, {
      priority,
      auditLog: updatedAuditLog,
      updatedAt: now
    });
  }

  /**
   * Update ticket (general update for admin)
   */
  async updateTicket(ticketId: string, updates: Partial<Ticket>): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION, ticketId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Generate a unique ID for responses
   */
  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}
