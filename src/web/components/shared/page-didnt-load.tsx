import { BrandMark } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";

export function PageDidntLoad({
  detail,
  framed = false,
  onRetry,
}: {
  detail?: string;
  framed?: boolean;
  onRetry?: () => void;
}) {
  const body = (
    <>
      <a href="/" aria-label="Satellite" className="mb-8 inline-flex justify-center">
        <BrandMark className="h-10 w-auto sm:h-12" />
      </a>
      <h1 className="font-display text-3xl tracking-tight">This page didn't load</h1>
      <p className="mt-3 text-sm leading-6 text-balance text-muted-foreground">
        {detail ?? "Something went wrong on our end. You can try refreshing or head back home."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
        <Button asChild variant={onRetry ? "outline" : "default"}>
          <a href="/">Go home</a>
        </Button>
      </div>
    </>
  );

  if (framed) {
    return <div className="index-card mx-auto mt-10 max-w-md p-8 text-center">{body}</div>;
  }

  return (
    <div className="landing relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12">
      <div className="landing-stars pointer-events-none absolute inset-0" />
      <div className="landing-orbit pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full max-w-md text-center">{body}</div>
    </div>
  );
}
