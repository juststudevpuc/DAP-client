import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useController, useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SUMMARY_STATS = [
  {
    label: "ប្រកាស Training/ បានបញ្ចប់",
    qtyKey: "last_week_training_qty",
    pctKey: "last_week_training_pct",
  },
  {
    label: "ប្រកាស Onboarding/ បានបញ្ចប់",
    qtyKey: "last_week_onboarding_qty",
    pctKey: "last_week_onboarding_pct",
  },
  {
    label: "ប្រកាស Graduated/ បានបញ្ចប់",
    qtyKey: "last_week_graduated_qty",
    pctKey: "last_week_graduated_pct",
  },
];

const REFLECTION_FIELDS = [
  { name: "what_worked", label: "What worked/អ្វីដែលអាចទៅរួច?" },
  { name: "what_didnt_work", label: "What didn't work/អ្វីដែលមិនអាចទៅរួច?" },
  { name: "what_to_improve", label: "What is improve?/ចុះអ្វីដែលពង្រឹងបន្ថែម?" },
  { name: "what_is_next", label: "What is next?/ចុះអ្វីដែលត្រូវធ្វើបន្ទាប់?" },
];

const getDefaultValues = (planData) => ({
  what_worked: planData?.what_worked || "",
  what_didnt_work: planData?.what_didnt_work || "",
  what_to_improve: planData?.what_to_improve || "",
  what_is_next: planData?.what_is_next || "",
});

function fitReflection(textarea) {
  textarea.removeAttribute("data-compact");
  if (textarea.scrollHeight <= textarea.clientHeight + 1) {
    return true;
  }

  textarea.setAttribute("data-compact", "");
  return textarea.scrollHeight <= textarea.clientHeight + 1;
}

function ReflectionInput({ control, name }) {
  const { field } = useController({ control, name });
  const textareaRef = useRef(null);
  const valueFits = useRef(true);
  const isComposing = useRef(false);
  const [compositionValue, setCompositionValue] = useState(null);
  const [limitReached, setLimitReached] = useState(false);

  useLayoutEffect(() => {
    valueFits.current = fitReflection(textareaRef.current);
  }, [field.value]);

  useEffect(() => {
    const textarea = textareaRef.current;
    const updateFit = () => {
      if (textareaRef.current === textarea && !isComposing.current) {
        valueFits.current = fitReflection(textarea);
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
    const fits = fitReflection(textarea);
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
        id={name}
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
        aria-describedby={`${name}-limit`}
        className="field-sizing-fixed h-[calc(4.5rem+1px)] resize-none overflow-y-auto rounded-none border-0 border-b border-dotted border-gray-500 bg-transparent p-0 shadow-none text-base/6 md:text-base/6 data-[compact]:text-[0.8125rem]/[1.125rem]"
      />
      <span id={`${name}-limit`} role="status" className="text-xs text-gray-600 print:hidden">
        {limitReached ? "This field fits up to four lines. Shorten the text to add more." : ""}
      </span>
    </>
  );
}

export const WeeklyFooter = ({ planData, onComplete, currentWeekNumber }) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm({
    defaultValues: getDefaultValues(planData),
  });

  useEffect(() => {
    reset({
      what_worked: planData?.what_worked || "",
      what_didnt_work: planData?.what_didnt_work || "",
      what_to_improve: planData?.what_to_improve || "",
      what_is_next: planData?.what_is_next || "",
    });
  }, [
    planData?.what_worked,
    planData?.what_didnt_work,
    planData?.what_to_improve,
    planData?.what_is_next,
    currentWeekNumber,
    reset,
  ]);

  const onSubmit = async (formData) => {
    try {
      const payload = {
        ...formData,
        week_number: currentWeekNumber || planData?.week_number || 1,
      };

      if (onComplete) {
        await onComplete(payload);
      }

      // Update form baseline so saved text stays visible and Save button hides
      reset(formData);

      Swal.fire({
        icon: "success",
        title: "Success!",
        text: "Reflections saved successfully.",
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (error) {
      console.error("Failed to save reflections:", error);

      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: "Error saving reflections. Please try again.",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  return (
    <div className="ml-2 grid grid-cols-1 gap-8 text-sm sm:ml-4 md:grid-cols-[minmax(0,7fr)_minmax(0,13fr)] print:ml-0 print:mt-2 print:break-inside-avoid print:grid-cols-[minmax(0,7fr)_minmax(0,13fr)] print:gap-6">
      {/* Left Side: Summary Statistics */}
      <div className="pt-8 print:pt-4">
        <h3 className="font-bold text-[14px] mb-6 print:mb-4">
          Last week summary/សេចក្តីសង្ខេបកាលពីសប្តាហ៍មុន:
        </h3>

        <div className="space-y-6 print:space-y-4 font-medium text-[12px] print:text-[11px]">
          {SUMMARY_STATS.map(({ label, qtyKey, pctKey }) => (
            <div key={qtyKey} className="flex justify-between items-end">
              <span>{label}</span>
              <div className="border-b border-dotted border-gray-500 w-24 flex justify-between px-2 pb-1 tabular-nums">
                <span>{planData?.[qtyKey] || 0}</span>
                <span>{planData?.[pctKey] || 0}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Side: Reflections */}
      <div className="flex flex-col gap-4 print:gap-2 pt-8 print:pt-4">
        {REFLECTION_FIELDS.map(({ name, label }) => (
          <div key={name} className="flex flex-col gap-1">
            <label
              htmlFor={name}
              className="text-[12px] font-semibold text-gray-800"
            >
              {label}
            </label>
            <ReflectionInput control={control} name={name} />
          </div>
        ))}

        {isDirty && (
          <div className="flex justify-end pt-1 print:hidden animate-in fade-in slide-in-from-top-1 duration-150">
            <Button
              type="button"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className="h-6 px-4 text-[10px] font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm disabled:opacity-60 transition-all"
            >
              {isSubmitting ? "Saving..." : "Save summary"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
