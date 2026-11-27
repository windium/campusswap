import { Link } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <div className="container page">
      <EmptyState title="Page not found">
        <Link to="/">Back to browsing</Link>
      </EmptyState>
    </div>
  );
}
