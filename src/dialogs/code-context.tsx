import { createContext, type ReactNode, useContext } from 'react';

interface CodeContextType {
  code: string;
  setCode: (code: string | ((code: string) => string)) => void;
}

const CodeContext = createContext<CodeContextType | null>(null);

export function CodeContextProvider({
  code,
  setCode,
  children,
}: CodeContextType & { children: ReactNode }) {
  return (
    <CodeContext.Provider value={{ code, setCode }}>
      {children}
    </CodeContext.Provider>
  );
}

export function useCodeContext() {
  const ctx = useContext(CodeContext);
  if (!ctx)
    throw new Error('useCodeContext must be used within a CodeContextProvider');
  return ctx;
}
