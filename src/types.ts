// =============================================================================
// Supabase Database Types — matches supabase_schema.sql
// In production, regenerate with: npx supabase gen types typescript --project-id <ref> > src/types.ts
// =============================================================================

export type StudentStatus = 'online' | 'offline' | 'idle' | 'need_help';
export type PlanTier = 'free' | 'pro' | 'school_license';
export type ActivityLogType =
  | 'help'
  | 'resolved'
  | 'quiz_submit'
  | 'status_change'
  | 'progress_update'
  | 'system'
  | 'student_join'
  | 'presentation_start'
  | 'presentation_stop';

// Supabase Database schema — enables typed .from('table') inference
export interface Database {
  public: {
    Tables: {
      teachers: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          school_name: string | null;
          plan_tier: PlanTier;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          school_name?: string | null;
          plan_tier?: PlanTier;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          school_name?: string | null;
          plan_tier?: PlanTier;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          teacher_id: string;
          class_code: string;
          name: string;
          is_active: boolean;
          whiteboard_background: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          class_code: string;
          name: string;
          is_active?: boolean;
          whiteboard_background?: string | null;
          created_at?: string;
        };
        Update: {
          teacher_id?: string;
          class_code?: string;
          name?: string;
          is_active?: boolean;
          whiteboard_background?: string | null;
        };
        Relationships: [];
      };
      students: {
        Row: {
          id: string;
          class_id: string;
          name: string;
          status: StudentStatus;
          progress: number;
          last_active: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          name: string;
          status?: StudentStatus;
          progress?: number;
          last_active?: string;
        };
        Update: {
          class_id?: string;
          name?: string;
          status?: StudentStatus;
          progress?: number;
          last_active?: string;
        };
        Relationships: [];
      };
      student_sessions: {
        Row: {
          id: string;
          anon_user_id: string;
          student_id: string;
          class_id: string;
          joined_at: string;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          anon_user_id: string;
          student_id: string;
          class_id: string;
          joined_at?: string;
          is_active?: boolean;
        };
        Update: {
          anon_user_id?: string;
          student_id?: string;
          class_id?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      quizzes: {
        Row: {
          id: string;
          class_id: string;
          title: string;
          questions: QuizQuestion[];
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          title: string;
          questions: QuizQuestion[];
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          class_id?: string;
          title?: string;
          questions?: QuizQuestion[];
          is_active?: boolean;
        };
        Relationships: [];
      };
      whiteboards: {
        Row: {
          id: string;
          class_id: string;
          student_id: string | null;
          lines: unknown[];
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          student_id?: string | null;
          lines?: unknown[];
          updated_at?: string;
        };
        Update: {
          class_id?: string;
          student_id?: string | null;
          lines?: unknown[];
        };
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          class_id: string;
          message: string;
          type: string;
          timestamp: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          message: string;
          type?: string;
          timestamp?: string;
        };
        Update: {
          class_id?: string;
          message?: string;
          type?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}

// =============================================================================
// Application-Level Domain Types — used across components
// =============================================================================

/**
 * Student as rendered in the teacher dashboard.
 * Extends the DB row with client-only fields (canvas data, chat, quiz answers).
 * `status` uses 'online' to match the DB schema (not 'active').
 */
export interface Student {
  id: string;
  name: string;
  status: StudentStatus;
  progress: number;
  drawingType: number;
  isLocked: boolean;
  quizAnswers?: Record<string, string>;
  studentCanvasData?: string | null;
  teacherCorrectionData?: string | null;
  chatHistory?: { sender: 'teacher' | 'student'; text: string; time: string }[];
}

export interface ClassState {
  currentTaskIndex: number;
  globalLock: boolean;
  spotlightStudentId: string | null;
  presentingStudentId: string | null;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
}

export interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  isActive: boolean;
}

export interface ClassActivityLog {
  id: string;
  studentId?: string;
  studentName?: string;
  type: ActivityLogType;
  message: string;
  timestamp: string;
}
