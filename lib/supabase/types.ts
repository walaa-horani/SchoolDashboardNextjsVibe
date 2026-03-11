// ============================================================
// lib/supabase/types.ts
// TypeScript types that mirror the Supabase database schema.
// Keep this file in sync with supabase/migrations/001_schema.sql
// ============================================================

export type UserRole = 'admin' | 'teacher' | 'student'

// ----------------------------------------------------------------
// Row types (what SELECT queries return)
// ----------------------------------------------------------------

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Classroom {
  id: string
  name: string
  teacher_id: string
  created_at: string
  updated_at: string
}

export interface Student {
  id: string
  profile_id: string
  full_name: string
  email: string
  classroom_id: string
  created_at: string
  updated_at: string
}

export interface Teacher {
  id: string
  profile_id: string
  full_name: string
  email: string
  department: string | null
  bio: string | null
  created_at: string
  updated_at: string
}

export interface Lesson {
  id: string
  title: string
  description: string | null
  classroom_id: string
  scheduled_at: string
  created_at: string
  updated_at: string
}

export interface Grade {
  id: string
  student_id: string
  lesson_id: string
  score: number
  created_at: string
  updated_at: string
}

export interface AnalyticsRow {
  classroom_id: string
  classroom_name: string
  teacher_id: string
  teacher_name: string
  student_count: number
  grade_count: number
  avg_score: number | null
  max_score: number | null
  min_score: number | null
}

// ----------------------------------------------------------------
// Insert types (what you send when creating new rows)
// ----------------------------------------------------------------

export interface ProfileInsert {
  id: string           // must match auth.uid()
  full_name?: string
  email?: string
  role?: UserRole
  avatar_url?: string | null
}

export interface ClassroomInsert {
  name: string
  teacher_id: string
}

export interface StudentInsert {
  profile_id: string
  classroom_id: string
}

export interface TeacherInsert {
  profile_id: string
  department?: string | null
  bio?: string | null
}

export interface LessonInsert {
  title: string
  description?: string | null
  classroom_id: string
  scheduled_at: string
}

export interface GradeInsert {
  student_id: string
  lesson_id: string
  score: number
}

// ----------------------------------------------------------------
// Update types (partial — omit read-only fields)
// ----------------------------------------------------------------

export type ProfileUpdate   = Partial<Omit<ProfileInsert,   'id'>>
export type ClassroomUpdate = Partial<ClassroomInsert>
export type TeacherUpdate   = Partial<Omit<TeacherInsert, 'profile_id'>>
export type LessonUpdate    = Partial<LessonInsert>
export type GradeUpdate     = Pick<GradeInsert, 'score'>

// ----------------------------------------------------------------
// Full Database interface (used by createClient generics)
// This tells Supabase SDK the exact shape of every table.
// ----------------------------------------------------------------

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row:    Profile
        Insert: ProfileInsert
        Update: ProfileUpdate
      }
      classrooms: {
        Row:    Classroom
        Insert: ClassroomInsert
        Update: ClassroomUpdate
      }
      teachers: {
        Row:    Teacher
        Insert: TeacherInsert
        Update: TeacherUpdate
      }
      students: {
        Row:    Student
        Insert: StudentInsert
        Update: Record<string, never>   // admin-managed; no partial updates
      }
      lessons: {
        Row:    Lesson
        Insert: LessonInsert
        Update: LessonUpdate
      }
      grades: {
        Row:    Grade
        Insert: GradeInsert
        Update: GradeUpdate
      }
    }
    Views: {
      analytics: {
        Row: AnalyticsRow
      }
    }
    Functions: {
      get_user_role: {
        Args: Record<string, never>
        Returns: UserRole
      }
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      is_teacher: {
        Args: Record<string, never>
        Returns: boolean
      }
      get_my_classroom_id: {
        Args: Record<string, never>
        Returns: string
      }
      get_my_student_id: {
        Args: Record<string, never>
        Returns: string
      }
      set_user_role: {
        Args: { target_user_id: string; new_role: UserRole }
        Returns: void
      }
    }
    Enums: {
      user_role: UserRole
    }
  }
}
