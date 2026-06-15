import Link from 'next/link';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
        <div className="hidden flex-col gap-6 text-lg font-medium sm:flex sm:flex-row sm:items-center sm:gap-5 sm:text-sm lg:gap-6 pt-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold md:text-base">
            <span className="font-bold">Xeno CRM</span>
          </Link>
          <Link href="/" className="text-muted-foreground hover:text-foreground">
            Overview
          </Link>
          <Link href="/campaigns" className="text-muted-foreground hover:text-foreground">
            Campaigns
          </Link>
          <Link href="/analytics" className="text-muted-foreground hover:text-foreground">
            Analytics
          </Link>
          <Link href="/copilot" className="text-primary font-medium flex items-center gap-1">
            <SparklesIcon className="w-4 h-4" />
            AI Copilot
          </Link>
          <Link href="/segments" className="text-muted-foreground hover:text-foreground">
            Segments
          </Link>
          <Link href="/customers" className="text-muted-foreground hover:text-foreground">
            Customers
          </Link>
        </div>
      </header>
      <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8 lg:p-8 mt-4">
        {children}
      </main>
    </div>
  );
}

function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  );
}
