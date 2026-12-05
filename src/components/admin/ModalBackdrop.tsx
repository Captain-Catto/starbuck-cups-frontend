"use client";

import { exitWithGhost } from "@/lib/motion";

interface ModalBackdropProps {
  children: React.ReactNode;
  className?: string;
}

export function ModalBackdrop({ children, className = "" }: ModalBackdropProps) {
  return (
    <div
      ref={exitWithGhost}
      className={`motion-backdrop fixed inset-0 bg-zinc-950/60 flex items-center justify-center z-50 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
