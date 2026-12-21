"use client";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Native dialogs provide focus containment, Escape dismissal and focus restoration.
export function Modal({ titleId, onClose, children }: { titleId: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} className="native-dialog" aria-labelledby={titleId} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}><section className="modal">{children}</section></dialog>;
}


