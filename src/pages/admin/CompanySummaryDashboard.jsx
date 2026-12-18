import { useState, useEffect, useRef } from "react";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { apiService } from "../../services/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CompanySummaryTemplate } from "../../components/CompanySummaryTemplate";
import { RingLoader } from "react-spinners";
import Swal from "sweetalert2";

const getMondayOfWeek = (year, month, weekNumber) => {
  const firstOfMonth = new Date(Number(year), Number(month) - 1, 1);
  if (firstOfMonth.getDay() === 0) {
    firstOfMonth.setDate(2);
  }

  const week1Monday = new Date(firstOfMonth);
  week1Monday.setDate(firstOfMonth.getDate() + 1 - firstOfMonth.getDay());

  const targetMonday = new Date(week1Monday);
  targetMonday.setDate(week1Monday.getDate() + (Number(weekNumber) - 1) * 7);

  return [
    targetMonday.getFullYear(),
    String(targetMonday.getMonth() + 1).padStart(2, "0"),
    String(targetMonday.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const getWeekDateRange = (year, month, weekNumber) => {
  const startDate = getMondayOfWeek(year, month, weekNumber);
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
  const endDate = new Date(startYear, startMonth - 1, startDay + 6);

  return { startDate, endDate: formatDate(endDate) };
};

export const CompanySummaryDashboard = () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const initialDateRange = getWeekDateRange(currentYear, currentMonth, 1);

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [weekNumber, setWeekNumber] = useState(1);
  const [dateRange, setDateRange] = useState(initialDateRange);
  const { startDate, endDate } = dateRange;
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [notes, setNotes] = useState({
    what_worked: "",
    what_didnt_work: "",
    what_to_improve: "",
    what_is_next: "",
  });

  const templateRef = useRef(null);
  const summaryRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++summaryRequestId.current;
    const payload = { year };
    if (month !== "all") payload.month = month;
    if (weekNumber !== "all") payload.week_number = weekNumber;
    if (startDate) payload.start_date = startDate;
    if (endDate) payload.end_date = endDate;

    apiService
      .getCompanySummary(payload)
      .then((res) => {
        if (requestId !== summaryRequestId.current) return;

        setData(res);
        setNotes({
          what_worked: res?.notes?.what_worked || "",
          what_didnt_work: res?.notes?.what_didnt_work || "",
          what_to_improve: res?.notes?.what_to_improve || "",
          what_is_next: res?.notes?.what_is_next || "",
        });
      })
      .catch((err) => {
        if (requestId !== summaryRequestId.current) return;

        console.error("Failed to load company summary", err);
        setData(null);
      })
      .finally(() => {
        if (requestId === summaryRequestId.current) {
          setLoading(false);
        }
      });
  }, [year, month, weekNumber, startDate, endDate, refreshKey]);

  const handleNotesChange = (field, value) => {
    setNotes((prev) => ({ ...prev, [field]: value }));
  };

  // --- SAVE NOTES TO DATABASE ---
  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      const payload = {
        year,
        month,
        week_number: weekNumber,
        start_date: startDate,
        end_date: endDate,
        ...notes,
      };
      const response = await apiService.saveCompanySummaryNotes(payload);
      Swal.fire({
        icon: "success",
        title: "Saved!",
        text: response.message || "Weekly summary notes saved successfully!",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("Failed to save notes", err);
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Failed to save notes.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Export PDF ---
  const handleExportPdf = async () => {
    const node = templateRef.current;
    if (!node) return;
    setIsExporting(true);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => setTimeout(resolve, 600));

      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [canvas.width, canvas.height],
        compress: true,
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`Company_Summary_${startDate}_to_${endDate}.pdf`);
    } catch (err) {
      console.error("PDF export failed", err);
    } finally {
      setIsExporting(false);
    }
  };

  // --- Send to Telegram with SweetAlert Loading & Style Verification ---
  const handleSendToTelegram = async () => {
    const node = templateRef.current;
    if (!node) return;

    Swal.fire({
      title: "Preparing Report...",
      text: "Verifying styles and rendering snapshot for Telegram...",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    setIsExporting(true);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => setTimeout(resolve, 600));

      const canvas = await html2canvas(node, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            Swal.fire(
              "Error",
              "Failed to generate report image snapshot.",
              "error",
            );
            setIsExporting(false);
            return;
          }

          const formData = new FormData();
          formData.append("image", blob, "company_summary.png");
          formData.append("year", Number(year));
          formData.append("month", Number(month));
          formData.append("week_number", Number(weekNumber));
          formData.append("start_date", startDate);
          formData.append("end_date", endDate);

          const ordinalWeek =
            weekNumber === 1
              ? "1st"
              : weekNumber === 2
                ? "2nd"
                : weekNumber === 3
                  ? "3rd"
                  : "4th";
          formData.append(
            "caption",
            `${ordinalWeek} weekly action plan summary report (${startDate} to ${endDate})`,
          );

          Swal.update({
            title: "Sending to Telegram...",
            text: "Uploading fully-styled report to your channel.",
          });

          const response =
            await apiService.sendWeeklyImagesToTelegram(formData);

          Swal.fire({
            icon: "success",
            title: "Sent Successfully!",
            text:
              response.message ||
              "The summary report has been sent to Telegram with full styles!",
            timer: 2000,
            showConfirmButton: false,
          });
        },
        "image/jpeg",
        0.95,
      );
    } catch (err) {
      console.error("Telegram send failed", err);
      Swal.fire({
        icon: "error",
        title: "Send Failed",
        text:
          err.response?.data?.message ||
          "Failed to send report to Telegram. Please try again.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const summary = data?.summary;
  const members = data?.members || [];

  // 3. Only calculate the 5th week if a specific month is selected
  let hasFifthWeek = false;
  if (month !== "all") {
    const nextMonth = Number(month) === 12 ? 1 : Number(month) + 1;
    const nextMonthYear =
      Number(month) === 12 ? Number(year) + 1 : Number(year);
    hasFifthWeek =
      getMondayOfWeek(year, month, 5) !==
      getMondayOfWeek(nextMonthYear, nextMonth, 1);
  }

  const updateWeekDates = (selectedYear, selectedMonth, selectedWeekNumber) => {
    if (selectedMonth !== "all" && selectedWeekNumber !== "all") {
      setDateRange(
        getWeekDateRange(selectedYear, selectedMonth, selectedWeekNumber),
      );
    }
  };

  return (
    <div className="p-6 w-full mx-auto space-y-6 bg-white dark:bg-slate-950 min-h-screen text-slate-900 dark:text-slate-100">
      {/* Header & Controls Bar with Dropdowns and Date Pickers */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-slate-100 tracking-tight">
            Company Performance Summary
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Aggregated team deliverables across custom date ranges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Year Dropdown */}
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase mb-1">
              Year
            </span>
            <select
              value={year}
              onChange={(e) => {
                const nextYear = Number(e.target.value);
                setYear(nextYear);
                setLoading(true);
                updateWeekDates(nextYear, month, weekNumber);
              }}
              className="h-9 px-2.5 text-xs border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 dark:[&>option]:bg-slate-900"
            >
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>

          {/* Month Dropdown */}
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase mb-1">
              Month
            </span>
            <select
              value={month}
              onChange={(e) => {
                const val = e.target.value;
                const nextMonth = val === "all" ? "all" : Number(val);
                setMonth(nextMonth);
                if (nextMonth === "all") {
                  setWeekNumber("all");
                }
                setLoading(true);
                updateWeekDates(year, nextMonth, weekNumber);
              }}
              className="h-9 px-2.5 text-xs border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 dark:[&>option]:bg-slate-900"
            >
              <option value="all">🗓 All Months (Yearly)</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {String(m).padStart(2, "0")}
                </option>
              ))}
            </select>
          </div>

          {/* Week Dropdown */}
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase mb-1">
              Week
            </span>
            <select
              value={weekNumber}
              onChange={(e) => {
                const nextWeekNumber =
                  e.target.value === "all" ? "all" : Number(e.target.value);
                setWeekNumber(nextWeekNumber);
                setLoading(true);
                updateWeekDates(year, month, nextWeekNumber);
              }}
              disabled={month === "all"} // Disable week selection if viewing entire year
              className="h-9 px-2.5 text-xs border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 dark:[&>option]:bg-slate-900 disabled:opacity-50"
            >
              <option value="all">📊 All Weeks (Monthly)</option>
              <option value={1}>Week 1</option>
              <option value={2}>Week 2</option>
              <option value={3}>Week 3</option>
              <option value={4}>Week 4</option>
              {hasFifthWeek && <option value={5}>Week 5</option>}
            </select>
          </div>

          {/* From Date Picker */}
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase mb-1">
              From Date
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setDateRange((current) => ({
                  ...current,
                  startDate: e.target.value,
                }));
                setLoading(true);
              }}
              className="h-9 px-2.5 text-xs border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 dark:[&>option]:bg-slate-900"
            />
          </div>

          {/* To Date Picker */}
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase mb-1">
              To Date
            </span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setDateRange((current) => ({
                  ...current,
                  endDate: e.target.value,
                }));
                setLoading(true);
              }}
              className="h-9 px-2.5 text-xs border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 dark:[&>option]:bg-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLoading(true);
                setRefreshKey((key) => key + 1);
              }}
              className="h-9 text-xs dark:hover:bg-slate-800/60"
            >
              🔄 Refresh
            </Button>
            <Button
              onClick={handleSaveNotes}
              disabled={isSaving || loading}
              className="h-9 text-xs bg-emerald-600 hover:bg-emerald-700 text-white print:hidden"
            >
              {isSaving ? "Saving..." : "💾 Save Notes"}
            </Button>
            <Button
              onClick={handleExportPdf}
              disabled={isExporting || loading}
              className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white"
            >
              Download PDF
            </Button>
            <Button
              onClick={handleSendToTelegram}
              disabled={isExporting || loading}
              className="h-9 text-xs bg-sky-500 hover:bg-sky-600 text-white"
            >
              Send to Telegram
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <Card className="p-12 flex flex-col items-center justify-center gap-3 text-gray-400 dark:text-slate-400 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <RingLoader color="#22d3ee" size={40} />
          <span className="font-medium">Loading summary report...</span>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Executive Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 print:hidden">
            <Card className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                Total Trainings
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {summary?.actuals?.training || 0}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-500">
                  / {summary?.targets?.training || 90} target
                </span>
              </div>
            </Card>

            <Card className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                Onboarding Success
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {summary?.actuals?.onboarding || 0}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-500">
                  / {summary?.targets?.onboarding || 81} target
                </span>
              </div>
            </Card>

            <Card className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                Graduations
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {summary?.actuals?.graduated || 0}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-500">
                  / {summary?.targets?.graduated || 81} target
                </span>
              </div>
            </Card>

            <Card className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                Delays / Cancellations
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-rose-500 dark:text-rose-400">
                  {summary?.actuals?.delays_cancels || 0}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-500">incidents</span>
              </div>
            </Card>
          </div>

          {/* ========================================================= */}
          {/* 📄 OFFICIAL A4 LANDSCAPE TEMPLATE RENDERED FOR EXPORT & VIEW */}
          {/* ========================================================= */}
          <CompanySummaryTemplate
            ref={templateRef}
            summaryData={data || {}}
            year={year}
            month={month}
            weekNumber={weekNumber}
            notes={notes}
            onNotesChange={handleNotesChange}
          />

          {/* Member Contribution Breakdown Table */}
          <Card className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm print:hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-gray-50/50 dark:bg-slate-800/40">
              <h2 className="text-xs font-bold text-gray-800 dark:text-slate-100 uppercase tracking-wider">
                Staff Contribution Breakdown (All Team Members)
              </h2>
              <span className="text-xs text-gray-400 dark:text-slate-500">
                {members.length} Active Plan(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/40 border-b border-gray-200 dark:border-slate-800 text-[10px] font-semibold text-gray-500 dark:text-slate-400 uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Trainer</th>
                    <th className="py-2.5 px-4 text-center">
                      Training (Act / Tgt)
                    </th>
                    <th className="py-2.5 px-4 text-center">
                      Onboarding (Act / Tgt)
                    </th>
                    <th className="py-2.5 px-4 text-center">
                      Graduated (Act / Tgt)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {members.length > 0 ? (
                    members.map((m) => (
                      <tr key={m.user_id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/60">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-800 dark:text-slate-100">
                            {m.user_name}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-slate-500">
                            {m.user_email}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            {m.actual_training}
                          </span>{" "}
                          / {m.target_training}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {m.actual_onboarding}
                          </span>{" "}
                          / {m.target_onboarding}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-purple-600 dark:text-purple-400">
                            {m.actual_graduated}
                          </span>{" "}
                          / {m.target_graduated}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-gray-400 dark:text-slate-500"
                      >
                        No team member contributions found for this date range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
