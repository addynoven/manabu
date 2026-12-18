'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main role="alert" className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-sm text-[#8fa2aa] max-w-md">
        {error.digest ? `Reference: ${error.digest}. ` : ''}The page failed to load. If the backend is offline, learning pages still work.
      </p>
      <button onClick={reset} className="px-4 py-2 rounded-lg bg-[#c74a4a] text-white text-sm font-semibold">
        Try again
      </button>
    </main>
  );
}
