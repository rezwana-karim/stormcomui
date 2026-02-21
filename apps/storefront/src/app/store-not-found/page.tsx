/**
 * /store-not-found — Fallback page for invalid store slugs
 */
export default function StoreNotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-6xl font-bold tracking-tight text-destructive">
          404
        </h1>
        <h2 className="mt-4 text-2xl font-semibold">
          Store Not Found
        </h2>
        <p className="mt-2 text-muted-foreground">
          The store you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <a
          href="/"
          className="mt-8 inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Go to StormCom
        </a>
      </div>
    </div>
  );
}
