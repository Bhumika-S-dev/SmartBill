import React, { useState } from 'react';
import { Package } from 'lucide-react';

export default function ProductImage({ src, alt, className = 'h-24 w-full', iconSize = 'h-6 w-6' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-lg bg-gradient-to-br from-neutral-100 to-neutral-200 dark:from-neutral-800 dark:to-neutral-900 border border-neutral-200/70 dark:border-neutral-700/60 text-neutral-400 dark:text-neutral-500`}
      >
        <Package className={iconSize} />
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/50`}>
      <img
        src={src}
        alt={alt || 'Product'}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
