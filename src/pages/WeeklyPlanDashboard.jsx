import { useState, useEffect, useRef } from "react";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { useReactToPrint } from "react-to-print";
import useAuthStore from "../store/useAuthStore";
import { apiService } from "../services/api";
import { WeeklyHeader } from "../components/weekly-plan/WeeklyHeader";
import { ActionPlanGrid } from "../components/weekly-plan/ActionPlanGrid";
import { WeeklyFooter } from "../components/weekly-plan/WeeklyFooter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

import { useTelegramExport } from "../hooks/useTelegramExport";
import { TelegramConnectModal } from "../components/auth/components/telegram/TelegramConnectModal";
import { ManageWeeksModal } from "../components/weekly-plan/ManageWeeksModal";
import { SendDailyModal } from "../components/SendDailyModal";
import { SendWeeklyModal } from "../components/SendWeeklyModal";
import Swal from "sweetalert2";
import { RingLoader } from "react-spinners";

const PAGE_MAX_WIDTH_PX = 3508;
const PAGE_MAX_HEIGHT_PX = 2480;
const RENDER_SCALE = 3;

export const WeeklyPlanDashboard = () => {
  const [planData, setPlanData] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoadingWeek, setIsLoadingWeek] = useState(false);

  const currentYear = new Date().getFullYear().toString();
  const currentMonth = (new Date().getMonth() + 1).toString().padStart(2, "0");

  const [filterYear, setFilterYear] = useState(() => {
    return localStorage.getItem("checkinme_filter_year") || currentYear;
  });

  const [filterMonth, setFilterMonth] = useState(() => {
    return localStorage.getItem("checkinme_filter_month") || currentMonth;
  });

  const [selectedWeek, setSelectedWeek] = useState(() => {
    const savedWeek = localStorage.getItem("checkinme_selected_week");
    return savedWeek ? Number(savedWeek) : 1;
  });

  useEffect(() => {
    localStorage.setItem("checkinme_filter_year", filterYear);
  }, [filterYear]);

  useEffect(() => {
    localStorage.setItem("checkinme_filter_month", filterMonth);
  }, [filterMonth]);

  useEffect(() => {
    localStorage.setItem("checkinme_selected_week", String(selectedWeek));
  }, [selectedWeek]);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingWeeklyPng, setIsExportingWeeklyPng] = useState(false);
  const [isExportingDailyPng, setIsExportingDailyPng] = useState(false);

  const [showTelegramMenu, setShowTelegramMenu] = useState(false);
  const [pendingTelegramType, setPendingTelegramType] = useState("weekly");
  const [showManageModal, setShowManageModal] = useState(false);
  const [isDailyModalOpen, setIsDailyModalOpen] = useState(false);
  const [isWeeklyModalOpen, setIsWeeklyModalOpen] = useState(false);

  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const componentRef = useRef(null);

  const {
    isSendingTelegram,
    sendToTelegram,
    showConnectModal,
    setShowConnectModal,
  } = useTelegramExport();

  const isExportingAny =
    isExportingPdf ||
    isExportingWeeklyPng ||
    isExportingDailyPng ||
    isSendingTelegram;

  const fetchHistoryData = async () => {
    try {
      const response = await apiService.getWeeklyPlans();
      const historyArray = Array.isArray(response)
        ? response
        : response?.data || response?.items || [];
      setHistory(historyArray);
    } catch (error) {
      console.error("Failed to load history", error);
    }
  };

  useEffect(() => {
    fetchHistoryData();
  }, []);

  const loadWeekData = async (year, month, week) => {
    setIsLoadingWeek(true);
    try {
      const response = await apiService.getWeeklyPlans({
        year,
        month,
        week,
      });

      const list = Array.isArray(response)
        ? response
        : response?.data || response?.items || [];

      if (list.length > 0) {
        setPlanData(list[0]);
      } else {
        const formattedStartDate = getMondayOfWeek(year, month, week);

        const created = await apiService.createWeeklyPlan({
          week_number: Number(week),
          start_date: formattedStartDate,
        });

        const newPlan = created?.data || created;
        setPlanData(newPlan);
        await fetchHistoryData();
      }
    } catch (error) {
      console.error("Failed to load or initialize week data", error);
    } finally {
      setIsLoadingWeek(false);
    }
  };

  useEffect(() => {
    loadWeekData(filterYear, filterMonth, selectedWeek);
  }, [filterYear, filterMonth, selectedWeek]);

  const handleResetToDefault = () => {
    const defaultYear = new Date().getFullYear().toString();
    const defaultMonth = (new Date().getMonth() + 1)
      .toString()
      .padStart(2, "0");
    const defaultWeek = 1;

    localStorage.removeItem("checkinme_filter_year");
    localStorage.removeItem("checkinme_filter_month");
    localStorage.removeItem("checkinme_selected_week");

    setFilterYear(defaultYear);
    setFilterMonth(defaultMonth);
    setSelectedWeek(defaultWeek);

    loadWeekData(defaultYear, defaultMonth, defaultWeek);
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
    } catch (error) {
      console.error("Logout failed on server", error);
    } finally {
      logout();
      navigate("/login");
    }
  };

  const handleSaveWeek = async (summaryPayload) => {
    if (!planData?.id) {
      Swal.fire({
        icon: "warning",
        title: "Process",
        text: "Plan is still Process. Please wait a second and try again.",
        confirmButtonColor: "#f59e0b",
      });
      return;
    }

    try {
      const payloadToSend = {
        ...summaryPayload,
        week_number: Number(selectedWeek),
        start_date: planData?.start_date,
        end_date: planData?.end_date,
      };

      await apiService.updateWeeklyPlan(planData.id, payloadToSend);

      Swal.fire({
        icon: "success",
        title: "Saved!",
        text: `Week ${selectedWeek} saved!`,
        showConfirmButton: false,
        timer: 1500,
      });

      await fetchHistoryData();
      await loadWeekData(filterYear, filterMonth, selectedWeek);
    } catch (error) {
      console.error("Failed to save week", error);

      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: "Failed to save. Check browser network tab for validation errors.",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    content: () => componentRef.current,
    documentTitle: `Weekly_Action_Plan_Week_${selectedWeek}`,
    pageStyle: `
      @page {
        size: A4 landscape;
        margin: 5mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
          zoom: 78%; 
        }
      }
    `,
  });

  const handleExportPdf = async () => {
    const node = componentRef.current;
    if (!node) return;

    setIsExportingPdf(true);
    try {
      const rawCanvas = await html2canvas(node, {
        scale: RENDER_SCALE,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        windowWidth: node.scrollWidth,
        windowHeight: node.scrollHeight,
      });

      const fitRatio = Math.min(
        PAGE_MAX_WIDTH_PX / rawCanvas.width,
        PAGE_MAX_HEIGHT_PX / rawCanvas.height,
        1,
      );

      const drawWidth = Math.round(rawCanvas.width * fitRatio);
      const drawHeight = Math.round(rawCanvas.height * fitRatio);

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [PAGE_MAX_WIDTH_PX, PAGE_MAX_HEIGHT_PX],
        compress: true,
      });

      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, PAGE_MAX_WIDTH_PX, PAGE_MAX_HEIGHT_PX, "F");

      const imgData = rawCanvas.toDataURL("image/png");
      pdf.addImage(
        imgData,
        "PNG",
        (PAGE_MAX_WIDTH_PX - drawWidth) / 2,
        (PAGE_MAX_HEIGHT_PX - drawHeight) / 2,
        drawWidth,
        drawHeight,
      );

      pdf.save(`Weekly_Action_Plan_Week_${selectedWeek}.pdf`);
    } catch (error) {
      console.error("Failed to export PDF", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportWeeklyPng = async () => {
    const node = componentRef.current;
    if (!node) return;

    setIsExportingWeeklyPng(true);
    try {
      const rawCanvas = await html2canvas(node, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        windowWidth: node.scrollWidth,
        windowHeight: node.scrollHeight,
        logging: false,
      });

      const imgData = rawCanvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.href = imgData;
      link.download = `Weekly_Action_Plan_Week_${selectedWeek}.png`;
      link.click();
    } catch (error) {
      console.error("Failed to export PNG", error);
      alert("Failed to generate PNG. Please try again.");
    } finally {
      setIsExportingWeeklyPng(false);
    }
  };

  const handleExportDailyPng = async () => {
    const node = componentRef.current;
    if (!node) return;

    setIsExportingDailyPng(true);
    try {
      const rawCanvas = await html2canvas(node, {
        scale: RENDER_SCALE,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          const footer = clonedDoc.getElementById("weekly-footer-container");
          if (footer) {
            footer.style.display = "none";
          }
        },
      });

      const imgData = rawCanvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = imgData;
      link.download = `Daily_Action_Plan_Week_${selectedWeek}.png`;
      link.click();
    } catch (error) {
      console.error("Failed to export Daily PNG", error);
      alert("Failed to generate PNG. Please try again.");
    } finally {
      setIsExportingDailyPng(false);
    }
  };

  const handleSendWeeklyToTelegram = async ({
    week_number,
    month,
    caption,
  }) => {
    const node = componentRef.current;
    if (!node) return;

    try {
      const rawCanvas = await html2canvas(node, {
        scale: 1.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        windowWidth: node.scrollWidth,
        windowHeight: node.scrollHeight,
        logging: false,
      });

      rawCanvas.toBlob(
        async (blob) => {
          if (!blob) {
            alert("Failed to capture image snapshot.");
            return;
          }

          const formData = new FormData();
          formData.append("image", blob, "weekly_plan.png");
          formData.append("week_number", week_number);
          formData.append("month", month);
          formData.append("year", Number(filterYear));
          formData.append("caption", caption);

          try {
            const response =
              await apiService.sendWeeklyImagesToTelegram(formData);
            alert(
              response.message ||
                "Weekly report sent successfully to Telegram!",
            );
          } catch (err) {
            if (
              err.response?.status === 403 ||
              err.response?.data?.needs_linking
            ) {
              setPendingTelegramType("weekly-custom");
              setShowConnectModal(true);
            } else {
              throw err;
            }
          }
        },
        "image/jpeg",
        0.9,
      );
    } catch (err) {
      console.error("Failed to send weekly image report", err);
      if (err.response?.status !== 403) {
        alert(
          err.response?.data?.message || "Failed to send report to Telegram.",
        );
      }
    }
  };

  const handleSendDailyToTelegram = async (daysArray) => {
    const node = componentRef.current;
    if (!node) return;

    try {
      const rawCanvas = await html2canvas(node, {
        scale: 1.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          const footer = clonedDoc.getElementById("weekly-footer-container");
          if (footer) footer.style.display = "none";
        },
      });

      rawCanvas.toBlob(
        async (blob) => {
          if (!blob) {
            alert("Failed to capture image snapshot.");
            return;
          }

          const formData = new FormData();
          formData.append("image", blob, "daily_plan.png");
          formData.append("week_number", Number(selectedWeek));
          formData.append("year", Number(filterYear));
          formData.append("month", Number(filterMonth));
          formData.append("days", JSON.stringify(daysArray));

          try {
            const response =
              await apiService.sendDailyImagesToTelegram(formData);
            alert(
              response.message || "Daily image sent successfully to Telegram!",
            );
          } catch (err) {
            if (
              err.response?.status === 403 ||
              err.response?.data?.needs_linking
            ) {
              setPendingTelegramType("daily-custom");
              setShowConnectModal(true);
            } else {
              throw err;
            }
          }
        },
        "image/jpeg",
        0.9,
      );
    } catch (err) {
      console.error("Failed to send daily image report", err);
      if (err.response?.status !== 403) {
        alert(
          err.response?.data?.message || "Failed to send report to Telegram.",
        );
      }
    }
  };

  if (!planData || isLoadingWeek) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-cyan-500 font-medium dark:bg-slate-950 dark:text-cyan-400">
        <RingLoader color="#22d3ee" size={60} />
        <p>Loading...</p>
      </div>
    );
  }

  // Helper: Calculate Monday (YYYY-MM-DD) for a given Year, Month, and Week
  // Rule: Sunday is a holiday. If the 1st is Sunday (0), Week 1 starts on Monday the 2nd.
  function getMondayOfWeek(y, m, w) {
    const yearNum = Number(y);
    const monthNum = Number(m);

    const firstOfMonth = new Date(yearNum, monthNum - 1, 1);

    // If the 1st is Sunday (0), skip it and start on Monday the 2nd
    if (firstOfMonth.getDay() === 0) {
      firstOfMonth.setDate(2);
    }

    const dayOfWeek = firstOfMonth.getDay(); // 1 = Mon ... 6 = Sat
    const diffToMonday = 1 - dayOfWeek;
    const week1Monday = new Date(firstOfMonth);
    week1Monday.setDate(firstOfMonth.getDate() + diffToMonday);

    const targetMonday = new Date(week1Monday);
    targetMonday.setDate(week1Monday.getDate() + (Number(w) - 1) * 7);

    const yyyy = targetMonday.getFullYear();
    const mm = String(targetMonday.getMonth() + 1).padStart(2, "0");
    const dd = String(targetMonday.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  const nextMonth = Number(filterMonth) === 12 ? 1 : Number(filterMonth) + 1;
  const nextMonthYear =
    Number(filterMonth) === 12 ? Number(filterYear) + 1 : Number(filterYear);
  const hasFifthWeek =
    getMondayOfWeek(filterYear, filterMonth, 5) !==
    getMondayOfWeek(nextMonthYear, nextMonth, 1);

  return (
    <div className="min-h-[1000px] print:min-h-0 bg-gray-50 print:bg-white p-5 print:p-0 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TelegramConnectModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        onLinked={() => {
          setShowConnectModal(false);
          if (pendingTelegramType === "weekly-custom") {
            setIsWeeklyModalOpen(true);
          }
        }}
      />

      <ManageWeeksModal
        isOpen={showManageModal}
        onClose={() => setShowManageModal(false)}
        history={history}
        onDeleted={() => {
          fetchHistoryData();
          loadWeekData(filterYear, filterMonth, selectedWeek);
        }}
      />

      <SendDailyModal
        isOpen={isDailyModalOpen}
        onClose={() => setIsDailyModalOpen(false)}
        onSend={handleSendDailyToTelegram}
      />

      <SendWeeklyModal
        isOpen={isWeeklyModalOpen}
        onClose={() => setIsWeeklyModalOpen(false)}
        onSend={handleSendWeeklyToTelegram}
      />

      <div className="max-w-[1500px] mx-auto flex flex-wrap justify-end gap-2 mb-3 print:hidden items-center">
        <div className="flex items-center mr-auto gap-2">
          <label className="text-xs font-semibold text-gray-700 dark:text-slate-300">
            Filter Year:
          </label>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="h-8 text-xs border border-gray-300 rounded-md px-2 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[&>option]:bg-slate-900"
          >
            <option value="2025">2025</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>

          <label className="text-xs font-semibold text-gray-700 dark:text-slate-300">Month:</label>
          <select
            value={filterMonth}
            onChange={(e) => {
              setFilterMonth(e.target.value);
              setSelectedWeek(1); // Auto reset to Week 1 on month change
            }}
            className="h-8 text-xs border border-gray-300 rounded-md px-2 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[&>option]:bg-slate-900"
          >
            <option value="01">01 - January</option>
            <option value="02">02 - February</option>
            <option value="03">03 - March</option>
            <option value="04">04 - April</option>
            <option value="05">05 - May</option>
            <option value="06">06 - June</option>
            <option value="07">07 - July</option>
            <option value="08">08 - August</option>
            <option value="09">09 - September</option>
            <option value="10">10 - October</option>
            <option value="11">11 - November</option>
            <option value="12">12 - December</option>
          </select>

          <label className="text-xs font-semibold text-gray-700 ml-2 dark:text-slate-300">
            View Week:
          </label>
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(Number(e.target.value))}
            className="h-8 text-xs border border-gray-300 rounded-md shadow-sm px-2 bg-white font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[&>option]:bg-slate-900"
          >
            <option value={1}>Week 1</option>
            <option value={2}>Week 2</option>
            <option value={3}>Week 3</option>
            <option value={4}>Week 4</option>
            {hasFifthWeek && <option value={5}>Week 5</option>}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            className="h-8 text-xs border-gray-300 text-gray-700 hover:bg-gray-100 flex items-center gap-1 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            🔄 Refresh
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handlePrint}
          disabled={isExportingAny}
          className="h-8 text-xs text-blue-700 border-blue-600 hover:bg-blue-50 flex items-center gap-1 dark:border-blue-500/50 dark:text-blue-300 dark:hover:bg-blue-500/10"
        >
          Print Web
        </Button>

        {/* Telegram Dropdown */}
        <div className="relative">
          <Button
            variant="default"
            size="sm"
            onClick={() => setShowTelegramMenu(!showTelegramMenu)}
            disabled={isExportingAny}
            className="h-8 text-xs bg-sky-500 hover:bg-sky-600 text-white flex items-center gap-1 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            {isSendingTelegram ? "Sending..." : "Send to Telegram"}
          </Button>

          {showTelegramMenu && (
            <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded-md shadow-lg z-50 overflow-hidden dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
              <button
                onClick={() => {
                  setShowTelegramMenu(false);
                  setIsDailyModalOpen(true);
                }}
                className="w-full text-left px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-sky-50 transition dark:text-slate-300 dark:hover:bg-sky-500/10"
              >
                Send Daily Image
              </button>
              <button
                onClick={() => {
                  setShowTelegramMenu(false);
                  setIsWeeklyModalOpen(true);
                }}
                className="w-full text-left px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-sky-50 transition border-t border-gray-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-sky-500/10"
              >
                Send Weekly Image
              </button>
            </div>
          )}
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={handleExportDailyPng}
          disabled={isExportingAny}
          className="h-8 text-xs bg-orange-500 hover:bg-orange-600 text-white dark:bg-orange-600 dark:hover:bg-orange-500"
        >
          {isExportingDailyPng ? "Generating..." : "Daily Image"}
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handleExportWeeklyPng}
          disabled={isExportingAny}
          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white dark:hover:bg-emerald-500"
        >
          {isExportingWeeklyPng ? "Generating..." : "Weekly Image"}
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handleExportPdf}
          disabled={isExportingAny}
          className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white dark:hover:bg-blue-500"
        >
          {isExportingPdf ? "Generating..." : "Download PDF"}
        </Button>
      </div>

      <div
        ref={componentRef}
        className="bg-white mx-auto print:w-[277mm] print:overflow-hidden dark:bg-slate-900"
        style={{ width: "1400px", maxWidth: "100%" }}
      >
        <Card className="mx-auto p-6 bg-white shadow-sm rounded-none border-gray-300 print:shadow-none print:border-none print:p-0 print:break-inside-avoid dark:border-slate-800 dark:bg-slate-900">
          <WeeklyHeader planData={planData} currentWeekNumber={selectedWeek} />
          <ActionPlanGrid
            dailyMetrics={planData.daily_metrics}
          />

          <div id="weekly-footer-container">
            <WeeklyFooter
              planData={planData}
              onComplete={handleSaveWeek}
              currentWeekNumber={selectedWeek}
            />
          </div>
        </Card>
      </div>
    </div>
  );
};
