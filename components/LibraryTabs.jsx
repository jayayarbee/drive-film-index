import Link from 'next/link';

export default function LibraryTabs({ current }) {
  return (
    <nav aria-label="Library sections" className="mb-3 inline-flex gap-1 rounded-lg border border-border bg-bg2 p-1">
      {['Films', 'Series'].map((label) => (
        <Link
          key={label}
          href={`/${label.toLowerCase()}`}
          aria-current={current === label ? 'page' : undefined}
          className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-muted hover:text-text aria-[current=page]:bg-bg3 aria-[current=page]:text-text aria-[current=page]:font-medium"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
