import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ text = 'Loading...', size = 'md' }) {
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 text-neutral-500 dark:text-neutral-400">
      <Loader2 className={`animate-spin ${sizeMap[size] || sizeMap.md} text-[#111111] dark:text-white`} />
      {text && <p className="mt-2 text-xs font-medium">{text}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 p-8 text-center bg-white/50 dark:bg-neutral-900/40">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 mb-3">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h4 className="text-sm font-bold text-[#111111] dark:text-white">{title}</h4>
      {description && (
        <p className="mt-1 text-xs text-[#737373] dark:text-neutral-400 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
