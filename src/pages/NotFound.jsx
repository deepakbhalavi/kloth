import EmptyState from '../components/ui/EmptyState';

export default function NotFound() {
  return (
    <div className="container-k py-16">
      <EmptyState title="Page not found" message="The page you're looking for doesn't exist." actionLabel="Go Home" actionTo="/" />
    </div>
  );
}
