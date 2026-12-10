import { api, toPaged } from './client';
import type { InvoiceRow, ResultRow } from './types';

const unwrap = <T>(e: { data: T }) => e.data;

/* --------------------------------- Fees ---------------------------------- */

export interface FeeItem {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface FeeStructureRow {
  id: string;
  termId: string;
  levelId: string;
  revision: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  title?: string | null;
  notes?: string | null;
  publishedAt?: string | null;
  archivedAt?: string | null;
  createdAt?: string;
  termName?: string;
  sessionName?: string;
  levelName?: string;
  totalKobo?: number;
}

export interface FeeStructureItemRow {
  id: string;
  feeItemId: string;
  feeItemName?: string;
  description: string;
  amountKobo: number;
  isRequired: boolean;
  dueDate?: string | null;
  position: number;
}

export interface FeeOptionRow {
  feeStructureId: string;
  feeStructureItemId: string;
  feeItemName?: string;
  description: string;
  amountKobo: number;
  isRequired: boolean;
  dueDate?: string | null;
}

export interface FeeSelectionRow {
  id: string;
  enrollmentId: string;
  feeStructureItemId: string;
  description?: string;
  amountKobo?: number;
  isRequired?: boolean;
  status: 'SELECTED' | 'CHARGED' | 'CANCELLED';
  selectedAt?: string | null;
  chargedAt?: string | null;
  cancelledAt?: string | null;
  note?: string | null;
}

export const feesApi = {
  async listItems() {
    return unwrap<FeeItem[]>(await api.get('/fees/items'));
  },
  async createItem(name: string) {
    return unwrap<FeeItem>(await api.post('/fees/items', { name }));
  },
  async updateItem(id: string, input: { name?: string; isActive?: boolean }) {
    return unwrap<FeeItem>(await api.patch(`/fees/items/${id}`, input));
  },
  async deleteItem(id: string) {
    return unwrap<{ archived: boolean }>(await api.delete(`/fees/items/${id}`));
  },
  async listStructures(params: { termId?: string; levelId?: string; status?: string }) {
    return unwrap<FeeStructureRow[]>(await api.get('/fees/structures', { ...params }));
  },
  async getStructure(id: string) {
    return unwrap<FeeStructureRow & { items: FeeStructureItemRow[] }>(await api.get(`/fees/structures/${id}`));
  },
  async createStructure(input: { termId: string; levelId: string; title?: string; notes?: string }) {
    return unwrap<FeeStructureRow>(await api.post('/fees/structures', input));
  },
  async updateStructure(id: string, input: { title?: string; notes?: string }) {
    return unwrap<FeeStructureRow>(await api.patch(`/fees/structures/${id}`, input));
  },
  async addItem(id: string, input: { feeItemId: string; description: string; amountKobo: number; isRequired: boolean; dueDate?: string; position?: number }) {
    return unwrap<FeeStructureItemRow>(await api.post(`/fees/structures/${id}/items`, input));
  },
  async updateItemRow(structureId: string, itemId: string, input: Record<string, unknown>) {
    return unwrap<FeeStructureItemRow>(await api.patch(`/fees/structures/${structureId}/items/${itemId}`, input));
  },
  async deleteItemRow(structureId: string, itemId: string) {
    return unwrap<unknown>(await api.delete(`/fees/structures/${structureId}/items/${itemId}`));
  },
  async publish(id: string) {
    return unwrap<unknown>(await api.post(`/fees/structures/${id}/publish`));
  },
  async archive(id: string) {
    return unwrap<unknown>(await api.post(`/fees/structures/${id}/archive`));
  },
  async availableOptions(studentId: string) {
    return unwrap<FeeOptionRow[]>(await api.get(`/fees/students/${studentId}/available-options`));
  },
  async selections(studentId: string) {
    return unwrap<FeeSelectionRow[]>(await api.get(`/fees/students/${studentId}/selections`));
  },
  async createSelection(studentId: string, input: { enrollmentId: string; feeStructureItemId: string }) {
    return unwrap<FeeSelectionRow>(await api.post(`/fees/students/${studentId}/selections`, input));
  },
  async updateSelection(studentId: string, selectionId: string, input: { status: 'SELECTED' | 'CANCELLED'; note?: string }) {
    return unwrap<FeeSelectionRow>(await api.patch(`/fees/students/${studentId}/selections/${selectionId}`, input));
  },
};

/* -------------------------------- Invoices ------------------------------- */

export interface InvoiceDetail extends InvoiceRow {
  enrollmentId: string;
  lines: Array<{
    id: string;
    type: string;
    description: string;
    amountKobo: number;
    isOptional: boolean;
    reason?: string | null;
    createdAt?: string;
  }>;
}

export interface GenerationBatch {
  id: string;
  feeStructureId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'COMPLETED_WITH_ERRORS' | 'FAILED';
  requestedAt?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  totalEligible?: number;
  createdCount?: number;
  skippedCount?: number;
  failedCount?: number;
  idempotencyKey?: string;
  items?: Array<{
    id: string;
    enrollmentId: string;
    studentName: string;
    regNo?: string;
    invoiceId?: string | null;
    status: 'CREATED' | 'SKIPPED_EXISTING' | 'FAILED';
    errorMessage?: string | null;
    processedAt?: string | null;
  }>;
}

export const invoicesApi = {
  async list(params: { studentId?: string; termId?: string; status?: string; page?: number; limit?: number }) {
    const e = await api.get<InvoiceRow[] | { items: InvoiceRow[]; total: number }>('/invoices', { ...params });
    const meta = (e.meta ?? {}) as { page?: number; limit?: number; total?: number; totalPages?: number };
    const items = Array.isArray(e.data) ? e.data : e.data.items;
    return {
      items,
      total: Array.isArray(e.data) ? (meta.total ?? items.length) : (e.data.total ?? meta.total ?? items.length),
      page: meta.page ?? 1,
      limit: meta.limit ?? 20,
      totalPages: meta.totalPages ?? 1,
    };
  },
  async get(id: string) {
    return unwrap<InvoiceDetail>(await api.get(`/invoices/${id}`));
  },
  async lines(id: string) {
    return unwrap<InvoiceDetail['lines']>(await api.get(`/invoices/${id}/lines`));
  },
  async receipt(id: string) {
    return unwrap<unknown>(await api.get(`/invoices/${id}/receipt`));
  },
  async generate(feeStructureId: string) {
    return unwrap<{ deduplicated?: boolean; batch: GenerationBatch }>(
      await api.post('/invoices/generate', { feeStructureId }),
    );
  },
  async generateForClass(feeStructureId: string, classId: string) {
    return unwrap<{ deduplicated?: boolean; batch: GenerationBatch }>(
      await api.post('/invoices/generate/class', { feeStructureId, classId }),
    );
  },
  async batches() {
    return unwrap<GenerationBatch[]>(await api.get('/invoices/generation-batches'));
  },
  async batch(id: string) {
    return unwrap<GenerationBatch>(await api.get(`/invoices/generation-batches/${id}`));
  },
  async retryBatch(id: string) {
    return unwrap<GenerationBatch>(await api.post(`/invoices/generation-batches/${id}/retry`));
  },
  async studentInvoices(studentId: string) {
    return unwrap<InvoiceRow[]>(await api.get(`/invoices/students/${studentId}`));
  },
  async studentSummary(studentId: string) {
    return unwrap<Record<string, unknown>>(await api.get(`/invoices/students/${studentId}/summary`));
  },
  async studentHistory(studentId: string) {
    return unwrap<unknown>(await api.get(`/invoices/students/${studentId}/history`));
  },
};

/* -------------------------------- Expenses ------------------------------- */

export interface ExpenseRow {
  id: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  vendor?: string | null;
  amountKobo: number;
  expenseDate: string;
  method?: string | null;
  reference?: string | null;
  status?: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'PAID';
  submittedBy?: string | null;
  submittedByName?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  paidAt?: string | null;
  createdAt?: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description?: string | null;
  isActive?: boolean;
}

export const expensesApi = {
  async list(params: { status?: string; categoryId?: string } = {}) {
    return unwrap<ExpenseRow[]>(await api.get('/expenses', { ...params }));
  },
  async get(id: string) {
    return unwrap<ExpenseRow>(await api.get(`/expenses/${id}`));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<ExpenseRow>(await api.post('/expenses', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<ExpenseRow>(await api.patch(`/expenses/${id}`, input));
  },
  async submit(id: string, note?: string) {
    return unwrap<ExpenseRow>(await api.post(`/expenses/${id}/submit`, { note }));
  },
  async approve(id: string, note?: string) {
    return unwrap<ExpenseRow>(await api.post(`/expenses/${id}/approve`, { note }));
  },
  async reject(id: string, note?: string) {
    return unwrap<ExpenseRow>(await api.post(`/expenses/${id}/reject`, { note }));
  },
  async markPaid(id: string, note?: string) {
    return unwrap<ExpenseRow>(await api.post(`/expenses/${id}/mark-paid`, { note }));
  },
  async categories() {
    return unwrap<ExpenseCategory[]>(await api.get('/expense-categories'));
  },
  async createCategory(input: { name: string; description?: string }) {
    return unwrap<ExpenseCategory>(await api.post('/expense-categories', input));
  },
  async updateCategory(id: string, input: Record<string, unknown>) {
    return unwrap<ExpenseCategory>(await api.patch(`/expense-categories/${id}`, input));
  },
};

/* ------------------------------- Promotions ------------------------------ */

export interface PromotionBatchRow {
  id: string;
  fromSessionId: string;
  toSessionId: string;
  classLevelId: string;
  promotionThreshold?: string;
  status?: 'DRAFT' | 'CALCULATED' | 'SUBMITTED' | 'APPROVED' | 'EXECUTED' | 'CANCELLED';
  calculatedAt?: string | null;
  approvedAt?: string | null;
  executedAt?: string | null;
  fromSessionName?: string;
  toSessionName?: string;
  classLevelName?: string;
  decisions?: PromotionDecisionRow[];
  summary?: Record<string, number>;
}

export interface PromotionDecisionRow {
  id: string;
  studentId?: string;
  studentName?: string;
  regNo?: string;
  currentClassLevelName?: string;
  nextClassLevelName?: string | null;
  termAverages?: Array<{ termName?: string; average?: number | null }>;
  overallAverage?: number | null;
  suggestedDecision?: string;
  effectiveDecision?: string;
  overriddenAt?: string | null;
  overrideReason?: string | null;
}

export const promotionsApi = {
  async list() {
    return unwrap<PromotionBatchRow[]>(await api.get('/promotions'));
  },
  async create(input: { fromSessionId: string; toSessionId: string; classLevelId: string; promotionThreshold?: string }) {
    return unwrap<PromotionBatchRow>(await api.post('/promotions/batches', input));
  },
  async get(id: string) {
    return unwrap<PromotionBatchRow>(await api.get(`/promotions/batches/${id}`));
  },
  async calculate(id: string) {
    return unwrap<PromotionBatchRow>(await api.post(`/promotions/batches/${id}/calculate`));
  },
  async submit(id: string) {
    return unwrap<PromotionBatchRow>(await api.post(`/promotions/batches/${id}/submit`));
  },
  async approve(id: string) {
    return unwrap<PromotionBatchRow>(await api.post(`/promotions/batches/${id}/approve`));
  },
  async execute(id: string) {
    return unwrap<PromotionBatchRow>(await api.post(`/promotions/batches/${id}/execute`));
  },
  async cancel(id: string) {
    return unwrap<PromotionBatchRow>(await api.post(`/promotions/batches/${id}/cancel`));
  },
  async decisions(id: string) {
    return unwrap<PromotionDecisionRow[]>(await api.get(`/promotions/batches/${id}/decisions`));
  },
  async overrideDecision(decisionId: string, input: { decision: string; reason: string }) {
    return unwrap<PromotionDecisionRow>(await api.post(`/promotions/decisions/${decisionId}/override`, input));
  },
};

/* --------------------- Staff / parents / users / roles ------------------- */

export interface StaffRow {
  id: string;
  staffNo?: string | null;
  userId?: string | null;
  firstName: string;
  lastName: string;
  type?: 'TEACHING' | 'NON_TEACHING';
  designation?: string;
  jobTitle?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  phone?: string | null;
  email?: string | null;
  photoKey?: string | null;
  status?: 'ACTIVE' | 'ON_LEAVE' | 'RESIGNED';
  dateJoined?: string | null;
  createdAt?: string;
}

export interface StaffAssignmentRow {
  id: string;
  classId: string;
  subjectId?: string;
  sessionId?: string;
  isPrimary?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  className?: string;
  arm?: string;
}

export interface StaffAssignmentsResponse {
  subjectAssignments: StaffAssignmentRow[];
  classAssignments: StaffAssignmentRow[];
}

export interface ParentRow {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  status?: string;
  childrenCount?: number;
  hasLogin?: boolean;
  createdAt?: string;
}

export const staffApi = {
  async list(params: { status?: string; type?: string; designation?: string; departmentId?: string; search?: string; page?: number; limit?: number }) {
    return toPaged<StaffRow>(await api.get('/staff', { ...params }));
  },
  async get(id: string) {
    return unwrap<StaffRow>(await api.get(`/staff/${id}`));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<StaffRow & { temporaryPassword?: string | null }>(await api.post('/staff', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<StaffRow>(await api.patch(`/staff/${id}`, input));
  },
  async setStatus(id: string, status: 'ACTIVE' | 'ON_LEAVE' | 'RESIGNED') {
    return unwrap<{ id: string; status: string }>(await api.patch(`/staff/${id}/status`, { status }));
  },
  async profile(id: string) {
    return unwrap<StaffRow & StaffAssignmentsResponse>(await api.get(`/staff/${id}/profile`));
  },
  async assignments(id: string) {
    return unwrap<StaffAssignmentsResponse>(await api.get(`/staff/${id}/assignments`));
  },
  async teachingAssignments(id: string) {
    return unwrap<StaffAssignmentsResponse>(await api.get(`/staff/${id}/teaching-assignments`));
  },
  async roles(userId: string) {
    try {
      const e = await api.get<{ userId: string; roles: Array<{ roleId: string; code: string; name: string; rank: number; isDefault: boolean }> }>(`/users/${userId}/roles`);
      return e.data.roles.map((r) => ({ id: r.roleId, code: r.code, name: r.name, rank: r.rank, isDefault: r.isDefault }));
    } catch {
      return [] as RoleRef[];
    }
  },
};

export interface RoleRef {
  id: string;
  name: string;
  code?: string;
  rank?: number;
  isDefault?: boolean;
}

export const parentsApi = {
  async list(params: { search?: string } = {}) {
    return unwrap<ParentRow[]>(await api.get('/parents', { ...params }));
  },
  async get(id: string) {
    return unwrap<ParentRow>(await api.get(`/parents/${id}`));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<ParentRow>(await api.post('/parents', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<ParentRow>(await api.patch(`/parents/${id}`, input));
  },
  async children(id: string) {
    return unwrap<Array<{ studentId: string; firstName: string; lastName: string; regNo?: string; relationship?: string; isPrimary?: boolean }>>(
      await api.get(`/parents/${id}/children`),
    );
  },
};

export interface PermissionRow {
  id: string;
  code: string;
  name: string;
  module: string;
  description?: string | null;
}

export interface RolePermissionRef {
  id: string;
  code: string;
  name: string;
  module: string;
}

export interface RoleRow {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  rank: number;
  isSystem?: boolean;
  isActive?: boolean;
  userCount?: number;
  permissions?: RolePermissionRef[];
}

export const rolesApi = {
  async list() {
    return unwrap<RoleRow[]>(await api.get('/roles'));
  },
  async get(id: string) {
    return unwrap<RoleRow>(await api.get(`/roles/${id}`));
  },
  async create(input: { name: string; description?: string }) {
    return unwrap<RoleRow>(await api.post('/roles', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<RoleRow>(await api.patch(`/roles/${id}`, input));
  },
  async delete(id: string) {
    return unwrap<unknown>(await api.delete(`/roles/${id}`));
  },
  async permissions() {
    return unwrap<PermissionRow[]>(await api.get('/permissions'));
  },
  async rolePermissions(id: string) {
    const role = await rolesApi.get(id);
    return (role.permissions ?? []).map((p) => p.code);
  },
  async setRolePermissions(id: string, permissionCodes: string[]) {
    return unwrap<unknown>(await api.put(`/roles/${id}/permissions`, { permissionCodes }));
  },
  async userRoles(userId: string) {
    return unwrap<RoleRef[]>(await api.get(`/users/${userId}/roles`));
  },
  async setUserRoles(userId: string, roleIds: string[]) {
    return unwrap<unknown>(await api.put(`/users/${userId}/roles`, { roleIds }));
  },
};

/* ---------------------------- Communications ----------------------------- */

export interface CommunicationRow {
  id: string;
  title: string;
  message: string;
  type: 'ALERT' | 'ANNOUNCEMENT' | 'REMINDER';
  targetType: 'INDIVIDUAL' | 'CLASS' | 'ALL_GUARDIANS';
  studentId?: string | null;
  classId?: string | null;
  scheduledFor?: string | null;
  status?: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED' | 'FAILED';
  sentAt?: string | null;
  createdBy?: string | null;
  createdAt?: string;
  recipientCount?: number;
}

export interface RecipientRow {
  id: string;
  name?: string;
  channel?: string;
  status?: string;
  error?: string | null;
}

export const communicationsApi = {
  async list(params: { status?: string } = {}) {
    return unwrap<CommunicationRow[]>(await api.get('/communications', { ...params }));
  },
  async get(id: string) {
    return unwrap<CommunicationRow>(await api.get(`/communications/${id}`));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<CommunicationRow>(await api.post('/communications', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<CommunicationRow>(await api.patch(`/communications/${id}`, input));
  },
  async send(id: string) {
    return unwrap<CommunicationRow>(await api.post(`/communications/${id}/send`));
  },
  async schedule(id: string, scheduledFor: string) {
    return unwrap<CommunicationRow>(await api.post(`/communications/${id}/schedule`, { scheduledFor }));
  },
  async cancel(id: string) {
    return unwrap<CommunicationRow>(await api.post(`/communications/${id}/cancel`));
  },
  async recipients(id: string) {
    return unwrap<RecipientRow[]>(await api.get(`/communications/${id}/recipients`));
  },
};

/* -------------------------------- Results -------------------------------- */

export interface ResultSheetRow {
  id: string;
  termId: string;
  classId: string;
  subjectId: string;
  schemeId?: string;
  status?: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED' | 'RETURNED' | 'LOCKED';
  subjectName?: string;
  className?: string;
  termName?: string;
  enteredBy?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  entryCount?: number;
  expectedCount?: number;
}

export interface SheetEntryRow {
  id?: string;
  enrollmentId: string;
  studentName?: string;
  regNo?: string;
  scores?: Record<string, number | null>;
  isAbsent?: boolean;
  total?: number | null;
  grade?: string | null;
}

export const resultsApi = {
  async list(params: { termId?: string; classId?: string; status?: string }) {
    return unwrap<ResultSheetRow[]>(await api.get('/results', { ...params }));
  },
  async createSheet(input: { termId: string; classId: string; subjectId: string; schemeId: string }) {
    return unwrap<ResultSheetRow>(await api.post('/results/sheets', input));
  },
  async getSheet(id: string) {
    return unwrap<ResultSheetRow>(await api.get(`/results/sheets/${id}`));
  },
  async entries(id: string) {
    return unwrap<SheetEntryRow[]>(await api.get(`/results/sheets/${id}/entries`));
  },
  async saveEntries(id: string, entries: Array<{ enrollmentId: string; componentId: string; score: number | null; isAbsent: boolean }>) {
    return unwrap<unknown>(await api.put(`/results/sheets/${id}/entries/bulk`, { entries }));
  },
  async updateEntry(sheetId: string, entryId: string, input: { score?: number | null; isAbsent?: boolean }) {
    return unwrap<unknown>(await api.patch(`/results/sheets/${sheetId}/entries/${entryId}`, input));
  },
  async submitSheet(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/results/sheets/${id}/submit`, { note }));
  },
  async returnSheet(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/results/sheets/${id}/return`, { note }));
  },
  async classResults(classId: string, termId?: string) {
    return unwrap<ResultSheetRow[]>(await api.get(`/results/classes/${classId}`, { termId }));
  },
  async classSummary(classId: string, termId?: string) {
    return unwrap<unknown>(await api.get(`/results/classes/${classId}/summary`, { termId }));
  },
  async submitClass(classId: string, termId: string) {
    return unwrap<unknown>(await api.post(`/results/classes/${classId}/submit`, { termId }));
  },
  async approvals(params: { status?: string } = {}) {
    return unwrap<Array<ResultSheetRow & { submittedByName?: string; submittedAt?: string; termName?: string; sessionName?: string; className?: string; subjectName?: string }>>(
      await api.get('/results/approvals', { ...params }),
    );
  },
  async approve(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/results/approvals/${id}/approve`, { note }));
  },
  async returnApproval(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/results/approvals/${id}/return`, { note }));
  },
  async lock(id: string) {
    return unwrap<unknown>(await api.post(`/results/approvals/${id}/lock`));
  },
  async unlock(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/results/approvals/${id}/unlock`, { note }));
  },
  async studentResults(studentId: string, termId?: string) {
    return unwrap<ResultRow[]>(await api.get(`/results/students/${studentId}`, { termId }));
  },
  async studentTermResults(studentId: string, termId: string) {
    return unwrap<Record<string, unknown>>(await api.get(`/results/students/${studentId}/terms/${termId}`));
  },
};

/* -------------------------------- Reports -------------------------------- */

export const reportsApi = {
  async studentReport(studentId: string, termId?: string) {
    return unwrap<Record<string, unknown>>(
      await api.get(`/reports/students/${studentId}`, { termId }),
    );
  },
  async studentTermReport(studentId: string, termId: string) {
    return unwrap<Record<string, unknown>>(await api.get(`/reports/students/${studentId}/terms/${termId}`));
  },
  async classReport(classId: string, termId?: string) {
    return unwrap<unknown>(await api.get(`/reports/classes/${classId}`, { termId }));
  },
  async classExport(classId: string, termId?: string) {
    return unwrap<unknown>(await api.get(`/reports/classes/${classId}/export`, { termId }));
  },
  async saveClassComments(classId: string, input: { termId: string; enrollmentId: string; formTeacherComment?: string; principalComment?: string }) {
    return unwrap<unknown>(await api.put(`/reports/classes/${classId}/comments`, input));
  },
  async unlockRequests() {
    return unwrap<unknown[]>(await api.get('/reports/unlock-requests'));
  },
  async createUnlockRequest(input: { sheetId: string; reason: string }) {
    return unwrap<unknown>(await api.post('/reports/unlock-requests', input));
  },
  async approveUnlockRequest(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/reports/unlock-requests/${id}/approve`, { note }));
  },
  async rejectUnlockRequest(id: string, note?: string) {
    return unwrap<unknown>(await api.post(`/reports/unlock-requests/${id}/reject`, { note }));
  },
};

/* -------------------------------- Dashboards ----------------------------- */

export const dashboardsApi = {
  async get(role: string) {
    return unwrap<Record<string, unknown>>(await api.get(`/dashboard/${role}`));
  },
};

/* --------------------------------- Users --------------------------------- */

export const usersApi = {
  async list(params: { status?: string; hasEmail?: boolean } = {}) {
    const e = await api.get<unknown[] | { items: unknown[] }>('/users', { ...params });
    const items = Array.isArray(e.data) ? e.data : e.data.items;
    return items;
  },
  async get(id: string) {
    return unwrap<Record<string, unknown>>(await api.get(`/users/${id}`));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<unknown>(await api.patch(`/users/${id}`, input));
  },
  async setStatus(id: string, status: 'ACTIVE' | 'DISABLED') {
    return unwrap<unknown>(await api.patch(`/users/${id}/status`, { status }));
  },
};
