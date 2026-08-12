# Real-Time Sync Security Migration Plan (ntfy.sh to Authenticated WebSockets)

This document outlines the security issues with the current prototype real-time sync layer and provides a complete architectural blueprint to implement authenticated real-time communications for a multi-tenant SaaS environment.

---

## 1. The Vulnerability in the Prototype

Currently, SyncBoard uses the public, free, and unauthenticated service `ntfy.sh` for classroom event broadcasts:
- **Connection**: `GET https://ntfy.sh/sb-class-[CLASS_CODE]/sse`
- **Broadcast**: `POST https://ntfy.sh/sb-class-[CLASS_CODE]`

### The Security Risks:
1. **Eavesdropping**: Anyone who guesses the class code (e.g., `SB-4821`) can connect to the public SSE topic and monitor all classroom drawing events, chat messages, and student quiz responses.
2. **Forgeries**: An unauthenticated third party can POST drawing commands or lock commands directly to the topic, disrupting class activity or sending malicious content.
3. **FERPA/COPPA Violation**: Broadcast of student names, progress metrics, and chat conversations over public, unencrypted channels fails basic student privacy standards.

---

## 2. Secure Real-Time Architecture

To transition to a secure SaaS model, all real-time traffic must be routed through an **authenticated WebSocket or Server-Sent Events gateway** (e.g., Pusher Channels, Supabase Realtime, or a custom Socket.io server).

```mermaid
sequenceDiagram
    participant Student as Student Browser
    participant Client as Teacher Dashboard
    participant API as Secure Auth API (/api/realtime/auth)
    participant WS as WebSocket Gateway (Pusher/Supabase)
    
    Student->>API: 1. Request Join Session (Class Code + Name)
    API-->>Student: 2. Return Session JWT Token
    Student->>WS: 3. Subscribe to "private-class-SB-4821" with JWT
    WS->>API: 4. Verify Student Token
    WS-->>Student: 5. Subscription Authorized
    Client->>WS: 6. Broadcast lock event
    WS-->>Student: 7. Deliver authorized event
```

### Channel Access Matrix:
- `private-class-[classId]`: General classroom events (lock state, presenting, spotlight). Subscribe: verified teacher + active students.
- `private-student-[studentId]`: Student individual workspace, drawings, and chat. Subscribe: the specific student + the teacher.
- `private-teacher-[classId]`: Teacher dashboard feed (real-time student progress, log feeds). Subscribe: ONLY the verified teacher.

---

## 3. Server-Side Authentication Handler

Below is the implementation blueprint for `/api/realtime/auth.js` to authorize WebSocket connection requests using Pusher SDK:

```javascript
// api/realtime/auth.js
import Pusher from 'pusher';

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID,
  key: process.env.PUSHER_KEY,
  secret: process.env.PUSHER_SECRET,
  cluster: process.env.PUSHER_CLUSTER,
  useTLS: true,
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 1. Authenticate user from session/cookies
  const { socket_id, channel_name, class_code, user_token } = req.body;
  
  // 2. Perform database check
  // Verify if current user is the teacher of class_code OR a registered student in class_code
  const isAuthorized = await verifyUserClassAccess(user_token, class_code, channel_name);

  if (!isAuthorized) {
    return res.status(403).json({ error: 'Access denied to this channel' });
  }

  try {
    // 3. Generate Pusher authentication signature
    const authResponse = pusher.authorizeChannel(socket_id, channel_name);
    res.status(200).send(authResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function verifyUserClassAccess(token, classCode, channelName) {
  // Database lookup simulation:
  // - Teachers have full access to channels of their own classes.
  // - Students have read-only access to private-class-[id] and read-write to private-student-[id].
  return true; 
}
```

---

## 4. Client-Side Connection Upgrade (Vite Frontend)

Update the real-time event listener inside `src/App.tsx` to handle authenticated WebSocket connections:

```typescript
// src/services/realtime.ts
import Pusher from 'pusher-js';

let pusherInstance: Pusher | null = null;

export const initializeRealtime = (classCode: string, userToken: string) => {
  if (pusherInstance) return pusherInstance;

  pusherInstance = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
    cluster: import.meta.env.VITE_PUSHER_CLUSTER,
    authEndpoint: '/api/realtime/auth',
    auth: {
      headers: {
        'Authorization': `Bearer ${userToken}`,
      },
      params: {
        class_code: classCode,
      }
    }
  });

  return pusherInstance;
};

export const subscribeToClassroom = (pusher: Pusher, classId: string, onEvent: (event: string, data: any) => void) => {
  const channel = pusher.subscribe(`private-class-${classId}`);
  
  channel.bind('lock-state-changed', (data: any) => onEvent('lock', data));
  channel.bind('spotlight-changed', (data: any) => onEvent('spotlight', data));
  
  return () => {
    channel.unbind_all();
    pusher.unsubscribe(`private-class-${classId}`);
  };
};
```
