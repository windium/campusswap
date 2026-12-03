export default function FormField({ label, name, error, as: Control = 'input', ...props }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <Control
        className="input"
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
      />
      {error && <span className="field-error" id={`${name}-error`}>{error}</span>}
    </div>
  );
}
