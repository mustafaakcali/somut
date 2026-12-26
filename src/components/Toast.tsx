import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg bg-[#111315] text-white shadow-lg border border-white/10 max-w-md animate-caption-in"
    >
      {toast.type === "success" ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
      ) : (
        <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
      )}
      <p className="text-sm leading-snug">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Bildirimi kapat"
        className="ml-1 text-white/60 hover:text-white transition-colors shrink-0 p-0.5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
