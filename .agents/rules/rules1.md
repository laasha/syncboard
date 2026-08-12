---
trigger: always_on
---

# PROJECT STACK & ARCHITECTURE RULES
- Stack: Vite + React + TypeScript + Supabase + Vercel.
- Styling: Tailwind CSS (strictly functional, avoid external/custom CSS files unless necessary).
- Data Fetching: Use Supabase JS client. Isolate API calls into custom hooks or dedicated utility files. Do not mix complex DB logic directly inside UI components.
- State Management: Prefer React standard hooks (useState, useReducer, useContext).
- Typing: Strict TypeScript. Never use `any`. Always create clear Interfaces/Types for Supabase database rows and component props.