import { DailyRow } from './DailyRow';

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const WEEKDAY_ALIASES = {
    mon: 'Mon',
    monday: 'Mon',
    tue: 'Tue',
    tues: 'Tue',
    tuesday: 'Tue',
    wed: 'Wed',
    wednesday: 'Wed',
    thu: 'Thu',
    thur: 'Thu',
    thurs: 'Thu',
    thursday: 'Thu',
    fri: 'Fri',
    friday: 'Fri',
    sat: 'Sat',
    saturday: 'Sat',
};

const getMetricDay = (metric) => {
    const rawDay = String(metric.day_name || metric.day || '').trim().toLowerCase();
    if (WEEKDAY_ALIASES[rawDay]) return WEEKDAY_ALIASES[rawDay];

    const recordDate = metric.record_date || metric.date;
    const dateParts = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(recordDate || ''));
    if (!dateParts) return null;

    const [, year, month, day] = dateParts;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (
        date.getUTCFullYear() !== Number(year) ||
        date.getUTCMonth() !== Number(month) - 1 ||
        date.getUTCDate() !== Number(day)
    ) {
        return null;
    }

    return ['Sun', ...WEEKDAY_NAMES][date.getUTCDay()] || null;
};

export const ActionPlanGrid = ({ dailyMetrics }) => {
    if (!Array.isArray(dailyMetrics)) return null;

    const orderedMetrics = dailyMetrics
        .map((dayData) => ({ dayData, dayName: getMetricDay(dayData) }))
        .filter(({ dayName }) => WEEKDAY_NAMES.includes(dayName))
        .sort(
            (a, b) =>
                WEEKDAY_NAMES.indexOf(a.dayName) - WEEKDAY_NAMES.indexOf(b.dayName),
        );

    return (
        <div className="w-full border border-gray-800 mb-8 dark:border-slate-700">
            <table className="w-full text-left border-collapse">
                <thead className="bg-[#8faadc] text-black text-[10px] text-center dark:bg-slate-800 dark:text-slate-200">
                    <tr>
                        <th className="p-2 border border-gray-800 font-semibold dark:border-slate-700 w-10">Day</th>
                        <th className="p-2 border border-gray-800 font-semibold dark:border-slate-700 w-[5%]">Training</th>
                        <th className="p-2 border border-gray-800 font-semibold dark:border-slate-700 w-[20%]">Onboarding</th>
                        <th className="p-2 border border-gray-800 font-semibold dark:border-slate-700 w-[5%]">Graduated</th>
                        <th className="p-2 border border-gray-800 font-semibold dark:border-slate-700 w-[50%]">Comment</th>
                    </tr>
                </thead>
                <tbody>
                    {orderedMetrics.map(({ dayData, dayName }) => (
                        <DailyRow 
                            key={dayData.id ?? `metric-${dayName}`}
                            dayData={dayData} 
                            dayName={dayName}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
};