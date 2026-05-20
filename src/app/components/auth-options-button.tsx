import { MoreHorizontal } from 'lucide-react';

export function AuthOptionsButton() {
  return (
    <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
      <button
        type="button"
        aria-label="Auth options"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200/80 bg-white/90 text-neutral-600 shadow-sm backdrop-blur transition hover:text-[#166616] dark:border-neutral-700 dark:bg-[#1f1f20]/90 dark:text-neutral-300"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
    </div>
  );
}
