"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native <dialog>: focus trap, Esc to close and backdrop click handled by the browser and us. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90dvh] overflow-y-auto border border-gold-lo/70 bg-panel p-0 text-ink shadow-2xl backdrop:bg-abyss/80 backdrop:backdrop-blur-sm`}
    >
      {open && (
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-abyss/70 text-xl text-mute hover:text-gold-hi"
          >
            ×
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
