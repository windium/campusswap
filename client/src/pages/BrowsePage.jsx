import { useListings } from '../hooks/useListings.js';
import ListingGrid from '../components/ListingGrid.jsx';
import FilterPanel from '../components/FilterPanel.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function BrowsePage() {
  const { data, error, retry } = useListings();

  return (
    <div className="container page">
      <h1>Browse listings</h1>
      <FilterPanel />
      {error ? (
        <ErrorMessage message={error} onRetry={retry} />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          {data.items.length ? (
            <ListingGrid items={data.items} />
          ) : (
            <EmptyState title="No listings match your filters" />
          )}
          <Pagination page={data.page} totalPages={data.totalPages} />
        </>
      )}
    </div>
  );
}
