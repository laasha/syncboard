import React, { useCallback } from 'react';
import type { ClassActivityLog } from '../../types';

/**
 * Provides activity log append helpers.
 * Accepts a `setLogs` dispatcher so it can be used from any provider context.
 */
export function useActivityLog(
  setLogs: React.Dispatch<React.SetStateAction<ClassActivityLog[]>>
) {
  const handleSendSystemNotification = useCallback(
    (message: string) => {
      const newLog: ClassActivityLog = {
        id: `log-sys-${Date.now()}`,
        type: 'system',
        message,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
      setLogs((prev) => [...prev, newLog]);
    },
    [setLogs]
  );

  const handleSendActivityLog = useCallback(
    (
      studentId: string,
      studentName: string,
      type: ClassActivityLog['type'],
      message: string
    ) => {
      const newLog: ClassActivityLog = {
        id: `log-${Date.now()}-${Math.random()}`,
        studentId,
        studentName,
        type,
        message,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
      setLogs((prev) => [...prev, newLog]);
    },
    [setLogs]
  );

  return { handleSendSystemNotification, handleSendActivityLog } as const;
}
