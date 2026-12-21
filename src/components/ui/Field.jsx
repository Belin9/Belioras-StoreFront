/* Ui Component: Field */
import { cloneElement, isValidElement, useId } from "react";

import { cn } from "../../utils/cn";

/**
 * How wide a field may grow, by what it holds, so a price or a postcode is not
 * a bar across the whole card: xs for amounts and counts, sm for codes, phone
 * numbers and dates, md for names and emails, lg for a line of text.
 */
const FIELD_SIZES = {
  xs: "w-full max-w-[10rem]",
  sm: "w-full max-w-[15rem]",
  md: "w-full max-w-[24rem]",
  lg: "w-full max-w-[34rem]",
};

export default function Field({
  label,
  error,
  helper,
  required = false,
  size,
  className,
  children,
}) {

  const id = useId();

  const helperId = `${id}-helper`;

  const errorId = `${id}-error`;

  // Only the error is announced when both are present — a stale hint read
  // after a failure message buries the thing that needs fixing.
  const describedBy = error ? errorId : helper ? helperId : undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id ?? id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
        "aria-required": required || undefined,
        className: cn("input", error && "input-error", children.props.className),
      })
    : children;

  return (
    <div className={cn("flex min-w-0 flex-col", size && FIELD_SIZES[size], className)}>
      <label htmlFor={children?.props?.id ?? id} className="input-label">
        {label}
        {required && (
          <span className="ml-1 text-gold-700" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {control}

      {error ? (
        <p id={errorId} className="input-helper mt-1.5 text-error">
          {error}
        </p>
      ) : helper ? (
        <p id={helperId} className="input-helper mt-1.5">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
