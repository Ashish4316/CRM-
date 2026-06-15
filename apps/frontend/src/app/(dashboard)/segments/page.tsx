export default function SegmentsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Segments</h1>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium">
          Create Segment
        </button>
      </div>
      <div className="rounded-xl border bg-card text-card-foreground shadow">
        <div className="p-6">
          <p className="text-muted-foreground text-center">No segments defined.</p>
        </div>
      </div>
    </div>
  );
}
