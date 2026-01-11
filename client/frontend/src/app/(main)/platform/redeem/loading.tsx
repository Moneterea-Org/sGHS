import { Skeleton } from "@/components/ui/skeleton";

export default function RedeemLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-4 sm:px-6 lg:px-8">
        {/* Header Skeleton */}
        <header className="mb-6 text-center">
          <Skeleton className="h-12 w-64 mx-auto mb-2" />
          <Skeleton className="h-5 w-96 mx-auto" />
        </header>

        {/* Main Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Card Skeleton */}
          <div className="lg:col-span-3">
            <div className="border-none shadow-lg rounded-lg p-6 space-y-4">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-48" />
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>

          {/* Middle Card Skeleton */}
          <div className="lg:col-span-6">
            <div className="space-y-6">
              <Skeleton className="h-10 w-48" />
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

