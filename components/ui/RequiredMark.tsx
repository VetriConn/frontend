/**
 * The "this field is required" marker, in one place.
 *
 * It was spelled `<span className="text-red-500 ml-1">*</span>` inline in four
 * label components, and carried two problems in every copy. red-500 on white
 * is 3.76:1, under the 4.5:1 AA floor for text — and an asterisk is text here,
 * since it is the only thing saying the field is required. And an asterisk is
 * a visual convention: a screen reader either skips it as punctuation or reads
 * "star" in the middle of the label, so the requirement never actually
 * reaches the person most likely to submit the form and be bounced back.
 *
 * The colour passes now, and the word goes to assistive tech while the
 * asterisk stays visual. The control itself should still carry `required` or
 * `aria-required` — this names the state, it does not enforce it.
 *
 * `label` is that word. It is English unless the caller passes one, which is
 * right for the dashboard and the admin console. A form on a translated page
 * passes the word from its own catalogue, as the application form does, so a
 * French reader is not told "required" in English after a French label.
 */
export function RequiredMark({
  className = "ml-1",
  label = "(required)",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <>
      <span className={`text-red-700 ${className}`} aria-hidden="true">
        *
      </span>
      <span className="sr-only">{` ${label}`}</span>
    </>
  );
}
