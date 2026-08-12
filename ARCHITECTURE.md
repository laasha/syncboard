# SyncBoard Dashboard — Architecture

## Core Purpose

SyncBoard is a real-time classroom management SaaS for teachers. Teachers create class sessions, monitor student progress on shared whiteboards, run quizzes, and interact via an AI assistant. Students join via class codes and work on digital worksheets visible to the teacher in real time.

**Stack**: Vite 6 · React 19 · TypeScript 5.8 · Tailwind CSS 4 · Supabase v2 (Auth + Postgres + Realtime) · Vercel (static + serverless API routes) · Motion (Framer Motion) · Lucide Icons · Google Genai SDK

---

## Database Schema

Six tables with full RLS. See [`supabase_schema.sql`](supabase_schema.sql) for DDL.

| Table | Owner FK | Purpose |
|---|---|---|
| `teachers` | `auth.users.id` | Educator accounts (free/pro/school_license) |
| `classes` | `teachers.id` | Sessions with unique `class_code` (e.g. `SB-4821`) |
| `students` | `classes.id` | Virtual students with status/progress tracking |
| `quizzes` | `classes.id` | JSONB question sets, toggleable `is_active` |
| `whiteboards` | `classes.id` + `students.id` | Drawing data (lines JSONB), `student_id=NULL` → teacher board |
| `activity_logs` | `classes.id` | Real-time action feed (help requests, quiz submissions, etc.) |

**Key constraints**:
- Student `status` ∈ `{online, offline, idle, need_help}`
- Student `progress` ∈ `[0, 100]`
- Teacher `plan_tier` ∈ `{free, pro, school_license}`
- `on_auth_user_created` trigger auto-provisions teacher profile

---

## Directory Structure (Target)

The 59KB `App.tsx` monolith must be decomposed into feature modules. Each feature owns its routes, components, hooks, and types.

```
src/
├── main.tsx                         # React root mount + router provider
├── index.css                        # Tailwind entry + CSS custom properties (theme tokens)
├── types.ts                         # Generated Supabase Database types + shared domain types
├── mockData.ts                      # Dev-mode seed data
│
├── lib/
│   ├── supabase.ts                  # createClient<Database>(...) singleton
│   └── constants.ts                 # App-wide constants (class code regex, limits, etc.)
│
├── features/
│   ├── auth/
│   │   ├── AuthGate.tsx             # Supabase Auth check → redirect to login or dashboard
│   │   ├── LoginForm.tsx            # Teacher email/password login
│   │   ├── useAuth.ts              # Auth state hook (session, user, signOut)
│   │   └── AuthContext.tsx          # React context providing auth state app-wide
│   │
│   ├── teacher-dashboard/
│   │   ├── TeacherDashboard.tsx     # Route-level layout: sidebar + content area
│   │   ├── ClassSelection.tsx       # List/create classes
│   │   ├── ActiveSession.tsx        # Orchestrator: student grid + whiteboard + quiz + feed
│   │   ├── StudentGrid.tsx          # Grid of StudentThumb cards
│   │   ├── useClassSession.ts      # Hook: class state, students[], realtime subscriptions
│   │   └── useRealtimeStudents.ts  # Hook: Supabase Realtime channel for student updates
│   │
│   ├── student-board/
│   │   ├── StudentJoin.tsx          # Class code entry → anonymous sign-in
│   │   ├── StudentWorkspace.tsx     # Student-facing whiteboard + quiz interface
│   │   ├── useStudentSession.ts    # Hook: student identity, class membership, session token
│   │   └── StudentContext.tsx       # React context for student session state
│   │
│   └── quiz-engine/
│       ├── QuizBuilder.tsx          # Teacher: create/edit quiz
│       ├── QuizRunner.tsx           # Student: take active quiz
│       ├── QuizResults.tsx          # Teacher: view aggregated quiz results
│       └── useQuiz.ts              # Hook: quiz CRUD + realtime active quiz state
│
├── components/                      # Shared, feature-agnostic UI components
│   ├── TeacherBoard.tsx             # Whiteboard canvas + corrections overlay
│   ├── StudentThumb.tsx             # Student card with status/progress indicators
│   ├── ActivityFeed.tsx             # Real-time activity log panel
│   ├── AIAssistantPanel.tsx         # Gemini AI chat integration
│   └── StudentSimulator.tsx         # Dev tool: simulates student behaviors
│
├── services/
│   ├── db.ts                        # Supabase query functions (typed via Database)
│   ├── ai.ts                        # Gemini AI proxy calls via Vercel serverless
│   └── realtime.ts                  # Supabase Realtime channel helpers
│
├── hooks/                           # Shared custom hooks
│   └── useToast.ts                  # Toast notification state
│
└── utils/                           # Pure utility functions
    ├── classCode.ts                 # Generate/validate class codes
    └── formatters.ts                # Date, progress, status display helpers

api/                                 # Vercel serverless functions (outside src/)
├── gemini.ts                        # AI proxy endpoint
└── health.ts                        # Health check

assets/                              # Static assets (images, fonts)
```

### Migration Strategy

1. **Phase 1**: Extract `lib/supabase.ts` with typed client. Generate `Database` types via `supabase gen types typescript`.
2. **Phase 2**: Extract `features/auth/` — pull auth logic out of `App.tsx` into `AuthGate`, `useAuth`, `AuthContext`.
3. **Phase 3**: Extract `features/teacher-dashboard/` — move class selection, active session, and student grid rendering.
4. **Phase 4**: Extract `features/student-board/` — implement anonymous sign-in flow and student workspace.
5. **Phase 5**: Extract `features/quiz-engine/` — separate quiz builder, runner, and results views.
6. **Phase 6**: Introduce `react-router-dom` with route-level code splitting via `React.lazy`.

---

## Routing Structure

Currently a single-page app with no client-side router. Views are managed via conditional rendering within `App.tsx`:

| View State | Description |
|---|---|
| Auth gate | Supabase Auth check → redirect to login or dashboard |
| Class selection | List/create classes |
| Active session | Teacher dashboard with whiteboard, student grid, quiz panel, activity feed |
| Student view | Student-facing whiteboard and quiz interface (joined via class code) |

**Future**: Introduce `react-router-dom` when splitting the monolith (Phase 6).

---

## State Management Rules

1. **React-only**: `useState` + `useReducer` + `useContext`. No external state libraries.
2. **Single source of truth**: Route-level components own domain state (`students[]`, `classState`, `activeQuiz`). Children receive props + callbacks.
3. **Realtime sync**: Supabase Realtime channels for `students`, `whiteboards`, `activity_logs`. Local state updated via channel `on('*')` handlers.
4. **Optimistic updates**: UI updates immediately on user action; Supabase write follows asynchronously. Rollback on error.
5. **No derived state duplication**: Computed values (e.g., online count, average progress) are derived in render, not stored.
6. **Context boundaries**: Auth context is global. Class session context is scoped to the active session route. Student context is scoped to the student workspace route.

---

## Data Flow

```
[Supabase Realtime]
        │
        ▼
  Route Component (state owner)
   ┌────┴────┐
   │         │
   ▼         ▼
Components  services/db.ts
(render)    (mutations)
```

---

## Supabase Client Setup (v2 Typed)

```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types';

export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

**Rules**:
- NEVER use generic type arguments on queries: ~~`supabase.from<Student>('students')`~~
- The `Database` generic on `createClient` enables automatic row type inference on `.from('table_name')`.
- Generate types: `npx supabase gen types typescript --project-id <ref> > src/types.ts`

---

## Key Technical Decisions

| Decision | Rationale |
|---|---|
| Monolith `App.tsx` (59KB) | Rapid prototype. Must decompose into feature modules (see Directory Structure). |
| Tailwind v4 via `@tailwindcss/vite` | Zero-config CSS, no `tailwind.config` file needed. Theme via CSS custom properties. |
| JSONB for quiz questions & whiteboard lines | Flexible schema for nested data; avoid join-heavy normalization. |
| Gemini AI via `@google/genai` | Server-side API key; client calls Vercel serverless proxy. |
| `motion` for animations | Student card transitions, panel reveals, micro-interactions. |
| Supabase RLS over application-level auth checks | Defense-in-depth; DB enforces tenant isolation regardless of client bugs. |
| Feature-based directory structure | Enables parallel development, lazy loading per route, and clear ownership. |

---

## Security Notes

### Critical: Student RLS Overhaul

**Current state**: Student-facing RLS policies use `USING (TRUE)` — any anonymous user can read/write all student rows. This is a **P0 security hole**.

**Target architecture**: Replace `USING (TRUE)` with Supabase Anonymous Sign-ins + `class_code` active session validation.

#### Implementation Plan

1. **Enable Supabase Anonymous Sign-ins** in project dashboard (Authentication → Settings → Allow anonymous sign-ins).

2. **Add `student_sessions` table** to track active anonymous sessions:
   ```sql
   CREATE TABLE public.student_sessions (
     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
     anon_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
     student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
     class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE NOT NULL,
     joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
     is_active BOOLEAN DEFAULT TRUE NOT NULL,
     UNIQUE (anon_user_id, student_id)
   );
   ALTER TABLE public.student_sessions ENABLE ROW LEVEL SECURITY;
   ```

3. **Student join flow**:
   - Student enters `class_code` → client calls `supabase.auth.signInAnonymously()`.
   - Client creates a `student` row and a `student_sessions` row linking `auth.uid()` → `student.id` → `class.id`.
   - The anonymous `auth.uid()` is now the session token.

4. **Replace RLS policies** — example for `students` table:
   ```sql
   -- Students can only access rows in their active session's class
   CREATE POLICY "Students can access own class"
     ON public.students FOR ALL
     USING (
       EXISTS (
         SELECT 1 FROM public.student_sessions ss
         JOIN public.classes c ON c.id = ss.class_id
         WHERE ss.anon_user_id = auth.uid()
           AND ss.class_id = students.class_id
           AND ss.is_active = TRUE
           AND c.is_active = TRUE
       )
     );
   ```

5. **Apply same pattern** to `quizzes`, `whiteboards`, `activity_logs` — always join through `student_sessions` to validate the anonymous user has an active session in the target class.

6. **Session cleanup**: When teacher ends class (`classes.is_active = FALSE`), a database trigger or Edge Function sets all related `student_sessions.is_active = FALSE`.

### Other Security Items

- [ ] API keys must never be in client bundle. Gemini key accessed via Vercel env → serverless function only.
- [ ] Supabase `anon` key is public but RLS must cover all access patterns.
- [ ] `SECURITY DEFINER` on trigger function — audit for privilege escalation.
- [ ] Rate-limit student join attempts to prevent class code brute-forcing.
- [ ] Validate `class_code` format (`/^SB-\d{4}$/`) on both client and server.
