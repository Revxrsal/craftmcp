import * as React from 'react';
import { type ReactNode } from 'react';
import { UserOS } from '@/util/os.ts';

export default function PlatformSpecific({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return (
    <>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return null;
        if (child.type === Windows && UserOS === 'Windows') return child;
        else if (child.type === MacOS && UserOS === 'MacOS') return child;
        else if (child.type === Linux && UserOS === 'Linux') return child;
        else return fallback;
      })}
    </>
  );
}

export const Windows = ({ children }: { children: React.ReactNode }) => (
  <>{children}</>
);
export const MacOS = ({ children }: { children: React.ReactNode }) => (
  <>{children}</>
);
export const Linux = ({ children }: { children: React.ReactNode }) => (
  <>{children}</>
);
