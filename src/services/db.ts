// SyncBoard Database Service — Supabase Implementation
// All queries go through the typed Supabase client.
// RLS policies enforce tenant isolation at the database level.

import { supabase } from '../lib/supabase';
import type { Database, Student, Quiz, ClassActivityLog, QuizQuestion, StudentStatus } from '../types';

export interface TeacherProfile {
  id: string;
  email: string;
  fullName: string;
  schoolName: string;
  planTier: 'free' | 'pro' | 'school_license';
}

// Row → domain type mappers (DB snake_case → app camelCase)
const mapTeacherRow = (row: {
  id: string;
  email: string;
  full_name: string | null;
  school_name: string | null;
  plan_tier: string;
}): TeacherProfile => ({
  id: row.id,
  email: row.email,
  fullName: row.full_name ?? '',
  schoolName: row.school_name ?? '',
  planTier: row.plan_tier as TeacherProfile['planTier'],
});

export const dbService = {
  // --- TEACHER OPERATIONS ---
  async getTeacherProfile(teacherId: string): Promise<TeacherProfile> {
    const { data, error } = await supabase
      .from('teachers')
      .select('*')
      .eq('id', teacherId)
      .single();

    if (error || !data) {
      // Fallback for first-time users — trigger should have created the row,
      // but return a shell profile if it hasn't propagated yet.
      console.warn('[db] Teacher profile not found, returning shell:', error?.message);
      return {
        id: teacherId,
        email: '',
        fullName: '',
        schoolName: '',
        planTier: 'free',
      };
    }

    return mapTeacherRow(data);
  },

  async updateTeacherProfile(teacherId: string, profile: Partial<TeacherProfile>): Promise<TeacherProfile> {
    const updatePayload: Database['public']['Tables']['teachers']['Update'] = {};
    if (profile.fullName !== undefined) updatePayload.full_name = profile.fullName;
    if (profile.schoolName !== undefined) updatePayload.school_name = profile.schoolName;
    if (profile.planTier !== undefined) updatePayload.plan_tier = profile.planTier;
    if (profile.email !== undefined) updatePayload.email = profile.email;

    const { data, error } = await supabase
      .from('teachers')
      .update(updatePayload)
      .eq('id', teacherId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update teacher profile: ${error?.message}`);
    }

    return mapTeacherRow(data);
  },

  // --- CLASS SESSION OPERATIONS ---
  async fetchClassDetails(classCode: string): Promise<{ id: string; name: string; is_active: boolean } | null> {
    const { data, error } = await supabase
      .from('classes')
      .select('id, name, is_active')
      .eq('class_code', classCode)
      .single();

    if (error || !data) return null;
    return data;
  },

  async fetchTeacherClasses(teacherId: string): Promise<{ id: string; name: string; class_code: string; is_active: boolean; created_at: string }[]> {
    const { data, error } = await supabase
      .from('classes')
      .select('id, name, class_code, is_active, created_at')
      .eq('teacher_id', teacherId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[db] Failed to fetch classes:', error.message);
      return [];
    }

    return data ?? [];
  },

  async saveClassSession(teacherId: string, name: string, classCode: string): Promise<string> {
    const { data, error } = await supabase
      .from('classes')
      .insert({ teacher_id: teacherId, class_code: classCode, name })
      .select('id')
      .single();

    if (error || !data) {
      throw new Error(`Failed to create class: ${error?.message}`);
    }

    return data.id;
  },

  async endClassSession(classId: string): Promise<void> {
    const { error } = await supabase
      .from('classes')
      .update({ is_active: false })
      .eq('id', classId);

    if (error) {
      throw new Error(`Failed to end class session: ${error?.message}`);
    }

    // Deactivate all student sessions for this class
    await supabase
      .from('student_sessions')
      .update({ is_active: false })
      .eq('class_id', classId);
  },

  // --- STUDENT SESSION OPERATIONS ---
  async fetchStudents(classId: string): Promise<Student[]> {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('class_id', classId);

    if (error) {
      console.error('[db] Failed to fetch students:', error.message);
      return [];
    }

    return (data ?? []).map(row => ({
      id: row.id,
      name: row.name,
      status: row.status,
      progress: row.progress,
      drawingType: Math.floor(Math.random() * 5),
      isLocked: false,
      quizAnswers: {},
      chatHistory: [],
      studentCanvasData: null,
      teacherCorrectionData: null,
    }));
  },

  async createStudent(classId: string, name: string): Promise<string> {
    const { data, error } = await supabase
      .from('students')
      .insert({ class_id: classId, name, status: 'online', progress: 0 })
      .select('id')
      .single();

    if (error || !data) {
      throw new Error(`Failed to create student: ${error?.message}`);
    }

    return data.id;
  },

  async updateStudentStatus(studentId: string, status: StudentStatus, progress?: number): Promise<void> {
    const updatePayload: Database['public']['Tables']['students']['Update'] = {
      status,
      last_active: new Date().toISOString(),
    };
    if (progress !== undefined) updatePayload.progress = progress;

    const { error } = await supabase
      .from('students')
      .update(updatePayload)
      .eq('id', studentId);

    if (error) {
      console.error('[db] Failed to update student status:', error.message);
      throw new Error(`Failed to update student status: ${error.message}`);
    }
  },

  // --- STUDENT SESSION TRACKING (anonymous auth link) ---
  async createStudentSession(anonUserId: string, studentId: string, classId: string): Promise<void> {
    const { error } = await supabase
      .from('student_sessions')
      .insert({ anon_user_id: anonUserId, student_id: studentId, class_id: classId });

    if (error) {
      console.error('[db] Failed to create student session:', error.message);
    }
  },

  // --- QUIZ OPERATIONS ---
  async fetchQuizzes(classId: string): Promise<Quiz[]> {
    const { data, error } = await supabase
      .from('quizzes')
      .select('*')
      .eq('class_id', classId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[db] Failed to fetch quizzes:', error.message);
      return [];
    }

    return (data ?? []).map(row => ({
      id: row.id,
      title: row.title,
      questions: row.questions as QuizQuestion[],
      isActive: row.is_active,
    }));
  },

  async saveQuiz(classId: string, quiz: Quiz): Promise<void> {
    const { error } = await supabase
      .from('quizzes')
      .upsert({
        id: quiz.id,
        class_id: classId,
        title: quiz.title,
        questions: quiz.questions as unknown as QuizQuestion[],
        is_active: quiz.isActive,
      });

    if (error) {
      throw new Error(`Failed to save quiz: ${error?.message}`);
    }
  },

  async toggleQuizActive(quizId: string, isActive: boolean): Promise<void> {
    const { error } = await supabase
      .from('quizzes')
      .update({ is_active: isActive })
      .eq('id', quizId);

    if (error) {
      console.error('[db] Failed to toggle quiz active state:', error.message);
      throw new Error(`Failed to toggle quiz: ${error.message}`);
    }
  },

  async deleteQuiz(quizId: string): Promise<void> {
    const { error } = await supabase
      .from('quizzes')
      .delete()
      .eq('id', quizId);

    if (error) {
      console.error('[db] Failed to delete quiz:', error.message);
      throw new Error(`Failed to delete quiz: ${error.message}`);
    }
  },

  // --- WHITEBOARD STROKES OPERATIONS ---
  async fetchWhiteboard(classId: string, studentId: string | null): Promise<unknown[]> {
    const query = supabase
      .from('whiteboards')
      .select('lines')
      .eq('class_id', classId);

    const { data, error } = studentId
      ? await query.eq('student_id', studentId).single()
      : await query.is('student_id', null).single();

    if (error || !data) return [];
    return (data.lines as unknown[]) ?? [];
  },

  async saveWhiteboard(classId: string, studentId: string | null, lines: unknown[]): Promise<void> {
    const { error } = await supabase
      .from('whiteboards')
      .upsert({
        class_id: classId,
        student_id: studentId,
        lines,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('[db] Failed to save whiteboard:', error.message);
      throw new Error(`Failed to save whiteboard: ${error.message}`);
    }
  },

  // --- ACTIVITY FEEDS ---
  async fetchActivityLogs(classId: string, limit = 100): Promise<ClassActivityLog[]> {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .eq('class_id', classId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[db] Failed to fetch activity logs:', error.message);
      return [];
    }

    return (data ?? []).map(row => ({
      id: row.id,
      type: row.type as ClassActivityLog['type'],
      message: row.message,
      timestamp: row.timestamp,
    }));
  },

  async addActivityLog(classId: string, log: ClassActivityLog): Promise<void> {
    const { error } = await supabase
      .from('activity_logs')
      .insert({
        class_id: classId,
        message: log.message,
        type: log.type,
      });

    if (error) {
      console.error('[db] Failed to add activity log:', error.message);
      // Non-critical: log failure shouldn't crash the app, but still surface it
    }
  },
};
