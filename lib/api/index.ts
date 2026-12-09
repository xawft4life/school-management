import { api } from './client';
import { toPaged } from './client';
import type {
  AllocationRow,
  AttendanceEntryRow,
  AttendanceSummary,
  CalendarEvent,
  ClassMoveRow,
  DocumentRow,
  EnrollmentRow,
  FinancialSummary,
  GuardianRow,
  LoginResponse,
  MeResponse,
  NotificationRow,
  PaymentDetails,
  PaymentRow,
  ResultRow,
  ReversalRow,
  SchoolSettings,
  StudentProfileResponse,
  StudentRecord,
  StudentRow,
} from './types';

export * from './academics';
export * from './resources';

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sessionId?: string;
  classLevelId?: string;
  classId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

const unwrap = <T>(e: { data: T }) => e.data;

export const authApi = {
  async login(identifier: string, password: string) {
    return unwrap<LoginResponse>(await api.post<LoginResponse>('/auth/login', { identifier, password }));
  },
  async logout() {
    return unwrap<null>(await api.post<null>('/auth/logout'));
  },
  async me() {
    return unwrap<MeResponse>(await api.get<MeResponse>('/auth/me'));
  },
  async forgotPassword(identifier: string, childRegNo?: string) {
    return unwrap<unknown>(
      await api.post('/auth/forgot-password', { identifier, childRegNo: childRegNo || undefined }),
    );
  },
  async changePassword(currentPassword: string, newPassword: string) {
    return unwrap<unknown>(
      await api.post('/auth/change-password', { currentPassword, newPassword }),
    );
  },
  async switchRole(roleId: string) {
    return unwrap<unknown>(await api.post('/auth/switch-role', { roleId }));
  },
};

export const studentsApi = {
  async list(params: ListParams) {
    return toPaged<StudentRow>(
      await api.get<StudentRow[] | { items: StudentRow[]; total: number }>('/students', { ...params }),
    );
  },
  async get(id: string) {
    return unwrap<StudentRecord>(await api.get<StudentRecord>(`/students/${id}`));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<StudentRecord & { temporaryPassword?: string }>(
      await api.post('/students', input),
    );
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<StudentRecord>(await api.patch(`/students/${id}`, input));
  },
  async setStatus(id: string, status: string) {
    return unwrap<{ id: string; status: string }>(
      await api.patch(`/students/${id}/status`, { status }),
    );
  },
  async profile(id: string) {
    return unwrap<StudentProfileResponse>(await api.get(`/students/${id}/profile`));
  },
  async academicHistory(id: string) {
    return unwrap<{ enrollments: Array<{ enrollmentId: string; sessionName: string; classLevelName: string; status: string; endReason?: string | null }>; classMoves: Array<{ id: string; enrollmentId: string; fromClassId: string | null; toClassId: string | null; changedAt: string; reason?: string | null }> }>(
      await api.get(`/students/${id}/academic-history`),
    );
  },
  async attendance(id: string) {
    return unwrap<{ entries: AttendanceEntryRow[]; summary: AttendanceSummary }>(
      await api.get(`/students/${id}/attendance`),
    );
  },
  async results(id: string) {
    return unwrap<ResultRow[]>(await api.get(`/students/${id}/results`));
  },
  async financialHistory(id: string) {
    return unwrap<FinancialSummary>(await api.get(`/students/${id}/financial-history`));
  },
  async documents(id: string) {
    return unwrap<DocumentRow[]>(await api.get(`/students/${id}/documents`));
  },
  async guardians(id: string) {
    return unwrap<GuardianRow[]>(await api.get(`/students/${id}/guardians`));
  },
  async addGuardian(id: string, input: Record<string, unknown>) {
    return unwrap<unknown>(await api.post(`/students/${id}/guardians`, input));
  },
  async updateGuardian(id: string, guardianId: string, input: Record<string, unknown>) {
    return unwrap<unknown>(await api.patch(`/students/${id}/guardians/${guardianId}`, input));
  },
  async removeGuardian(id: string, guardianId: string) {
    return unwrap<unknown>(await api.delete(`/students/${id}/guardians/${guardianId}`));
  },
  async uploadDocument(id: string, form: FormData) {
    return unwrap<unknown>(await api.postMultipart(`/students/${id}/documents`, form));
  },
  async downloadDocument(documentId: string) {
    return unwrap<{ fileName: string; contentType: string; url: string }>(
      await api.get(`/documents/${documentId}/download`),
    );
  },
  async deleteDocument(documentId: string) {
    return unwrap<unknown>(await api.delete(`/documents/${documentId}`));
  },
};

export const enrollmentsApi = {
  async list(params: ListParams & { studentId?: string }) {
    return toPaged<EnrollmentRow & { studentName?: string; regNo?: string }>(
      await api.get('/enrollments', { ...params }),
    );
  },
  async get(id: string) {
    return unwrap<EnrollmentRow & { studentName?: string }>(await api.get(`/enrollments/${id}`));
  },
  async create(input: { studentId: string; sessionId: string; classLevelId: string; classId?: string }) {
    return unwrap<EnrollmentRow>(await api.post('/enrollments', input));
  },
  async place(id: string, classId: string) {
    return unwrap<EnrollmentRow>(await api.post(`/enrollments/${id}/place`, { classId }));
  },
  async changeClass(id: string, input: { toClassId: string; reason?: string; effectiveFromTermId?: string }) {
    return unwrap<EnrollmentRow>(await api.post(`/enrollments/${id}/change-class`, input));
  },
  async withdraw(id: string, endReason: 'WITHDRAWN' | 'TRANSFERRED', endedAt?: string) {
    return unwrap<EnrollmentRow>(
      await api.post(`/enrollments/${id}/withdraw`, { endReason, endedAt: endedAt || undefined }),
    );
  },
  async complete(id: string, endReason: 'GRADUATED' | 'PROMOTED' | 'REPEATED', endedAt?: string) {
    return unwrap<EnrollmentRow>(
      await api.post(`/enrollments/${id}/complete`, { endReason, endedAt: endedAt || undefined }),
    );
  },
  async classHistory(id: string) {
    return unwrap<Array<ClassMoveRow>>(await api.get(`/enrollments/${id}/class-history`));
  },
  async subjects(id: string) {
    return unwrap<Array<{ id: string; name: string }>>(await api.get(`/enrollments/${id}/subjects`));
  },
  async setSubjects(id: string, subjectIds: string[]) {
    return unwrap<unknown>(await api.put(`/enrollments/${id}/subjects`, { subjectIds }));
  },
};

export const paymentsApi = {
  async list(params: { studentId?: string; method?: string; status?: string; page?: number; limit?: number }) {
    return toPaged<PaymentRow>(await api.get('/payments', { ...params }));
  },
  async get(id: string) {
    return unwrap<PaymentRow & { allocations: AllocationRow[] }>(await api.get(`/payments/${id}`));
  },
  async record(input: Record<string, unknown>) {
    return unwrap<PaymentRow>(await api.post('/payments', input));
  },
  async allocations(id: string) {
    return unwrap<{ items: AllocationRow[] }>(await api.get(`/payments/${id}/allocations`));
  },
  async allocate(id: string, allocations: Array<{ invoiceId: string; amountKobo: number }>) {
    return unwrap<PaymentRow>(await api.post(`/payments/${id}/allocate`, { allocations }));
  },
  async reverse(id: string, input: { amountKobo: number; reason: string }) {
    return unwrap<unknown>(await api.post(`/payments/${id}/reverse`, input));
  },
  async reversals(id: string) {
    return unwrap<Array<ReversalRow>>(await api.get(`/payments/${id}/reversals`));
  },
  async receipt(id: string) {
    return unwrap<unknown>(await api.get(`/payments/${id}/receipt`));
  },
  async studentBalance(studentId: string) {
    return unwrap<{ chargedKobo: number; allocatedKobo: number; outstandingKobo: number }>(
      await api.get(`/payments/students/${studentId}/balance`),
    );
  },
  async studentHistory(studentId: string) {
    return unwrap<Array<PaymentRow & { invoiceId: string; invoiceNo: string; allocatedKobo: number; reversalKobo: number }>>(
      await api.get(`/payments/students/${studentId}/history`),
    );
  },
  async paystackInitialize(input: { studentId: string; amountKobo: number; intendedAllocations: Array<{ invoiceId: string; amountKobo: number }>; callbackUrl?: string }) {
    return unwrap<{ authorizationUrl?: string; reference?: string }>(
      await api.post('/payments/paystack/initialize', input),
    );
  },
  async paystackVerify(reference: string) {
    return unwrap<unknown>(await api.get(`/payments/paystack/verify/${reference}`));
  },
};

export const settingsApi = {
  async getSchool() {
    return unwrap<SchoolSettings>(await api.get('/school-settings'));
  },
  async updateSchool(input: Record<string, unknown>) {
    return unwrap<SchoolSettings>(await api.patch('/school-settings', input));
  },
  async getPaymentDetails() {
    return unwrap<PaymentDetails>(await api.get('/school-settings/payment-details'));
  },
  async updatePaymentDetails(input: Record<string, unknown>) {
    return unwrap<unknown>(await api.patch('/school-settings/payment-details', input));
  },
  async setOnlinePayments(enabled: boolean) {
    return unwrap<{ allowOnlinePayments: boolean }>(
      await api.patch('/school-settings/online-payments', { enabled }),
    );
  },
};

export const calendarApi = {
  async list(params: { eventType?: string; from?: string; to?: string }) {
    return unwrap<CalendarEvent[]>(await api.get('/calendar', { ...params }));
  },
  async upcoming(limit?: number) {
    return unwrap<CalendarEvent[]>(await api.get('/calendar/upcoming', { limit }));
  },
  async create(input: Record<string, unknown>) {
    return unwrap<CalendarEvent>(await api.post('/calendar', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<CalendarEvent>(await api.patch(`/calendar/${id}`, input));
  },
  async remove(id: string) {
    return unwrap<unknown>(await api.delete(`/calendar/${id}`));
  },
};

export const notificationsApi = {
  async list(unreadOnly?: boolean, limit?: number) {
    return unwrap<{ items: NotificationRow[]; unread?: number }>(
      await api.get('/notifications', { unreadOnly, limit }),
    );
  },
  async unreadCount() {
    return unwrap<{ count: number }>(await api.get('/notifications/unread-count'));
  },
  async markRead(id: string) {
    return unwrap<unknown>(await api.patch(`/notifications/${id}/read`));
  },
  async markAllRead() {
    return unwrap<unknown>(await api.post('/notifications/read-all'));
  },
  async remove(id: string) {
    return unwrap<unknown>(await api.delete(`/notifications/${id}`));
  },
};
