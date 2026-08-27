import ArchivePrewarmCard from '@/components/ArchivePrewarmCard';
import CatalogManifests from '@/components/CatalogManifests';

export default function ArchivePage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-bold mb-1">Archive</h1>
        <p className="text-sm text-muted">
          Cache control and manifest links for the Stremio addon backing this library.
        </p>
      </div>

      <section>
        <h2 className="font-display text-lg font-bold mb-3">Cache</h2>
        <ArchivePrewarmCard defaultExpanded />
      </section>

      <section>
        <h2 className="font-display text-lg font-bold mb-3">Manifests</h2>
        <CatalogManifests />
      </section>
    </div>
  );
}
