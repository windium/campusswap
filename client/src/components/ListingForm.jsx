import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { categories, conditions } from '../utils/listingOptions.js';
import { checkLength } from '../utils/validation.js';
import FormField from './FormField.jsx';
import PhotoUploader from './PhotoUploader.jsx';
import DeleteListing from './DeleteListing.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import styles from './ListingForm.module.css';

function validate(fields) {
  const price = Number(fields.price);
  return {
    title: checkLength(fields.title, 3, 100),
    description: checkLength(fields.description, 10, 2000),
    location: checkLength(fields.location, 2, 100),
    price: (!fields.price || !Number.isInteger(price) || price < 0 || price > 100000)
      && 'Enter a whole number from 0 to 100000.',
    category: !categories.includes(fields.category) && 'Select a category.',
    condition: !conditions.includes(fields.condition) && 'Select a condition.',
    photos: !fields.photoKeys.length && 'Add at least one photo.',
  };
}

export default function ListingForm({ listing }) {
  const navigate = useNavigate();
  const [photos, setPhotos] = useState(listing?.photos ?? []);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (uploading || saving) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.photoKeys = photos.map((photo) => photo.key);
    const issues = validate(fields);
    setErrors(issues);
    if (Object.values(issues).some(Boolean)) return;

    setSaving(true);
    try {
      const data = listing
        ? await api.patch(`/listings/${listing.id}`, fields)
        : await api.post('/listings', fields);
      navigate(`/listings/${data.listing.id}`, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSaving(false);
    }
  }

  function field(name) {
    return { name, defaultValue: listing?.[name] ?? '', error: errors[name] };
  }

  return (
    <form className={`card ${styles.form}`} onSubmit={submit} noValidate>
      <h1>{listing ? 'Edit listing' : 'Sell an item'}</h1>
      <fieldset disabled={saving}>
        <FormField label="Title" {...field('title')} />
        <FormField label="Description" as="textarea" rows={4} {...field('description')} />
        <div className={styles.pair}>
          <FormField as="select" label="Category" {...field('category')}>
            <option value="">Select category</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </FormField>
          <FormField as="select" label="Condition" {...field('condition')}>
            <option value="">Select condition</option>
            {conditions.map((item) => <option key={item}>{item}</option>)}
          </FormField>
          <FormField label="Price (TL)" type="number" min="0" max="100000" {...field('price')} />
          <FormField label="Meeting point" {...field('location')} />
        </div>
        <PhotoUploader photos={photos} onChange={setPhotos} uploading={uploading}
          setUploading={setUploading} error={!photos.length && errors.photos} />
      </fieldset>
      {errors.form && <ErrorMessage message={errors.form} />}
      <div className={styles.actions}>
        <button className="btn btn-primary" disabled={saving || uploading}>
          {saving ? 'Saving…' : listing ? 'Save changes' : 'Post listing'}
        </button>
        {listing && <DeleteListing listing={listing} disabled={saving || uploading}
          onDeleted={() => navigate('/my-listings', { replace: true })} />}
      </div>
    </form>
  );
}
