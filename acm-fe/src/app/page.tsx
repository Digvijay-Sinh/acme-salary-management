import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-bold">Welcome to acm-fe</h1>

      <p className="text-muted-foreground">
        Next.js + TypeScript + Tailwind + shadcn/ui
      </p>

      <Button>Get Started</Button>
    </main>
  );
}
