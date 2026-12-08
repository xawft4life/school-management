import type { ApiEnvelope } from './client';

export interface AuthUser {
  id: string;
  email: string | null;
  regNo: string | null;
  phone?: string | null;
  status: string;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface RoleInfo {
  id: string;
  code: string;
  name: string;
  rank: number;
  isDefault?: boolean;
}

export interface MeResponse {
  user: AuthUser;
  roles: RoleInfo[];
  permissions: string[];
  highestRank: number;
}

export interface LoginResponse {
  accessToken: string;
  accessTokenExpiresIn: number;
  user: {
    id: string;
    email: string | null;
    regNo: string | null;
    mustChangePassword: boolean;
    roles: RoleInfo[];
    permissions: string[];
    activeRole: RoleInfo | null;
  };
}

export type StudentStatus = 'ACTIVE' | 'WITHDRAWN' | 'TRANSFERRED' | 'GRADUATED';
export type EnrollmentStatus = 'PENDING_PLACEMENT' | 'ACTIVE' | 'ENDED';

export interface StudentRow {
  id: string;
  regNo: string;
  firstName: string;
  lastName: string;
  otherNames?: string | null;
  gender?: 'MALE' | 'FEMALE' | null;
  status: StudentStatus;
  photoKey?: string | null;
  admittedAt?: string | null;
  enrollmentId?: string | null;
  enrollmentStatus?: EnrollmentStatus | null;
  classLevelName?: string | null;
  classArm?: string | null;
  sessionId?: string | null;
  sessionName?: string | null;
}

export interface StudentRecord extends StudentRow {
  userId: string;
  dateOfBirth?: string | null;
  previousSchool?: string | null;
  medicalNotes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnrollmentRow {
  id: string;
  sessionId: string;
  sessionName: string;
  classLevelId: string;
  classLevelName: string;
  classId?: string | null;
  classArm?: string | null;
  status: EnrollmentStatus;
  startedAt?: string | null;
  endedAt?: string | null;
  endReason?: string | null;
  isCurrentSession?: boolean;
}

export interface GuardianRow {
  parentId: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  relationship?: string | null;
  isPrimary: boolean;
  canReceiveResults: boolean;
}

export interface DocumentRow {
  id: string;
  documentType: string;
  title: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface StudentProfileResponse {
  student: StudentRecord;
  enrollments: EnrollmentRow[];
  guardians: GuardianRow[];
  documents: DocumentRow[];
}

export interface ClassMoveRow {
  id: string;
  enrollmentId: string;
  fromClassId: string | null;
  toClassId: string | null;
  changedAt: string;
  reason?: string | null;
}

export interface AttendanceSummary {
  total: number;
  PRESENT: number;
  ABSENT: number;
  LATE: number;
  EXCUSED: number;
  [key: string]: number;
}

export interface AttendanceEntryRow {
  id: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  reason?: string | null;
  classLevelName?: string | null;
  arm?: string | null;
}

export interface ResultRow {
  sheetId: string;
  subjectName: string;
  termName: string;
  sessionName: string;
  total?: number | null;
  grade?: string | null;
  remark?: string | null;
  subjectPosition?: number | null;
}

export interface InvoiceRow {
  id: string;
  invoiceNo: string;
  termId?: string;
  status: 'UNPAID' | 'PART_PAID' | 'PAID';
  dueDate?: string | null;
  generatedAt?: string | null;
  studentName?: string | null;
  regNo?: string | null;
  className?: string | null;
  termName?: string | null;
  sessionName?: string | null;
  classLevelName?: string | null;
  chargedKobo: number;
  allocatedKobo: number;
  balanceKobo?: number;
}

export interface FinancialSummary {
  studentId: string;
  invoices: Array<
    InvoiceRow & {
      allocated: number;
      balance: number;
    }
  >;
  payments: Array<{
    id: string;
    reference: string;
    method: string;
    status: string;
    amountKobo: number;
    paidAt: string | null;
    invoiceId: string;
  }>;
  totals: {
    chargedKobo: number;
    paidKobo: number;
    outstandingKobo: number;
  };
}

export interface PaymentRow {
  id: string;
  reference: string;
  method: 'CASH' | 'BANK_TRANSFER' | 'PAYSTACK';
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'PARTIALLY_REVERSED' | 'REVERSED';
  amountKobo: number;
  currency?: string;
  receiptNo?: string | null;
  paidAt?: string | null;
  createdAt: string;
  payerName?: string | null;
  recordedByName?: string | null;
}

export interface AllocationRow {
  id: string;
  invoiceId: string;
  invoiceNo: string;
  amountKobo: number;
  allocatedBy?: string;
  createdAt: string;
}

export interface ReversalRow {
  id: string;
  amountKobo: number;
  reason: string;
  status: string;
  requestedBy?: string;
  processedBy?: string | null;
  requestedAt: string;
  processedAt?: string | null;
}

export interface SchoolSettings {
  name: string | null;
  motto: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  reportFooter: string | null;
  privacyNotice: string | null;
}

export interface PaymentDetails {
  bankName: string | null;
  accountName: string | null;
  accountNumber: string | null;
  instructions: string | null;
  whatsappNumber: string | null;
  allowOnlinePayments: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string | null;
  eventType:
    | 'PUBLIC_HOLIDAY'
    | 'MID_TERM_BREAK'
    | 'SCHOOL_EVENT'
    | 'EXAMINATION'
    | 'RESUMPTION'
    | 'SCHOOL_CLOSURE'
    | 'OTHER';
  startDate: string;
  endDate: string;
  isAllDay: boolean;
  createdAt?: string;
}

export interface NotificationRow {
  id: string;
  title?: string | null;
  body?: string | null;
  readAt?: string | null;
  createdAt: string;
  link?: string | null;
  [key: string]: unknown;
}

export interface EnvelopeWithMeta<T> extends ApiEnvelope<T> {}
