"use client";

// Кнопка отправки формы с подтверждением — для удаления и сброса раздела.
export function ConfirmSubmit({ message, className, children, title }: { message: string; className?: string; children: React.ReactNode; title?: string }) {
  return (
    <button
      type="submit"
      className={className}
      title={title}
      aria-label={title}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
