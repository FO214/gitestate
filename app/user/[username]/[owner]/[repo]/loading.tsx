import LoadingSpinner from '@/app/components/LoadingSpinner';

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animated-gradient-bg grid-pattern fixed inset-0 -z-10" />
      <LoadingSpinner size="lg" text="Analyzing repository..." />
    </div>
  );
}

