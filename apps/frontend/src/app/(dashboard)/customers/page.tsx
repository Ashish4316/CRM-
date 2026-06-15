export default function CustomersPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
      <div className="rounded-xl border bg-card text-card-foreground shadow">
        <div className="p-6">
          <p className="text-muted-foreground text-center">Customer directory goes here.</p>
        </div>
      </div>
    </div>
  );
}
