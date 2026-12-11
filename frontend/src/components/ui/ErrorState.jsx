import { AlertTriangle } from 'lucide-react';
import Button from './Button';

/** Shown when a request fails. Says what happened and offers a retry. */
export default function ErrorState({ title = 'This page could not load', message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4 rounded-[14px] border border-stop/40 bg-stop/5 px-6 py-10">
      <AlertTriangle className="text-stop" aria-hidden="true" />
      <div>
        <h3 className="text-3xl">{title}</h3>
        {message && <p className="mt-2 max-w-lg text-smoke">{message}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
