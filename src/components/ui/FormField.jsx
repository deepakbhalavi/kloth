import { cloneElement, useId } from 'react';

/**
 * Wraps a single form control with a label, optional hint and error message.
 * Pass the control (input/select/textarea) as the child.
 */
export default function FormField({ label, error, hint, required, children, className = '' }) {
  const id = useId();
  const errId = `${id}-err`;
  const control = cloneElement(children, {
    id: children.props.id || id,
    'aria-invalid': !!error,
    'aria-describedby': error ? errId : undefined,
    className: `${children.props.className || 'input'} ${error ? 'input-error' : ''}`,
  });

  return (
    <div className={className}>
      <label htmlFor={children.props.id || id} className="mb-1.5 block text-sm font-medium">
        {label} {required && <span className="text-primary">*</span>}
      </label>
      {control}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={errId} className="mt-1.5 text-sm text-primary" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
