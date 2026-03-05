import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';

type ButtonProps = Parameters<typeof Button>[0];

export function FeedbackButton({
  defaultText,
  successText,
  onClick,
  resetDelay = 2000,
  ...buttonProps
}: {
  defaultText: ReactNode;
  successText: ReactNode;
  resetDelay?: number;
} & ButtonProps) {
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isSuccess) {
      const timer = setTimeout(() => {
        setIsSuccess(false);
      }, resetDelay);

      return () => clearTimeout(timer);
    }
  }, [isSuccess, resetDelay]);

  const handleClick: ButtonProps['onClick'] = async (e) => {
    if (isSuccess) return; // Prevent clicking while in success state

    try {
      await onClick?.(e);
      setIsSuccess(true);
    } catch (error) {
      console.error('Button action failed:', error);
    }
  };

  return (
    <Button onClick={handleClick} disabled={isSuccess} {...buttonProps}>
      {isSuccess ? (
        <>
          <Check className="w-3.5 h-3.5 mr-1.5 text-success" />
          {successText}
        </>
      ) : (
        defaultText
      )}
    </Button>
  );
}
