export default function Loading() {
  return (
    <main role="status" aria-label="Loading" className="flex-1 flex items-center justify-center p-8">
      <div className="h-8 w-8 rounded-full border-2 border-[#c74a4a] border-t-transparent animate-spin" />
    </main>
  );
}
