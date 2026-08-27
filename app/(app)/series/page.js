import { getSeriesWithEpisodes } from '@/lib/data';
import SeriesCard from '@/components/SeriesCard';

export default async function SeriesPage() {
  const series = await getSeriesWithEpisodes();

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-4">Series</h1>
      {series.length === 0 ? (
        <div className="text-center py-20 text-muted">
          <p className="mb-2">No series logged yet.</p>
          <p className="text-sm">
            Head to{' '}
            <a href="/manage" className="text-accent hover:underline">
              Manage
            </a>{' '}
            and use the &ldquo;Add Series&rdquo; tab.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {series.map((s) => (
            <SeriesCard key={s.id} series={s} />
          ))}
        </div>
      )}
    </div>
  );
}
