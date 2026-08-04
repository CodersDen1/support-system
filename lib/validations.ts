import { z } from 'zod';

// ─── Ticket Categories & Statuses ──────────────────────────

export const CATEGORIES = [
  { value: 'billing', label: 'Billing & Payments' },
  { value: 'technical', label: 'Technical Issue' },
  { value: 'account', label: 'Account & Login' },
  { value: 'feature_request', label: 'Feature Request' },
  { value: 'general_inquiry', label: 'General Inquiry' },
  { value: 'integration', label: 'Integration & API' },
  { value: 'security', label: 'Security & Privacy' },
] as const;

export const STATUSES = [
  { value: 'open', label: 'Open', color: '#3b82f6' },
  { value: 'in_progress', label: 'In Progress', color: '#f59e0b' },
  { value: 'awaiting_customer', label: 'Awaiting Customer', color: '#8b5cf6' },
  { value: 'escalated', label: 'Escalated', color: '#ef4444' },
  { value: 'resolved', label: 'Resolved', color: '#10b981' },
  { value: 'closed', label: 'Closed', color: '#6b7280' },
] as const;

export const PRIORITIES = [
  { value: 'low', label: 'Low', color: '#6b7280' },
  { value: 'medium', label: 'Medium', color: '#3b82f6' },
  { value: 'high', label: 'High', color: '#f59e0b' },
  { value: 'urgent', label: 'Urgent', color: '#ef4444' },
] as const;

// ─── App Origin (?a= param) ────────────────────────────────

/**
 * Canonical form of an app identifier. "Bayyn.ai", "bayyn-ai" and "BAYYN_AI"
 * all collapse to "bayynai" so links are forgiving about spelling — and,
 * critically, so both sides of the HMAC sign the exact same bytes.
 */
export const normalizeApp = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// ─── Zod Schemas ───────────────────────────────────────────

export const createTicketSchema = z.object({
  website_id: z.string().uuid('Invalid website'),
  user_name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  user_email: z.string().email('Invalid email address'),
  user_phone: z.string().max(50).optional().or(z.literal('')),
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(500),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.enum(['billing', 'technical', 'account', 'feature_request', 'general_inquiry', 'integration', 'security']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
});

export const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'awaiting_customer', 'escalated', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assigned_agent_id: z.string().uuid().nullable().optional(),
  category: z.enum(['billing', 'technical', 'account', 'feature_request', 'general_inquiry', 'integration', 'security']).optional(),
});

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty'),
  author_name: z.string().min(1),
  author_email: z.string().email().optional(),
  author_type: z.enum(['customer', 'agent']).default('customer'),
  is_internal: z.boolean().default(false),
});

export const lookupTicketSchema = z.object({
  ticket_number: z.string().min(1, 'Ticket number is required'),
  email: z.string().email('Invalid email'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const createAgentSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['agent', 'senior_agent', 'admin']).default('agent'),
});

export const createWebsiteSchema = z.object({
  name: z.string().min(2).max(255),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens only'),
  url: z.string().url().optional().or(z.literal('')),
});

// ─── Types ─────────────────────────────────────────────────

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type LookupTicketInput = z.infer<typeof lookupTicketSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export interface Ticket {
  id: string;
  ticket_number: string;
  website_id: string;
  website_name?: string;
  website_slug?: string;
  user_id: string | null;
  user_name: string;
  user_email: string;
  user_phone: string | null;
  subject: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  assigned_agent_id: string | null;
  assigned_agent_name?: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_type: string;
  author_name: string;
  author_email: string | null;
  content: string;
  is_internal: boolean;
  created_at: string;
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface Website {
  id: string;
  name: string;
  slug: string;
  url: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  escalated_tickets: number;
  resolved_today: number;
  avg_resolution_hours: number;
}
