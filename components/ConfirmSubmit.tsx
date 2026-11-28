"use client";

/** A submit button that asks the user to confirm first (OK / Cancel). */
export function ConfirmSubmit({ message, children, className = "btn danger small" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
