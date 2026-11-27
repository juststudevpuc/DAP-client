import { DailyRow } from './DailyRow';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getWeekdayForOffset = (startDate, offset, fallback) => {
    // Treat start_date as a calendar date so its weekday is independent of host timezone.
    const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startDate || '').slice(0, 10));
    if (!dateParts) return fallback;

    const year = Number(dateParts[1]);
    const month = Number(dateParts[2]);
    const day = Number(dateParts[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        month < 1 ||
        month > 12 ||
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return fallback;
    }

    date.setUTCDate(date.getUTCDate() + offset);
    return WEEKDAY_NAMES[date.getUTCDay()];
};

export const ActionPlanGrid = ({ dailyMetrics, startDate }) => {
    if (!dailyMetrics) return null;

    return (
        <div className="w-full border border-gray-800 mb-8">
            <table className="w-full text-left border-collapse">
                <thead className="bg-[#8faadc] text-black text-[10px] text-center">
                    <tr>
                        <th className="p-2 border border-gray-800 font-semibold w-10">Day</th> 
                        <th className="p-2 border border-gray-800 font-semibold w-[5%]">Training</th>
                        <th className="p-2 border border-gray-800 font-semibold w-[20%]">Onboarding</th>
                        <th className="p-2 border border-gray-800 font-semibold w-[5%]">Graduated</th>
                        <th className="p-2 border border-gray-800 font-semibold w-[50%]">Comment</th>
                    </tr>
                </thead>
                <tbody>
                    {dailyMetrics.map((dayData, index) => (
                        <DailyRow 
                            key={dayData.id ?? `metric-${dayData.day_name || index}`} 
                            dayData={dayData} 
                            dayName={getWeekdayForOffset(startDate, index, dayData.day_name)}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
};