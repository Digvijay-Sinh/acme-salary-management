import { BentoCard } from "@/components/shared/bento-card";

export interface RoutePlaceholderProps {
  heading: string;
  subtitle: string;
  cardTitle: string;
  cardDescription: string;
  body: string;
}

export function RoutePlaceholder({
  heading,
  subtitle,
  cardTitle,
  cardDescription,
  body,
}: RoutePlaceholderProps) {
  return (
    <div className="flex flex-col gap-unit-5">
      <div className="flex flex-col gap-unit-1">
        <h1 className="text-lg font-medium text-text">{heading}</h1>
        <p className="text-xs text-text-2">{subtitle}</p>
      </div>

      <BentoCard title={cardTitle} description={cardDescription}>
        <div className="rounded-inner border border-border-subtle bg-bg-subtle p-unit-4 text-sm text-text-2">
          {body}
        </div>
      </BentoCard>
    </div>
  );
}
