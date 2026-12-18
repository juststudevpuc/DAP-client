import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useController } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";

function fitText(textarea) {
  textarea.removeAttribute("data-compact");
  if (textarea.scrollHeight <= textarea.clientHeight + 1) {
    return true;
  }

  textarea.setAttribute("data-compact", "");
  return textarea.scrollHeight <= textarea.clientHeight + 1;
}

export function LineLimitedTextarea({ control, name, id, label, placeholder, className = "" }) {
  const { field } = useController({ control, name });
  const limitId = useId();
  const textareaRef = useRef(null);
  const valueFits = useRef(true);
  const isComposing = useRef(false);
  const [compositionValue, setCompositionValue] = useState(null);
  const [limitReached, setLimitReached] = useState(false);

  useLayoutEffect(() => {
    valueFits.current = fitText(textareaRef.current);
  }, [field.value]);

  useEffect(() => {
    const textarea = textareaRef.current;
    const updateFit = () => {
      if (textareaRef.current === textarea && !isComposing.current) {
        valueFits.current = fitText(textarea);
      }
    };
    const observer = new ResizeObserver(updateFit);
    observer.observe(textarea);
    document.fonts?.ready.then(updateFit);
    return () => observer.disconnect();
  }, []);

  function commitValue(textarea) {
    const nextValue = textarea.value;
    const wasCompact = textarea.hasAttribute("data-compact");
    const fits = fitText(textarea);
    const isShorteningOverflow = !valueFits.current && nextValue.length < field.value.length;

    if (!fits && !isShorteningOverflow) {
      textarea.toggleAttribute("data-compact", wasCompact);
      setLimitReached(true);
      return;
    }

    valueFits.current = fits;
    field.onChange(nextValue);
    setLimitReached(false);
  }

  return (
    <>
      <Textarea
        id={id}
        aria-label={label}
        placeholder={placeholder}
        wrap="soft"
        name={field.name}
        ref={(textarea) => {
          textareaRef.current = textarea;
          field.ref(textarea);
        }}
        value={compositionValue ?? field.value}
        onBlur={field.onBlur}
        onChange={(event) => {
          if (isComposing.current) {
            setCompositionValue(event.currentTarget.value);
          } else {
            commitValue(event.currentTarget);
          }
        }}
        onCompositionStart={() => {
          isComposing.current = true;
        }}
        onCompositionEnd={(event) => {
          isComposing.current = false;
          commitValue(event.currentTarget);
          setCompositionValue(null);
        }}
        aria-describedby={limitId}
        className={`field-sizing-fixed h-[calc(4.5rem+1px)] resize-none overflow-y-auto rounded-none border-0 border-b border-dotted border-gray-500 bg-transparent p-0 shadow-none text-base/6 md:text-base/6 data-[compact]:text-[0.8125rem]/[1.125rem] text-left dark:border-slate-600 dark:bg-transparent dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:border-slate-500 ${className}`}
      />
      <span id={limitId} role="status" className="text-xs text-gray-600 print:hidden dark:text-slate-400">
        {limitReached ? "This field fits up to four lines. Shorten the text to add more." : ""}
      </span>
    </>
  );
}
