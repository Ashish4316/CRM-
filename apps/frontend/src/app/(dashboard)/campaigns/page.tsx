import Link from 'next/link';

export default function CampaignsPage() {
  return (
    <div className="flex flex-col gap-8 w-full max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
        <Link href="/campaigns/new" className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors shadow-sm">
          Create Campaign
        </Link>
      </div>
      <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
        <div className="p-12 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>
          </div>
          <h3 className="text-lg font-semibold tracking-tight">No campaigns yet</h3>
          <p className="text-muted-foreground mt-1 mb-6">Create your first marketing campaign to get started.</p>
          <Link href="/campaigns/new" className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors shadow-sm inline-flex">
            Get Started
          </Link>
        </div>
      </div>
    </div>
  );
}
