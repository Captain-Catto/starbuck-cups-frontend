export default function AuditLogsLoading() {
  return (
    <div className="min-h-screen bg-gray-900 p-6 animate-pulse">
      <div className="mb-6 h-8 w-56 rounded bg-gray-800" />
      <div className="mb-6 flex gap-3">
        <div className="h-10 w-72 rounded bg-gray-800" />
        <div className="h-10 w-48 rounded bg-gray-800" />
      </div>
      <div className="rounded-lg border border-gray-700 bg-gray-800">
        <div className="h-12 border-b border-gray-700" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 border-b border-gray-700 last:border-0" />
        ))}
      </div>
    </div>
  );
}
