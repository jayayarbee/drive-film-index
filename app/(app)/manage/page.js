import { getAccounts, getFilms, getSeriesWithEpisodes } from '@/lib/data';
import ManageClient from '@/components/ManageClient';

export default async function ManagePage() {
  const [accounts, films, series] = await Promise.all([
    getAccounts(),
    getFilms(),
    getSeriesWithEpisodes(),
  ]);
  return (
    <ManageClient initialAccounts={accounts} initialFilms={films} initialSeries={series} />
  );
}
