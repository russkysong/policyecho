/** Message shown in place of a list when nothing matches. */
export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="ruled py-8">
      <p className="font-medium text-ink-100">{title}</p>
      {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
    </div>
  );
}
