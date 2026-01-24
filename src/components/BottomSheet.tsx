import { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function BottomSheet({ isOpen, onClose, title, children, className }: BottomSheetProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className={cn(
        'bottom-sheet animate-slide-up p-6 max-h-[85vh] overflow-y-auto',
        className
      )}>
        {/* Handle */}
        <div className="absolute top-3 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-muted rounded-full" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4 pt-2">
          {title ? (
            <h2 className="text-xl font-bold text-foreground">{title}</h2>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {children}
      </div>
    </>
  );
}
