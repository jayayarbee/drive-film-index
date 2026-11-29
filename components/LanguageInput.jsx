'use client';

import { useId } from 'react';
import { LANGUAGE_NAMES } from '@/lib/tmdb-languages';

const supportedLanguages = [...new Set(Object.values(LANGUAGE_NAMES))].sort();

export default function LanguageInput({ value, onChange, className, disabled }) {
  const listId = useId();
  return (
    <>
      <input
        type="text"
        aria-label="Language"
        list={listId}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={className}
        placeholder="Malayalam"
      />
      <datalist id={listId}>
        {supportedLanguages.map((language) => <option key={language} value={language} />)}
      </datalist>
    </>
  );
}
