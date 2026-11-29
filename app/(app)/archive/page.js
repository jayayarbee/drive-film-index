import Reconciliation from '@/components/Reconciliation';
import ArchivePrewarmCard from '@/components/ArchivePrewarmCard';
import CatalogManifests from '@/components/CatalogManifests';

export default function ArchivePage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-bold mb-1">Archive</h1>
        <p className="text-sm text-muted">
          Synchronisation, cache budget and addon configuration.
        </p>
      </div>

      <section>
        <h2 className="font-display text-lg font-bold mb-3">Catalogue manager</h2>
        <ArchivePrewarmCard defaultExpanded />
      </section>

      <Reconciliation />
      <section>
        <h2 className="font-display text-lg font-bold mb-3">Manifests</h2>
        <CatalogManifests />
      </section>
    </div>
  );
}
