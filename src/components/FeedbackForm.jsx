// FeedbackForm — the Settings "Give feedback" detail page. A textarea + submit that
// writes one row to the feedback table (via feedbackRepo). Validation rule lives in
// the pure validateFeedback helper so it's shared/tested; this component is just UI
// state (idle | sending | sent | error).

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { validateFeedback, FEEDBACK_MAX } from '@/lib/feedback';
import { submitFeedback } from '@/lib/feedbackRepo';

export function FeedbackForm() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('idle');

  const valid = validateFeedback(text).ok;

  const onSubmit = async () => {
    const check = validateFeedback(text);
    if (!check.ok || status === 'sending') return;
    setStatus('sending');
    try {
      await submitFeedback(check.value);
      setText('');
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'sent') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="inline-flex items-center gap-2 text-sm text-foreground">
          <Check className="size-4 text-accent" /> Thanks — your feedback was sent.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setStatus('idle')}>
          Send more
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        Found a bug or have an idea? Send it straight to the developer.
      </p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (status === 'error') setStatus('idle');
        }}
        rows={5}
        maxLength={FEEDBACK_MAX}
        placeholder="What's working, what's not, what you'd love to see…"
        className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {text.trim().length}/{FEEDBACK_MAX}
        </span>
        <Button type="button" size="sm" disabled={!valid || status === 'sending'} onClick={onSubmit}>
          {status === 'sending' ? 'Sending…' : 'Send feedback'}
        </Button>
      </div>
      {status === 'error' && (
        <p className="text-xs text-destructive">
          Couldn’t send — check your connection and try again.
        </p>
      )}
    </div>
  );
}
