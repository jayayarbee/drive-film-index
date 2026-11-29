import Navbar from '@/components/Navbar';
import ThemeControl from '@/components/ThemeControl';
import GlobalSearchLink from '@/components/GlobalSearchLink';

export default function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="app-content">
        <header className="desktop-header">
          <ThemeControl />
          <GlobalSearchLink />
        </header>
        {children}
      </main>
    </>
  );
}
