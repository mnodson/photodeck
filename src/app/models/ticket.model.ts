import { Timestamp } from '@angular/fire/firestore';

export type TicketStatus = 'open' | 'in_progress' | 'awaiting_response' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketCategory = 'technical' | 'billing' | 'feature_request' | 'general' | 'account';

export interface TicketResponse {
  id: string;
  ticketId: string;
  authorId: string;
  authorEmail: string;
  authorName: string;
  isAdminResponse: boolean;
  message: string;
  createdAt: Timestamp;
}

export type AuditActionType = 'status_change' | 'priority_change' | 'created';

export interface TicketAuditEntry {
  id: string;
  action: AuditActionType;
  performedBy: string;
  performedByEmail: string;
  previousValue?: string;
  newValue: string;
  createdAt: Timestamp;
}

export interface Ticket {
  id: string;
  tenantId: string;
  userId: string;
  userEmail: string;
  userName: string;
  tenantName: string;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  responses: TicketResponse[];
  auditLog: TicketAuditEntry[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  closedAt?: Timestamp;
  lastResponseAt?: Timestamp;
  lastResponseBy?: 'user' | 'admin';
}

export interface CreateTicketRequest {
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export interface AddResponseRequest {
  message: string;
}

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  awaiting_response: 'Awaiting Response',
  resolved: 'Resolved',
  closed: 'Closed'
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent'
};

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  technical: 'Technical Issue',
  billing: 'Billing',
  feature_request: 'Feature Request',
  general: 'General Inquiry',
  account: 'Account'
};
