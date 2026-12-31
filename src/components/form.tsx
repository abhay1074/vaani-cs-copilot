"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions";
import { primaryButton } from "./button-styles";

export const inputClass =
  "mt-1 block w-full rounded-md border border-line bg-white px-3 py-2 text-base font-normal aria-invalid:border-red-600 sm:text-sm";

/** A form that keeps what was typed when something needs fixing, and moves to the first problem. */
export function ActionForm({
  action,
  submitLabel,
  children,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  children: (errors: Record<string, string>) => React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const errors = state.errors ?? {};

  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => dispatch(data));
      }}
      className="space-y-5"
    >
      {children(errors)}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : submitLabel}
        </button>
        <p role="status" className="text-sm">
          {errors.form ? <span className="text-red-800">{errors.form}</span> : state.saved && !pending ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}

type FieldProps = { label: string; name: string; hint?: string; error?: string };

function Field({
  label,
  name,
  hint,
  error,
  children,
}: FieldProps & { children: (aria: { id: string; name: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode }) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {children({ id: name, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm font-medium text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, name, hint, error, ...props }: FieldProps & React.ComponentProps<"textarea">) {
  return (
    <Field {...{ label, name, hint, error }}>
      {(aria) => <textarea rows={3} {...props} {...aria} className={inputClass} />}
    </Field>
  );
}

export function TextInput({ label, name, hint, error, ...props }: FieldProps & React.ComponentProps<"input">) {
  return (
    <Field {...{ label, name, hint, error }}>
      {(aria) => <input type="text" {...props} {...aria} className={inputClass} />}
    </Field>
  );
}

export function SelectInput({ label, name, hint, error, ...props }: FieldProps & React.ComponentProps<"select">) {
  return (
    <Field {...{ label, name, hint, error }}>
      {(aria) => <select {...props} {...aria} className={inputClass} />}
    </Field>
  );
}
