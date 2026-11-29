import Navbar from '@/components/Navbar';
import ThemeControl from '@/components/ThemeControl';

export default function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="app-content">
        <div className="desktop-appearance"><ThemeControl /></div>
        {children}
      </main>
    </>
  );
}
