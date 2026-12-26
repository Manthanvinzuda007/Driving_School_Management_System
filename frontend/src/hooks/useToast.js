import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(autoHideMs = 4200) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const show = useCallback(
    (message, tone = 'success') => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      setToast({ message, tone });
      if (autoHideMs > 0) {
        timerRef.current = window.setTimeout(() => {
          setToast(null);
          timerRef.current = null;
        }, autoHideMs);
      }
    },
    [autoHideMs],
  );

  useEffect(
    () => () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    },
    [],
  );

  return { toast, show, dismiss };
}
