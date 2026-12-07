import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { categories, conditions } from '../utils/listingOptions.js';
import { useDebounce } from '../hooks/useDebounce.js';
import FormField from './FormField.jsx';
import styles from './Listings.module.css';

export default function FilterPanel() {
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(null);
  const prices = draft?.source === params ? draft.values : {
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
  };

  const update = useCallback((changes) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    setParams(next);
  }, [params, setParams]);

  const applyPrices = useDebounce(update, 400);

  function changePrice(event) {
    const values = { ...prices, [event.target.name]: event.target.value };
    setDraft({ source: params, values });
    applyPrices(values);
  }

  function changeOption(event) {
    update({ ...prices, [event.target.name]: event.target.value });
  }

  return (
    <section className={`card ${styles.filters}`} aria-label="Filter listings">
      <FormField as="select" label="Category" name="category" value={params.get('category') || ''} onChange={changeOption}>
        <option value="">All categories</option>
        {categories.map((item) => <option key={item}>{item}</option>)}
      </FormField>
      <FormField as="select" label="Condition" name="condition" value={params.get('condition') || ''} onChange={changeOption}>
        <option value="">Any condition</option>
        {conditions.map((item) => <option key={item}>{item}</option>)}
      </FormField>
      <FormField label="Min price (TL)" name="minPrice" type="number" min="0" placeholder="0"
        value={prices.minPrice} onChange={changePrice} />
      <FormField label="Max price (TL)" name="maxPrice" type="number" min="0" placeholder="Any"
        value={prices.maxPrice} onChange={changePrice} />
      <FormField as="select" label="Sort by" name="sort" value={params.get('sort') || ''} onChange={changeOption}>
        <option value="">Newest first</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
      </FormField>
    </section>
  );
}
