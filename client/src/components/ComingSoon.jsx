// Temporary page for routes that are not built yet (see docs/TASKS.md).
// Replace each use of this component with the real page.
export default function ComingSoon({ title, feature }) {
  return (
    <div className="container page">
      <h1>{title}</h1>
      <p className="muted">
        This page is not built yet ({feature}). See docs/TASKS.md.
      </p>
    </div>
  );
}
