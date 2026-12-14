import { ButtonLink } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="border-l-4 border-ink-900 bg-white p-6 md:p-9">
      <p className="text-2xl font-bold tracking-tight">{title}</p>
      {description && <p className="mt-2 max-w-xl text-ink-600">{description}</p>}
      {action && (
        <ButtonLink href={action.href} className="mt-5" variant="ochre">
          {action.label} →
        </ButtonLink>
      )}
    </div>
  );
}
