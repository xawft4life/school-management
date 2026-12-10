import { api, toPaged } from './client';

const unwrap = <T>(e: { data: T }) => e.data;

/* --------------------------- Academic sessions --------------------------- */

export interface AcademicSession {
  id: string;
  name: string;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent: boolean;
  createdAt?: string;
}

export interface Term {
  id: string;
  sessionId: string;
  number: number;
  name: string;
  startDate?: string | null;
  endDate?: string | null;
  nextTermBegins?: string | null;
  status?: 'UPCOMING' | 'CURRENT' | 'CLOSED';
  sessionName?: string;
}

export interface ClassLevel {
  id: string;
  name: string;
  section: 'KINDERGARTEN' | 'NURSERY' | 'PRIMARY' | 'JUNIOR_SECONDARY' | 'SENIOR_SECONDARY';
  rank: number;
  nextClassLevelId?: string | null;
  nextLevelName?: string | null;
  isActive?: boolean;
  subjectCount?: number;
}

export interface ClassRow {
  id: string;
  sessionId: string;
  sessionName: string;
  levelId: string;
  levelName: string;
  arm: string;
  capacity?: number | null;
  isArchived: boolean;
  studentCount?: number;
  classTeacherName?: string | null;
}

export interface Department {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  isActive?: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  isActive?: boolean;
  levelCount?: number;
}

export const academicsApi = {
  async listSessions() {
    return unwrap<AcademicSession[]>(await api.get('/academic-sessions'));
  },
  async createSession(input: { name: string; startDate?: string; endDate?: string; isCurrent?: boolean }) {
    return unwrap<AcademicSession>(await api.post('/academic-sessions', input));
  },
  async updateSession(id: string, input: Record<string, unknown>) {
    return unwrap<AcademicSession>(await api.patch(`/academic-sessions/${id}`, input));
  },
  async activateSession(id: string) {
    return unwrap<AcademicSession>(await api.post(`/academic-sessions/${id}/activate`));
  },
  async closeSession(id: string) {
    return unwrap<AcademicSession>(await api.post(`/academic-sessions/${id}/close`));
  },
  async sessionTerms(id: string) {
    return unwrap<Term[]>(await api.get(`/academic-sessions/${id}/terms`));
  },
  async listTerms(sessionId?: string) {
    return unwrap<Term[]>(await api.get('/terms', { sessionId }));
  },
  async createTerm(input: { sessionId: string; number: number; name: string; startDate?: string; endDate?: string; nextTermBegins?: string }) {
    return unwrap<Term>(await api.post('/terms', input));
  },
  async updateTerm(id: string, input: Record<string, unknown>) {
    return unwrap<Term>(await api.patch(`/terms/${id}`, input));
  },
  async activateTerm(id: string) {
    return unwrap<Term>(await api.post(`/terms/${id}/activate`));
  },
  async closeTerm(id: string) {
    return unwrap<Term>(await api.post(`/terms/${id}/close`));
  },
  async listClassLevels() {
    return unwrap<ClassLevel[]>(await api.get('/class-levels'));
  },
  async getClassLevel(id: string) {
    return unwrap<ClassLevel>(await api.get(`/class-levels/${id}`));
  },
  async createClassLevel(input: { name: string; section: string; rank: number; nextClassLevelId?: string }) {
    return unwrap<ClassLevel>(await api.post('/class-levels', input));
  },
  async updateClassLevel(id: string, input: Record<string, unknown>) {
    return unwrap<ClassLevel>(await api.patch(`/class-levels/${id}`, input));
  },
  async setNextLevel(id: string, nextClassLevelId: string | null) {
    return unwrap<ClassLevel>(await api.patch(`/class-levels/${id}/next-level`, { nextClassLevelId }));
  },
  async levelSubjects(id: string) {
    return unwrap<Array<{ id: string; name: string }>>(await api.get(`/class-levels/${id}/subjects`));
  },
  async setLevelSubjects(id: string, subjectIds: string[]) {
    return unwrap<unknown>(await api.put(`/class-levels/${id}/subjects`, { subjectIds }));
  },
  async listClasses(params: { sessionId?: string; levelId?: string }) {
    return unwrap<ClassRow[]>(await api.get('/classes', { ...params }));
  },
  async getClass(id: string) {
    return unwrap<ClassRow>(await api.get(`/classes/${id}`));
  },
  async createClass(input: { sessionId: string; levelId: string; arm: string; capacity?: number }) {
    return unwrap<ClassRow>(await api.post('/classes', input));
  },
  async updateClass(id: string, input: Record<string, unknown>) {
    return unwrap<ClassRow>(await api.patch(`/classes/${id}`, input));
  },
  async classStudents(id: string) {
    return unwrap<Array<{ enrollmentId: string; studentId: string; firstName?: string; lastName?: string; regNo?: string }>>(
      await api.get(`/classes/${id}/students`),
    );
  },
  async classTeachers(id: string) {
    return unwrap<Array<{ id: string; staffId: string; staffName: string; isPrimary: boolean; startDate?: string | null; endDate?: string | null; sessionId?: string }>>(
      await api.get(`/classes/${id}/teachers`),
    );
  },
  async assignClassTeacher(input: { classId: string; staffId: string; isPrimary?: boolean; startDate?: string }) {
    return unwrap<unknown>(await api.post(`/classes/${input.classId}/teachers`, input));
  },
  async closeClassTeacherAssignment(classId: string, assignmentId: string, endDate: string) {
    return unwrap<unknown>(await api.patch(`/classes/${classId}/teachers/${assignmentId}`, { endDate }));
  },
  async classSubjectTeachers(id: string) {
    return unwrap<Array<{ id: string; subjectId: string; subjectName?: string; staffId: string; staffName?: string; startDate?: string | null; endDate?: string | null }>>(
      await api.get(`/classes/${id}/subject-teachers`),
    );
  },
  async assignSubjectTeacher(classId: string, input: { subjectId: string; staffId: string; startDate?: string }) {
    return unwrap<unknown>(await api.post(`/classes/${classId}/subject-teachers`, input));
  },
  async closeSubjectTeacher(classId: string, assignmentId: string, endDate: string) {
    return unwrap<unknown>(await api.patch(`/classes/${classId}/subject-teachers/${assignmentId}`, { endDate }));
  },
  async classLessonNotes(id: string) {
    return unwrap<Array<LessonNoteRow>>(await api.get(`/classes/${id}/lesson-notes`));
  },
  async listDepartments() {
    return unwrap<Department[]>(await api.get('/departments'));
  },
  async createDepartment(input: { name: string; code?: string; description?: string }) {
    return unwrap<Department>(await api.post('/departments', input));
  },
  async updateDepartment(id: string, input: Record<string, unknown>) {
    return unwrap<Department>(await api.patch(`/departments/${id}`, input));
  },
  async listSubjects(params: { departmentId?: string; includeInactive?: boolean }) {
    return unwrap<Subject[]>(await api.get('/subjects', { ...params }));
  },
  async createSubject(input: { name: string; code?: string; departmentId?: string }) {
    return unwrap<Subject>(await api.post('/subjects', input));
  },
  async updateSubject(id: string, input: Record<string, unknown>) {
    return unwrap<Subject>(await api.patch(`/subjects/${id}`, input));
  },
  async subjectLessonNotes(id: string) {
    return unwrap<Array<LessonNoteRow>>(await api.get(`/subjects/${id}/lesson-notes`));
  },
};

/* ------------------------------ Enrollments ------------------------------ */

export interface EnrollmentRow {
  id: string;
  studentId: string;
  regNo?: string;
  firstName?: string;
  lastName?: string;
  sessionId: string;
  sessionName?: string;
  classLevelId: string;
  classLevelName?: string;
  classId?: string | null;
  classArm?: string | null;
  status: 'PENDING_PLACEMENT' | 'ACTIVE' | 'ENDED';
  startedAt?: string | null;
  endedAt?: string | null;
  endReason?: string | null;
}

export interface EnrollmentClassHistoryRow {
  id: string;
  fromClassId?: string | null;
  toClassId?: string | null;
  toClassArm?: string | null;
  effectiveFromTermId?: string | null;
  reason?: string | null;
  changedAt?: string;
}

export const enrollmentsApi = {
  async list(params: { page?: number; limit?: number; sessionId?: string; classLevelId?: string; classId?: string; studentId?: string; status?: string }) {
    return toPaged<EnrollmentRow>(await api.get('/enrollments', { ...params }));
  },
  async get(id: string) {
    return unwrap<EnrollmentRow>(await api.get(`/enrollments/${id}`));
  },
  async classHistory(id: string) {
    return unwrap<EnrollmentClassHistoryRow[]>(await api.get(`/enrollments/${id}/class-history`));
  },
  async subjects(id: string) {
    return unwrap<Array<{ id: string; subjectId: string; subjectName?: string }>>(await api.get(`/enrollments/${id}/subjects`));
  },
  async setSubjects(id: string, subjectIds: string[]) {
    return unwrap<unknown>(await api.put(`/enrollments/${id}/subjects`, { subjectIds }));
  },
  async place(id: string, classId: string) {
    return unwrap<unknown>(await api.post(`/enrollments/${id}/place`, { classId }));
  },
  async changeClass(id: string, input: { toClassId: string; effectiveFromTermId?: string; reason?: string }) {
    return unwrap<unknown>(await api.post(`/enrollments/${id}/change-class`, input));
  },
  async withdraw(id: string, input: { endReason: 'WITHDRAWN' | 'TRANSFERRED'; endedAt?: string }) {
    return unwrap<unknown>(await api.post(`/enrollments/${id}/withdraw`, input));
  },
  async complete(id: string, input: { endReason: 'GRADUATED' | 'PROMOTED' | 'REPEATED'; endedAt?: string }) {
    return unwrap<unknown>(await api.post(`/enrollments/${id}/complete`, input));
  },
};

/* ------------------------------ Attendance ------------------------------ */

export interface AttendanceSessionRow {
  id: string;
  classId: string;
  termId: string;
  date: string;
  status?: 'DRAFT' | 'SUBMITTED' | 'LOCKED';
  submittedAt?: string | null;
  markedBy?: string | null;
  className?: string;
}

export interface AttendanceEntry {
  id?: string;
  enrollmentId: string;
  studentId?: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  reason?: string | null;
  remarks?: string | null;
  studentName?: string;
  regNo?: string;
}

export interface AttendanceSummary {
  PRESENT: number;
  ABSENT: number;
  LATE: number;
  EXCUSED: number;
  total: number;
}

export const attendanceApi = {
  async list(params: { classId?: string; termId?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return toPaged<AttendanceSessionRow>(await api.get('/attendance', { ...params }));
  },
  async createSession(input: { classId: string; termId: string; date: string }) {
    return unwrap<AttendanceSessionRow>(await api.post('/attendance/sessions', input));
  },
  async getSession(id: string) {
    return unwrap<AttendanceSessionRow>(await api.get(`/attendance/sessions/${id}`));
  },
  async entries(id: string) {
    return unwrap<AttendanceEntry[]>(await api.get(`/attendance/sessions/${id}/entries`));
  },
  async saveEntries(id: string, entries: Array<{ enrollmentId: string; status: string; reason?: string; remarks?: string }>) {
    return unwrap<unknown>(await api.put(`/attendance/sessions/${id}/entries/bulk`, { entries }));
  },
  async submit(id: string) {
    return unwrap<unknown>(await api.post(`/attendance/sessions/${id}/submit`));
  },
  async lock(id: string) {
    return unwrap<unknown>(await api.post(`/attendance/sessions/${id}/lock`));
  },
  async classSummary(id: string) {
    return unwrap<{ PRESENT: number; ABSENT: number; LATE: number; EXCUSED: number; registers: number }>(
      await api.get(`/attendance/classes/${id}/summary`),
    );
  },
  async studentSummary(id: string) {
    return unwrap<AttendanceSummary>(await api.get(`/attendance/students/${id}/summary`));
  },
  async studentAttendance(id: string) {
    return unwrap<Array<{ id: string; date: string; status: string; reason?: string | null; className?: string }>>(
      await api.get(`/attendance/students/${id}`),
    );
  },
};

/* ------------------------------ Lesson notes ----------------------------- */

export interface LessonNoteRow {
  id: string;
  classSubjectTeacherId: string;
  termId: string;
  weekNumber: number;
  topic: string;
  objectives?: string[];
  content?: string | null;
  behaviouralOutcome?: string | null;
  status?: 'DRAFT' | 'FINALIZED' | 'RETURNED';
  className?: string;
  subjectName?: string;
  teacherName?: string;
  createdAt?: string;
}

export interface ClassSubjectTeacherRow {
  id: string;
  className?: string;
  classId?: string;
  subjectId?: string;
  subjectName?: string;
  staffId?: string;
  staffName?: string;
  startDate?: string | null;
  endDate?: string | null;
}

export const lessonNotesApi = {
  async list(params: { classId?: string; subjectId?: string; termId?: string }) {
    return unwrap<LessonNoteRow[]>(await api.get('/lesson-notes', { ...params }));
  },
  async get(id: string) {
    return unwrap<LessonNoteRow>(await api.get(`/lesson-notes/${id}`));
  },
  async create(input: { classSubjectTeacherId: string; termId: string; weekNumber: number; topic: string; objectives: string[]; content?: string; behaviouralOutcome?: string }) {
    return unwrap<LessonNoteRow>(await api.post('/lesson-notes', input));
  },
  async update(id: string, input: Record<string, unknown>) {
    return unwrap<LessonNoteRow>(await api.patch(`/lesson-notes/${id}`, input));
  },
  async finalize(id: string) {
    return unwrap<LessonNoteRow>(await api.post(`/lesson-notes/${id}/finalize`));
  },
  async return_(id: string, note?: string) {
    return unwrap<LessonNoteRow>(await api.post(`/lesson-notes/${id}/return`, { note }));
  },
  async myAssignments() {
    try {
      return unwrap<ClassSubjectTeacherRow[]>(await api.get('/staff/me/teaching-assignments'));
    } catch {
      return [] as ClassSubjectTeacherRow[];
    }
  },
};

/* -------------------------------- Grading -------------------------------- */

export interface GradingScheme {
  id: string;
  name: string;
  section?: string | null;
  passMark: number;
  isDefault?: boolean;
  componentTotal?: number;
  componentCount?: number;
  boundaryCount?: number;
}

export interface GradingComponent {
  id: string;
  name: string;
  maxScore: number;
  position: number;
}

export interface GradeBoundary {
  id: string;
  grade: string;
  minScore: number;
  maxScore: number;
  remark?: string | null;
}

export interface BehaviourTrait {
  id: string;
  name: string;
  category: 'AFFECTIVE' | 'PSYCHOMOTOR';
  position: number;
}

export const gradingApi = {
  async listSchemes() {
    return unwrap<GradingScheme[]>(await api.get('/grading/schemes'));
  },
  async getScheme(id: string) {
    return unwrap<GradingScheme>(await api.get(`/grading/schemes/${id}`));
  },
  async createScheme(input: { name: string; section?: string; passMark: number; isDefault?: boolean }) {
    return unwrap<GradingScheme>(await api.post('/grading/schemes', input));
  },
  async updateScheme(id: string, input: Record<string, unknown>) {
    return unwrap<GradingScheme>(await api.patch(`/grading/schemes/${id}`, input));
  },
  async components(schemeId: string) {
    return unwrap<GradingComponent[]>(await api.get(`/grading/schemes/${schemeId}/components`));
  },
  async addComponent(schemeId: string, input: { name: string; maxScore: number; position: number }) {
    return unwrap<GradingComponent>(await api.post(`/grading/schemes/${schemeId}/components`, input));
  },
  async updateComponent(id: string, input: Record<string, unknown>) {
    return unwrap<GradingComponent>(await api.patch(`/grading/components/${id}`, input));
  },
  async deleteComponent(id: string) {
    return unwrap<unknown>(await api.delete(`/grading/components/${id}`));
  },
  async boundaries(schemeId: string) {
    return unwrap<GradeBoundary[]>(await api.get(`/grading/schemes/${schemeId}/boundaries`));
  },
  async addBoundary(schemeId: string, input: { grade: string; minScore: number; maxScore: number; remark?: string }) {
    return unwrap<GradeBoundary>(await api.post(`/grading/schemes/${schemeId}/boundaries`, input));
  },
  async updateBoundary(id: string, input: Record<string, unknown>) {
    return unwrap<GradeBoundary>(await api.patch(`/grading/boundaries/${id}`, input));
  },
  async deleteBoundary(id: string) {
    return unwrap<unknown>(await api.delete(`/grading/boundaries/${id}`));
  },
  async behaviourTraits() {
    return unwrap<BehaviourTrait[]>(await api.get('/grading/behaviour-traits'));
  },
  async createBehaviourTrait(input: { name: string; category: string; position: number }) {
    return unwrap<BehaviourTrait>(await api.post('/grading/behaviour-traits', input));
  },
  async updateBehaviourTrait(id: string, input: Record<string, unknown>) {
    return unwrap<BehaviourTrait>(await api.patch(`/grading/behaviour-traits/${id}`, input));
  },
};
