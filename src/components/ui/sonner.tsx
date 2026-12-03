import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type ToastType = "success" | "error" | "warning" | "info" | "default";
type ToastOptions = {
  duration?: number;
  closeButton?: boolean;
  id?: string | number;
};

interface ToastItem {
  id: string;
  type: ToastType;
  title: ReactNode;
  description?: ReactNode;
  closeButton: boolean;
}

const defaultDurations: Record<ToastType, number> = {
  success: 4000,
  error: Infinity,
  warning: 6500,
  info: 5000,
  default: 4500,
};

let toasts: ToastItem[] = [];
let nextToastId = 0;
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => toasts;

const removeToast = (id: string, shouldNotify = true) => {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);

  const nextToasts = toasts.filter((item) => item.id !== id);
  if (nextToasts.length === toasts.length) return;
  toasts = nextToasts;
  if (shouldNotify) notify();
};

const createToast = (
  type: ToastType,
  title: ReactNode,
  description?: ReactNode,
  options: ToastOptions = {},
) => {
  const id = String(options.id ?? `toast-${++nextToastId}`);
  removeToast(id, false);
  toasts = [
    ...toasts,
    {
      id,
      type,
      title,
      description,
      closeButton: options.closeButton ?? true,
    },
  ];
  notify();

  const duration = options.duration ?? defaultDurations[type];
  if (Number.isFinite(duration) && duration > 0) {
    timers.set(id, setTimeout(() => removeToast(id), duration));
  }
  return id;
};

const toast = {
  success: (title: ReactNode, description?: ReactNode, options: ToastOptions = {}) =>
    createToast("success", title, description, options),
  error: (title: ReactNode, description?: ReactNode, options: ToastOptions = {}) =>
    createToast("error", title, description, options),
  warning: (title: ReactNode, description?: ReactNode, options: ToastOptions = {}) =>
    createToast("warning", title, description, options),
  info: (title: ReactNode, description?: ReactNode, options: ToastOptions = {}) =>
    createToast("info", title, description, options),
  message: (title: ReactNode, description?: ReactNode, options: ToastOptions = {}) =>
    createToast("default", title, description, options),
  dismiss: (id?: string | number) => {
    if (id !== undefined) {
      removeToast(String(id));
      return;
    }

    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
    toasts = [];
    notify();
  },
};

const toastIcons = {
  success: <CircleCheck className="h-5 w-5" aria-hidden="true" />,
  error: <CircleAlert className="h-5 w-5" aria-hidden="true" />,
  warning: <TriangleAlert className="h-5 w-5" aria-hidden="true" />,
  info: <Info className="h-5 w-5" aria-hidden="true" />,
  default: <Info className="h-5 w-5" aria-hidden="true" />,
};

export function Toaster() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex justify-end p-3 sm:p-6">
      <div
        role="region"
        aria-label="Notifications"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-sm flex-col gap-3 overflow-y-auto"
      >
        {items.map((item) => (
          <Alert
            key={item.id}
            variant={item.type}
            role={item.type === "error" ? "alert" : "status"}
            aria-live={item.type === "error" ? "assertive" : "polite"}
            className="pointer-events-auto relative rounded-xl bg-opacity-95 p-4 shadow-xl shadow-black/15 backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200"
          >
            {item.closeButton && (
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => toast.dismiss(item.id)}
                className="absolute right-2 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-md text-current/60 transition-colors hover:bg-black/5 hover:text-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {toastIcons[item.type]}
            <AlertTitle className="mb-1 pr-12 text-sm font-semibold tracking-tight">
              {item.title}
            </AlertTitle>
            {item.description && (
              <AlertDescription className="pr-12 text-sm leading-5 text-muted-foreground dark:text-slate-300">
                {item.description}
              </AlertDescription>
            )}
          </Alert>
        ))}
      </div>
    </div>,
    document.body,
  );
}

export { toast };
