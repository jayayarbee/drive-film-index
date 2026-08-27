import Navbar from '@/components/Navbar';

export default function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 sm:px-6 py-6 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </>
  );
}
