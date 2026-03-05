import { useEffect, useState } from 'react';
import { useActions } from '@/hooks/use-action-state.ts';

export function useActionCode(actionId?: string) {
  const readCode = useActions((s) => s.readCode);
  const writeCode = useActions((s) => s.writeCode);
  const [code, setCode] = useState('');
  useEffect(() => {
    let canceled = false;
    if (actionId) {
      readCode(actionId).then((data) => {
        if (!canceled) setCode(data);
      });
    } else {
      setCode('');
    }
    return () => {
      canceled = true;
    };
  }, [actionId]);
  return {
    code,
    setCode: (newValue: string | ((oldValue: string) => string)) => {
      if (!actionId) {
        return;
      }
      if (typeof newValue === 'function') {
        const newCode = newValue(code);
        setCode(newCode);
        void writeCode(actionId, newCode);
      } else {
        setCode(newValue);
        void writeCode(actionId, newValue);
      }
    },
  };
}
