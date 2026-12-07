import { useSearchParams } from 'react-router';
import { useResource } from './useResource.js';

export function useListings() {
  const [params] = useSearchParams();
  return useResource(`/listings?${params}`);
}
