import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet';
  icon?: ReactNode;
}

export function Button({ variant = 'secondary', icon, className = '', children, ...props }: ButtonProps) {
  const styles = variant === 'primary' ? 'btn-primary' : variant === 'quiet' ? 'btn-quiet' : 'btn-secondary';
  return <button className={`${styles} ${className}`} {...props}>{icon}{children}</button>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[30px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`surface rounded-2xl ${className}`}>{children}</section>;
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-[#0d0f12] text-[#9da2ab]">{icon}</div>
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-xs leading-5 text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return <p className="mt-2 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/[.07] px-3 py-2.5 text-xs leading-5 text-red-200" role="alert">{children}</p>;
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-white/[.06] ${className}`} aria-hidden="true" />;
}
