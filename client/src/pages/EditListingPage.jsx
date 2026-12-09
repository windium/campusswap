import { useParams } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useResource } from '../hooks/useResource.js';
import ListingForm from '../components/ListingForm.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function EditListingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, retry } = useResource(`/listings/${id}`);

  return (
    <div className="container page">
      {error ? (
        <ErrorMessage message={error} onRetry={retry} />
      ) : !data ? (
        <Spinner />
      ) : data.listing.seller.id !== user.id ? (
        <ErrorMessage message="Only the seller can edit this listing." />
      ) : (
        <ListingForm key={id} listing={data.listing} />
      )}
    </div>
  );
}
