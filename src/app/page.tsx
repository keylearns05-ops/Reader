import { ReaderLayout } from '@/components/reader-app/reader-layout';
import { ReaderProvider } from '@/contexts/reader-context';

export default function Home() {
  return (
    <main>
      <ReaderProvider>
        <ReaderLayout />
      </ReaderProvider>
    </main>
  );
}
