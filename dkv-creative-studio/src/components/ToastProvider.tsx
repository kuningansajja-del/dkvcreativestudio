import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CircleCheck, CircleX, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; message: string; kind: ToastKind }
interface ToastContextValue { notify: (message: string, kind?: ToastKind) => void }
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), []);
  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setItems((current) => [...current.slice(-3), { id, message, kind }]);
    window.setTimeout(() => remove(id), 4200);
  }, [remove]);
  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite" aria-atomic="false">
        {items.map((item) => {
          const Icon = item.kind === 'success' ? CircleCheck : item.kind === 'error' ? CircleX : Info;
          const tone = item.kind === 'success' ? 'text-mint' : item.kind === 'error' ? 'text-red-300' : 'text-blue-300';
          return (
            <div key={item.id} className="animate-enter flex items-start gap-3 rounded-2xl border border-line bg-[#17191d] px-4 py-3 shadow-panel">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} aria-hidden="true" />
              <p className="flex-1 text-sm leading-5 text-[#e7e8eb]">{item.message}</p>
              <button className="rounded p-0.5 text-[#858a93] hover:text-white" onClick={() => remove(item.id)} aria-label="Tutup notifikasi"><X size={15} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast harus dipakai di dalam ToastProvider.');
  return value;
}
