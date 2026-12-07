import React, { useEffect, useState } from 'react';

interface InitiativeFieldProps {
  value: number;
  onCommit: (next: number) => void;
  ariaLabel: string;
  className?: string;
  title?: string;
}

export const InitiativeField: React.FC<InitiativeFieldProps> = ({
  value,
  onCommit,
  ariaLabel,
  className = '',
  title = 'Initiative direkt eingeben (Enter oder Fokus verlassen übernimmt)',
}) => {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === '' || trimmed === '-') {
      setDraft(String(value));
      return;
    }
    const parsed = parseInt(trimmed, 10);
    if (Number.isFinite(parsed)) {
      setDraft(String(parsed));
      if (parsed !== value) {
        onCommit(parsed);
      }
    } else {
      setDraft(String(value));
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      title={title}
      value={draft}
      onClick={(e) => e.stopPropagation()}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^0-9-]/g, '');
        setDraft(cleaned);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(String(value));
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
};
