import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-6xl">迷</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-sm text-[#8fa2aa]">That path is not part of the dojo.</p>
      <Link href="/" className="px-4 py-2 rounded-lg bg-[#c74a4a] text-white text-sm font-semibold">
        Back to home
      </Link>
    </main>
  );
}
