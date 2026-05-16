import { Skeleton } from "@/components/ui/skeleton";

export default function TableSkeleton() {
  return (
    <div className="space-y-4 w-full p-4">
      {/* Header Skeleton */}
      <div className="flex items-center space-x-4 border-b pb-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-4 w-[150px]" />
        ))}
      </div>
      
      {/* Row Skeletons */}
      {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
        <div key={row} className="flex items-center space-x-4 pt-2">
          {[1, 2, 3, 4, 5].map((col) => (
            <Skeleton key={col} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ))}
    </div>
  );
}
