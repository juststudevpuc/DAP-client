import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/api';
import useAuthStore from '../store/useAuthStore';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import {
    Activity,
    TrendingUp,
    TrendingDown,
    Calendar,
    BarChart3,
    Award,
    RefreshCw,
    Trophy,
} from 'lucide-react';

const SCORING_WEIGHTS = {
    training: {
        completed_training: 3,
        cancel_postpone: -1,
    },
    onboarding: {
        company_information: 1,
        system_analysis_80: 2,
        configure_hr: 2,
        provide_lesson_path: 2,
        success_onboarding: 5,
    },
    graduated: {
        provided_certificate: 3,
        provided_hr_policy: 2,
        provided_book: 2,
    },
};

const DAYS_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const RACE_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899'];
const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

const getUserDisplayName = (user) => {
    const name = user?.name || user?.user_name || user?.full_name || user?.display_name;
    return typeof name === 'string' && name.trim() ? name.trim() : null;
};

function computeDayScores(day, weights = SCORING_WEIGHTS) {
    const training =
        day.completed_training * weights.training.completed_training +
        day.cancel_postpone * weights.training.cancel_postpone;

    const onboarding =
        day.company_information * weights.onboarding.company_information +
        day.system_analysis_80 * weights.onboarding.system_analysis_80 +
        day.configure_hr * weights.onboarding.configure_hr +
        day.provide_lesson_path * weights.onboarding.provide_lesson_path +
        day.success_onboarding * weights.onboarding.success_onboarding;

    const graduated =
        day.provided_certificate * weights.graduated.provided_certificate +
        day.provided_hr_policy * weights.graduated.provided_hr_policy +
        day.provided_book * weights.graduated.provided_book;

    return {
        training,
        onboarding,
        graduated,
        total: training + onboarding + graduated,
    };
}

const RANKING_EXAMPLE_USERS = [
    {
        name: 'Sample Member A',
        completed_training: 12,
        expected_training: 15,
        cancel_postpone: 1,
        company_information: 3,
        system_analysis_80: 2,
        configure_hr: 2,
        provide_lesson_path: 1,
        success_onboarding: 2,
        provided_certificate: 1,
        provided_hr_policy: 2,
        provided_book: 1,
    },
    {
        name: 'Sample Member B',
        completed_training: 10,
        expected_training: 12,
        cancel_postpone: 0,
        company_information: 3,
        system_analysis_80: 2,
        configure_hr: 1,
        provide_lesson_path: 2,
        success_onboarding: 1,
        provided_certificate: 2,
        provided_hr_policy: 1,
        provided_book: 2,
    },
    {
        name: 'Sample Member C',
        completed_training: 15,
        expected_training: 20,
        cancel_postpone: 2,
        company_information: 2,
        system_analysis_80: 3,
        configure_hr: 2,
        provide_lesson_path: 1,
        success_onboarding: 1,
        provided_certificate: 1,
        provided_hr_policy: 1,
        provided_book: 1,
    },
];

const RANKING_EXAMPLE_FIELD_GROUPS = [
    {
        key: 'training',
        label: 'Training',
        fields: [
            { key: 'completed_training', label: 'Completed trainings' },
            { key: 'cancel_postpone', label: 'Cancelled / postponed' },
            { key: 'expected_training', label: 'Expected trainings' },
        ],
    },
    {
        key: 'onboarding',
        label: 'Onboarding',
        fields: [
            { key: 'company_information', label: 'Company information' },
            { key: 'system_analysis_80', label: 'System analysis (80%)' },
            { key: 'configure_hr', label: 'Configure HR' },
            { key: 'provide_lesson_path', label: 'Provide lesson path' },
            { key: 'success_onboarding', label: 'Successful onboarding' },
        ],
    },
    {
        key: 'graduated',
        label: 'Graduated',
        fields: [
            { key: 'provided_certificate', label: 'Certificates provided' },
            { key: 'provided_hr_policy', label: 'HR policies provided' },
            { key: 'provided_book', label: 'Books provided' },
        ],
    },
];

const RANKING_GROUP_STYLES = {
    training: {
        fieldset: 'border-indigo-100 bg-indigo-50/40 dark:border-indigo-500/20 dark:bg-indigo-500/10',
        legend: 'text-indigo-800 dark:text-indigo-300',
        badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
    },
    onboarding: {
        fieldset: 'border-sky-100 bg-sky-50/40 dark:border-sky-500/20 dark:bg-sky-500/10',
        legend: 'text-sky-800 dark:text-sky-300',
        badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    },
    graduated: {
        fieldset: 'border-emerald-100 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/10',
        legend: 'text-emerald-800 dark:text-emerald-300',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    },
};

const formatNumber = (value) =>
    Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });

const formatWeightBadge = (weight) => {
    if (weight === 0) return '0 pts';
    const sign = weight > 0 ? '+' : '−';
    const unit = Math.abs(weight) === 1 ? 'pt' : 'pts';
    return `${sign}${formatNumber(Math.abs(weight))} ${unit}`;
};

const getRankingExampleResults = (sampleUsers, weights) =>
    sampleUsers
        .map((user) => {
            const scores = computeDayScores(user, weights);
            const completionRate =
                user.expected_training > 0
                    ? user.completed_training / user.expected_training
                    : 0;
            return {
                ...user,
                ...scores,
                completionRate,
                completionPct: Math.round(completionRate * 100),
            };
        })
        .sort((a, b) => {
            if (b.total !== a.total) return b.total - a.total;
            return b.completionRate - a.completionRate;
        });

const getRankingFormulaExamples = (member, weights) => {
    const categories = RANKING_EXAMPLE_FIELD_GROUPS.map((group) => {
        const terms = group.fields
            .filter((field) => Object.hasOwn(weights[group.key], field.key))
            .map((field) => ({
                label: field.label,
                value: member[field.key],
                weight: weights[group.key][field.key],
            }));
        const joinTerms = (formatValue) =>
            terms
                .map((term, index) => {
                    const sign = term.weight < 0 ? '−' : '+';
                    const prefix = index === 0 ? (term.weight < 0 ? '−' : '') : ` ${sign} `;
                    return `${prefix}${formatValue(term)} × ${formatNumber(Math.abs(term.weight))}`;
                })
                .join('');
        const categoryScore = terms.reduce(
            (total, term) => total + term.value * term.weight,
            0
        );

        return {
            label: group.label,
            formula: joinTerms((term) => term.label),
            calculation: `${joinTerms((term) => formatNumber(term.value))} = ${formatNumber(categoryScore)} pts`,
        };
    });
    const scores = computeDayScores(member, weights);
    const completionRate =
        member.expected_training > 0
            ? member.completed_training / member.expected_training
            : 0;

    return [
        ...categories,
        {
            label: 'Total Points',
            formula: 'Training + Onboarding + Graduated',
            calculation: `${formatNumber(scores.training)} + ${formatNumber(scores.onboarding)} + ${formatNumber(scores.graduated)} = ${formatNumber(scores.total)} pts`,
        },
        {
            label: 'Completion %',
            formula: 'Completed trainings ÷ Expected trainings × 100',
            calculation: `${formatNumber(member.completed_training)} ÷ ${formatNumber(member.expected_training)} × 100 = ${Math.round(completionRate * 100)}%`,
        },
    ];
};

const getDayName = (metric) => {
    const rawDay = String(metric.day_name || metric.day || '').trim().toLowerCase();
    const dayNames = {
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
    if (dayNames[rawDay]) return dayNames[rawDay];

    const recordDate = metric.record_date || metric.date;
    if (!recordDate) return null;
    const parsedDate = new Date(`${String(recordDate).slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(parsedDate.getTime())) return null;
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parsedDate.getUTCDay()];
};

const toCount = (value) => {
    const count = Number(value);
    return Number.isFinite(count) ? count : 0;
};

const normalizeDailyMetrics = (dailyMetrics) =>
    (Array.isArray(dailyMetrics) ? dailyMetrics : [])
        .map((metric) => ({
            day: getDayName(metric),
            completed_training: toCount(metric.train_completed),
            expected_training: toCount(metric.train_expected),
            cancel_postpone: toCount(metric.train_cancel_delay),
            company_information: toCount(metric.onboard_company_info),
            system_analysis_80: toCount(metric.onboard_system_analysis),
            configure_hr: toCount(metric.onboard_configure_hr),
            provide_lesson_path: toCount(metric.onboard_provide_lesson),
            success_onboarding: toCount(metric.onboard_success),
            provided_certificate: toCount(metric.grad_certificate),
            provided_hr_policy: toCount(metric.grad_hr_policy),
            provided_book: toCount(metric.grad_book),
            comment: metric.comment || '',
        }))
        .filter((metric) => DAYS_ORDER.includes(metric.day))
        .sort((a, b) => DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day));

const getMondayOfWeek = (year, month, weekNumber) => {
    const firstOfMonth = new Date(year, month - 1, 1);
    if (firstOfMonth.getDay() === 0) firstOfMonth.setDate(2);

    const firstWeekMonday = new Date(firstOfMonth);
    firstWeekMonday.setDate(firstOfMonth.getDate() + 1 - firstOfMonth.getDay());
    const targetMonday = new Date(firstWeekMonday);
    targetMonday.setDate(firstWeekMonday.getDate() + (weekNumber - 1) * 7);
    return targetMonday;
};

const getWeeksInMonth = (year, month) => {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextMonthYear = month === 12 ? year + 1 : year;
    const fifthWeek = getMondayOfWeek(year, month, 5);
    const nextMonthFirstWeek = getMondayOfWeek(nextMonthYear, nextMonth, 1);
    return fifthWeek.getTime() === nextMonthFirstWeek.getTime() ? 4 : 5;
};

const getCurrentWeekPeriod = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const firstWeekMonday = getMondayOfWeek(year, month, 1);
    const currentDate = new Date(year, month - 1, date.getDate());
    const dayDifference = Math.floor(
        (Date.UTC(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()) -
            Date.UTC(
                firstWeekMonday.getFullYear(),
                firstWeekMonday.getMonth(),
                firstWeekMonday.getDate()
            )) /
            (24 * 60 * 60 * 1000)
    );
    return {
        year,
        month,
        weekNumber: Math.min(
            getWeeksInMonth(year, month),
            Math.max(1, Math.floor(dayDifference / 7) + 1)
        ),
    };
};

const getLastThreeMonths = (year, month) =>
    Array.from({ length: 3 }, (_, index) => {
        const monthDate = new Date(year, month - 1 - index, 1);
        return {
            year: monthDate.getFullYear(),
            month: monthDate.getMonth() + 1,
        };
    }).reverse();

const LeaderboardTooltip = ({ active, payload, label }) => {
    const { isDark } = useTheme();
    if (!active || !payload || !payload.length) return null;
    const row = payload[0].payload;
    const tooltipStyle = {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        color: isDark ? '#f1f5f9' : '#0f172a',
    };

    return (
        <div style={tooltipStyle} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{label}</p>
            <div className="mt-1.5 space-y-1 text-xs">
                <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
                    <span>Training:</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">{row.training} pts</span>
                </p>
                <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
                    <span>Onboarding:</span>
                    <span className="font-semibold text-sky-600 dark:text-sky-400">{row.onboarding} pts</span>
                </p>
                <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
                    <span>Graduated:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">{row.graduated} pts</span>
                </p>
                <div className="border-t border-slate-100 pt-1 dark:border-slate-700">
                    <p className="flex items-center justify-between gap-4 font-bold text-slate-900 dark:text-slate-100">
                        <span>Total Score:</span>
                        <span>{row.total} pts</span>
                    </p>
                    <p className="flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Training Completion:</span>
                        <span>{row.completionPct}%</span>
                    </p>
                </div>
            </div>
        </div>
    );
};

const WeeklyRaceTooltip = ({ active, payload, label }) => {
    const { isDark } = useTheme();
    if (!active || !payload || !payload.length) return null;
    const dayRow = payload[0].payload;
    const tooltipStyle = {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        color: isDark ? '#f1f5f9' : '#0f172a',
    };

    return (
        <div style={tooltipStyle} className="max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{label} — Cumulative Score</p>
            <div className="mt-1.5 space-y-2">
                {payload.map((entry) => {
                    const comment = dayRow.comments?.[entry.dataKey];
                    return (
                        <div key={entry.dataKey} className="text-xs">
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                                    <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: entry.color }}
                                    />
                                    {entry.name || entry.dataKey}
                                </span>
                                <span className="font-bold text-slate-900 dark:text-slate-100">{entry.value} pts</span>
                            </div>
                            {comment && (
                                <p className="mt-0.5 pl-3.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    “{comment}”
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const CustomTooltip = ({ active, payload, label }) => {
    const { isDark } = useTheme();
    if (!active || !payload || !payload.length) return null;
    const tooltipStyle = {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        color: isDark ? '#f1f5f9' : '#0f172a',
    };

    return (
        <div style={tooltipStyle} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {payload[0].value.toLocaleString()}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">inputs</span>
            </p>
        </div>
    );
};

export default function Dashboard() {
    const { isDark } = useTheme();
    const currentUser = useAuthStore((state) => state.user);
    const [rankingExampleUsers, setRankingExampleUsers] = useState(RANKING_EXAMPLE_USERS);
    const [rankingExampleWeights, setRankingExampleWeights] = useState(SCORING_WEIGHTS);
    const [isEditingRankingWeights, setIsEditingRankingWeights] = useState(false);
    const [selectedPeriod, setSelectedPeriod] = useState(getCurrentWeekPeriod);
    const [leaderboardScope, setLeaderboardScope] = useState('week');
    const [users, setUsers] = useState([]);
    const [isLoadingUsers, setIsLoadingUsers] = useState(true);
    const [userDirectoryError, setUserDirectoryError] = useState(null);
    const [competitionUsers, setCompetitionUsers] = useState([]);
    const [isLoadingWeek, setIsLoadingWeek] = useState(true);
    const [weekError, setWeekError] = useState(null);
    const [threeMonthLeaderboard, setThreeMonthLeaderboard] = useState([]);
    const [isLoadingThreeMonths, setIsLoadingThreeMonths] = useState(false);
    const [threeMonthError, setThreeMonthError] = useState(null);
    const canLoadUserDirectory =
        currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
    const { year, month, weekNumber } = selectedPeriod;
    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 6 }, (_, index) => currentYear - index);
    const weekOptions = Array.from(
        { length: getWeeksInMonth(year, month) },
        (_, index) => index + 1
    );
    const rankingExampleMember = rankingExampleUsers[0];
    const rankingExampleResults = getRankingExampleResults(
        rankingExampleUsers,
        rankingExampleWeights
    );
    const rankingFormulaExamples = getRankingFormulaExamples(
        rankingExampleMember,
        rankingExampleWeights
    );

    useEffect(() => {
        let isActive = true;
        const loadUsers = async () => {
            if (!canLoadUserDirectory) {
                setUsers([]);
                setIsLoadingUsers(false);
                return;
            }

            setIsLoadingUsers(true);
            setUserDirectoryError(null);
            try {
                const usersResponse = await apiService.getAllUsers();
                const userList = Array.isArray(usersResponse)
                    ? usersResponse
                    : Array.isArray(usersResponse?.users)
                      ? usersResponse.users
                      : Array.isArray(usersResponse?.data)
                        ? usersResponse.data
                        : null;

                if (!userList) {
                    throw new Error('The staff directory response was not a user list.');
                }
                if (isActive) setUsers(userList);
            } catch (error) {
                console.error('Failed to load dashboard users', error);
                if (isActive) {
                    setUsers([]);
                    setUserDirectoryError('The staff directory could not be loaded.');
                }
            } finally {
                if (isActive) setIsLoadingUsers(false);
            }
        };

        loadUsers();
        return () => {
            isActive = false;
        };
    }, [canLoadUserDirectory]);

    useEffect(() => {
        let isActive = true;
        const loadWeekData = async () => {
            if (!canLoadUserDirectory || isLoadingUsers || userDirectoryError) {
                if (!isLoadingUsers) setIsLoadingWeek(false);
                return;
            }
            if (users.length === 0) {
                setCompetitionUsers([]);
                setIsLoadingWeek(false);
                return;
            }

            setIsLoadingWeek(true);
            setWeekError(null);
            try {
                const userPlans = await Promise.all(
                    users.map(async (user) => {
                        const userId = user.id ?? user.user_id;
                        if (userId === undefined || userId === null) return null;

                        const response = await apiService.getMemberPlan({
                            user_id: userId,
                            year,
                            month,
                            week_number: weekNumber,
                        });
                        const days = normalizeDailyMetrics(response?.plan?.daily_metrics);
                        const name =
                            getUserDisplayName(response?.target_user) ||
                            getUserDisplayName(user);

                        if (!name || days.length === 0) return null;
                        return { userId, name, days };
                    })
                );

                if (isActive) {
                    setCompetitionUsers(userPlans.filter(Boolean));
                }
            } catch (error) {
                console.error('Failed to load selected week data', error);
                if (isActive) {
                    setCompetitionUsers([]);
                    setWeekError('Team performance data could not be loaded.');
                }
            } finally {
                if (isActive) setIsLoadingWeek(false);
            }
        };

        loadWeekData();
        return () => {
            isActive = false;
        };
    }, [canLoadUserDirectory, isLoadingUsers, userDirectoryError, users, year, month, weekNumber]);

    useEffect(() => {
        let isActive = true;
        const loadThreeMonthLeaderboard = async () => {
            if (leaderboardScope !== 'last3') {
                setIsLoadingThreeMonths(false);
                setThreeMonthError(null);
                return;
            }
            if (!canLoadUserDirectory || isLoadingUsers || userDirectoryError) {
                if (!isLoadingUsers) setIsLoadingThreeMonths(false);
                return;
            }
            if (users.length === 0) {
                setThreeMonthLeaderboard([]);
                setIsLoadingThreeMonths(false);
                return;
            }

            setIsLoadingThreeMonths(true);
            setThreeMonthError(null);
            try {
                const periods = getLastThreeMonths(year, month);
                const summaries = await Promise.all(
                    periods.map((period) =>
                        apiService.getCompanySummary({
                            year: period.year,
                            month: period.month,
                        })
                    )
                );
                const userDirectory = new Map(
                    users.map((user) => [
                        String(user.id ?? user.user_id),
                        user,
                    ])
                );
                const scoresByUser = new Map();

                summaries.forEach((summary) => {
                    const members = Array.isArray(summary?.members) ? summary.members : [];
                    members.forEach((member) => {
                        const userId = member.user_id ?? member.id;
                        if (userId === undefined || userId === null) return;
                        const directoryUser = userDirectory.get(String(userId));
                        const name =
                            getUserDisplayName(directoryUser) ||
                            getUserDisplayName(member);
                        if (!name) return;

                        const userKey = String(userId);
                        const entry = scoresByUser.get(userKey) || {
                            userId,
                            name,
                            training: 0,
                            onboarding: 0,
                            graduated: 0,
                            completedTraining: 0,
                            expectedTraining: 0,
                        };
                        const categoryTotals = member.category_totals || {};
                        const graduationBreakdown = member.graduation_breakdown || {};
                        const completedTraining = toCount(member.actual_training);

                        entry.training +=
                            completedTraining * SCORING_WEIGHTS.training.completed_training +
                            toCount(member.delays_cancels) *
                                SCORING_WEIGHTS.training.cancel_postpone;
                        entry.onboarding +=
                            toCount(categoryTotals['Company Information']) *
                                SCORING_WEIGHTS.onboarding.company_information +
                            toCount(categoryTotals['System Analysis']) *
                                SCORING_WEIGHTS.onboarding.system_analysis_80 +
                            toCount(categoryTotals['Configure HR Policy']) *
                                SCORING_WEIGHTS.onboarding.configure_hr +
                            toCount(categoryTotals['Provide Lesson (Path)']) *
                                SCORING_WEIGHTS.onboarding.provide_lesson_path +
                            toCount(member.actual_onboarding) *
                                SCORING_WEIGHTS.onboarding.success_onboarding;
                        entry.graduated +=
                            toCount(graduationBreakdown.certificate) *
                                SCORING_WEIGHTS.graduated.provided_certificate +
                            toCount(graduationBreakdown.hr_policy) *
                                SCORING_WEIGHTS.graduated.provided_hr_policy +
                            toCount(graduationBreakdown.book) *
                                SCORING_WEIGHTS.graduated.provided_book;
                        entry.completedTraining += completedTraining;
                        entry.expectedTraining += toCount(
                            member.expected_training ?? member.target_training
                        );
                        scoresByUser.set(userKey, entry);
                    });
                });

                const leaderboard = Array.from(scoresByUser.values())
                    .map((user) => {
                        const total = user.training + user.onboarding + user.graduated;
                        const completionRate =
                            user.expectedTraining > 0
                                ? user.completedTraining / user.expectedTraining
                                : 0;
                        return {
                            ...user,
                            total,
                            completionRate,
                            completionPct: Math.round(completionRate * 100),
                        };
                    })
                    .sort((a, b) => {
                        if (b.total !== a.total) return b.total - a.total;
                        return b.completionRate - a.completionRate;
                    });

                if (isActive) setThreeMonthLeaderboard(leaderboard);
            } catch (error) {
                console.error('Failed to load three-month team summary', error);
                if (isActive) {
                    setThreeMonthLeaderboard([]);
                    setThreeMonthError('Three-month team performance data could not be loaded.');
                }
            } finally {
                if (isActive) setIsLoadingThreeMonths(false);
            }
        };

        loadThreeMonthLeaderboard();
        return () => {
            isActive = false;
        };
    }, [
        canLoadUserDirectory,
        isLoadingUsers,
        leaderboardScope,
        month,
        userDirectoryError,
        users,
        year,
    ]);

    const dailyInputData = DAYS_ORDER.map((dayName) => {
        const dailyInputs = competitionUsers.reduce((sum, user) => {
            const day = user.days.find((entry) => entry.day === dayName);
            if (!day) return sum;

            return (
                sum +
                day.completed_training +
                day.expected_training +
                day.cancel_postpone +
                day.company_information +
                day.system_analysis_80 +
                day.configure_hr +
                day.provide_lesson_path +
                day.success_onboarding +
                day.provided_certificate +
                day.provided_hr_policy +
                day.provided_book
            );
        }, 0);

        return { name: dayName, inputCount: dailyInputs };
    }).filter((entry) =>
        competitionUsers.some((user) => user.days.some((day) => day.day === entry.name))
    );

    const filteredData = dailyInputData;

    const totalInputs = filteredData.reduce((sum, item) => sum + item.inputCount, 0);
    const averageInputs = filteredData.length
        ? Math.round(totalInputs / filteredData.length)
        : 0;
    const peakEntry = filteredData.reduce(
        (max, item) => (!max || item.inputCount > max.inputCount ? item : max),
        null
    );
    const latestCount = filteredData.length
        ? filteredData[filteredData.length - 1].inputCount
        : 0;
    const previousCount =
        filteredData.length > 1
            ? filteredData[filteredData.length - 2].inputCount
            : latestCount;
    const growthPct =
        previousCount > 0
            ? Math.round(((latestCount - previousCount) / previousCount) * 100)
            : 0;
    const weeklyLeaderboardData = competitionUsers.map((user) => {
        let training = 0;
        let onboarding = 0;
        let graduated = 0;
        let completedTraining = 0;
        let expectedTraining = 0;

        user.days.forEach((day) => {
            const scores = computeDayScores(day);
            training += scores.training;
            onboarding += scores.onboarding;
            graduated += scores.graduated;
            completedTraining += day.completed_training;
            expectedTraining += day.expected_training;
        });

        const total = training + onboarding + graduated;
        const completionRate =
            expectedTraining > 0 ? completedTraining / expectedTraining : 0;

        return {
            userId: user.userId,
            name: user.name,
            training,
            onboarding,
            graduated,
            total,
            completionRate,
            completionPct: Math.round(completionRate * 100),
            days: user.days,
        };
    }).sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return b.completionRate - a.completionRate;
    });

    const leaderboardData =
        leaderboardScope === 'last3' ? threeMonthLeaderboard : weeklyLeaderboardData;
    const isLoadingLeaderboard =
        leaderboardScope === 'last3' ? isLoadingThreeMonths : isLoadingWeek || isLoadingUsers;
    const leaderboardError =
        userDirectoryError || (leaderboardScope === 'last3' ? threeMonthError : weekError);
    const isLoadingWeeklyRace = isLoadingWeek || isLoadingUsers;
    const weeklyRaceError = userDirectoryError || weekError;
    const top5Users = weeklyLeaderboardData.slice(0, 5);
    const cumulativeByUser = Object.fromEntries(top5Users.map((user) => [user.userId, 0]));
    const leaderboardPeriodLabel =
        leaderboardScope === 'last3'
            ? `Last 3 months through ${MONTH_NAMES[month - 1]} ${year}`
            : `Week ${weekNumber}, ${MONTH_NAMES[month - 1]} ${year}`;
    const leaderboardEmptyMessage = canLoadUserDirectory
        ? `No real input records were found for ${leaderboardPeriodLabel}.`
        : 'Team performance data is available to admin users.';
    const weeklyRaceEmptyMessage = canLoadUserDirectory
        ? `No real Mon–Sat input records were found for Week ${weekNumber}, ${MONTH_NAMES[month - 1]} ${year}.`
        : 'Team performance data is available to admin users.';

    const weeklyRaceData = DAYS_ORDER.map((dayName) => {
        const row = { day: dayName, comments: {} };
        top5Users.forEach((user) => {
            const dayEntry = user.days.find((d) => d.day === dayName);
            if (dayEntry) {
                cumulativeByUser[user.userId] += computeDayScores(dayEntry).total;
                row.comments[user.userId] = dayEntry.comment;
            }
            row[user.userId] = cumulativeByUser[user.userId];
        });
        return row;
    });

    const kpiCards = [
        {
            label: 'Total Inputs',
            value: totalInputs.toLocaleString(),
            trend: `Week ${weekNumber}`,
            context: `${MONTH_NAMES[month - 1]} ${year}`,
            positive: true,
            icon: Activity,
            iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
        },
        {
            label: 'Daily Average',
            value: averageInputs.toLocaleString(),
            trend: 'Average',
            context: 'per recorded day',
            positive: true,
            icon: BarChart3,
            iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
        },
        {
            label: 'Peak Day',
            value: peakEntry
                ? `${peakEntry.inputCount.toLocaleString()} (${peakEntry.name})`
                : '—',
            trend: 'Highest',
            context: 'recorded activity',
            positive: true,
            icon: Award,
            iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
        },
        {
            label: 'Latest Day Inputs',
            value: `${latestCount.toLocaleString()}`,
            trend: `${growthPct >= 0 ? '+' : ''}${growthPct}%`,
            context: 'vs previous day',
            positive: growthPct >= 0,
            icon: growthPct >= 0 ? TrendingUp : TrendingDown,
            iconBg:
                growthPct >= 0
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
        },
    ];

    const chartGridColor = isDark ? '#1e293b' : '#f1f5f9';
    const chartAxisColor = isDark ? '#94a3b8' : '#64748b';
    const chartCursorColor = isDark ? '#334155' : '#cbd5e1';
    const chartDotStroke = isDark ? '#0f172a' : '#ffffff';
    const chartActiveDotStroke = isDark ? '#312e81' : '#e0e7ff';

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                {/* Page Header */}
                <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                            Dashboard
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Team performance for Week {weekNumber}, {MONTH_NAMES[month - 1]} {year}.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 shadow-xs">
                            <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                            <select
                                aria-label="Select year"
                                value={year}
                                onChange={(event) => {
                                    setIsLoadingWeek(true);
                                    if (leaderboardScope === 'last3') {
                                        setIsLoadingThreeMonths(true);
                                    }
                                    setSelectedPeriod((period) => ({
                                        ...period,
                                        year: Number(event.target.value),
                                        weekNumber: 1,
                                    }));
                                }}
                                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none dark:text-slate-200 dark:[&>option]:bg-slate-900"
                            >
                                {yearOptions.map((optionYear) => (
                                    <option key={optionYear} value={optionYear}>
                                        {optionYear}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Select month"
                                value={month}
                                onChange={(event) => {
                                    setIsLoadingWeek(true);
                                    if (leaderboardScope === 'last3') {
                                        setIsLoadingThreeMonths(true);
                                    }
                                    setSelectedPeriod((period) => ({
                                        ...period,
                                        month: Number(event.target.value),
                                        weekNumber: 1,
                                    }));
                                }}
                                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none dark:text-slate-200 dark:[&>option]:bg-slate-900"
                            >
                                {MONTH_NAMES.map((monthName, index) => (
                                    <option key={monthName} value={index + 1}>
                                        {monthName}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Select week"
                                value={weekNumber}
                                onChange={(event) => {
                                    setIsLoadingWeek(true);
                                    setSelectedPeriod((period) => ({
                                        ...period,
                                        weekNumber: Number(event.target.value),
                                    }));
                                }}
                                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none dark:text-slate-200 dark:[&>option]:bg-slate-900"
                            >
                                {weekOptions.map((week) => (
                                    <option key={week} value={week}>
                                        Week {week}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 shadow-xs">
                            <label className="mr-2 text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="leaderboard-period">
                                Leaderboard
                            </label>
                            <select
                                id="leaderboard-period"
                                value={leaderboardScope}
                                onChange={(event) => {
                                    const nextScope = event.target.value;
                                    if (nextScope === 'last3') setIsLoadingThreeMonths(true);
                                    setLeaderboardScope(nextScope);
                                }}
                                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none dark:text-slate-200 dark:[&>option]:bg-slate-900"
                            >
                                <option value="week">Selected week</option>
                                <option value="last3">Last 3 months</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setSelectedPeriod(getCurrentWeekPeriod());
                                setLeaderboardScope('week');
                                setIsLoadingWeek(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 dark:active:bg-slate-800"
                        >
                            <RefreshCw className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            Reset
                        </button>
                    </div>
                </header>

                {/* KPI Summary Cards */}
                <section
                    aria-label="Key metrics"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6"
                >
                    {kpiCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.label}
                                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                            {card.label}
                                        </p>
                                        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                                            {card.value}
                                        </p>
                                    </div>
                                    <div
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}
                                    >
                                        <Icon className="h-5 w-5" />
                                    </div>
                                </div>

                                <div className="mt-4 flex items-center gap-2">
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            card.positive
                                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                        }`}
                                    >
                                        {card.trend}
                                    </span>
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                        {card.context}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* Charts Section */}
                <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs sm:p-6">
                    <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                Daily Team Input Activity
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Actual daily inputs for Week {weekNumber}, {MONTH_NAMES[month - 1]} {year}
                            </p>
                        </div>
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            <span className="h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                            Input Count
                        </span>
                    </div>

                    {isLoadingWeeklyRace ? (
                        <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                            Loading real team input records…
                        </div>
                    ) : weeklyRaceError ? (
                        <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-rose-200 bg-rose-50/50 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                            {weeklyRaceError}
                        </div>
                    ) : filteredData.length === 0 ? (
                        <div className="flex h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-center dark:border-slate-800 dark:bg-slate-800/40">
                            <BarChart3 className="h-8 w-8 text-slate-400 dark:text-slate-500" />
                            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                                {weeklyRaceEmptyMessage}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Data will appear after real inputs are recorded for this week.
                            </p>
                        </div>
                    ) : (
                        <div className="h-[320px] w-full min-w-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart
                                    data={filteredData}
                                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke={chartGridColor}
                                        strokeOpacity={0.7}
                                    />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: chartAxisColor, fontSize: 12 }}
                                        dy={8}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: chartAxisColor, fontSize: 12 }}
                                    />
                                    <Tooltip
                                        content={<CustomTooltip />}
                                        cursor={{ stroke: chartCursorColor, strokeWidth: 1 }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="inputCount"
                                        stroke="#4F46E5"
                                        strokeWidth={2.5}
                                        dot={{ r: 4, fill: '#4F46E5', strokeWidth: 2, stroke: chartDotStroke }}
                                        activeDot={{ r: 6, fill: '#4F46E5', stroke: chartActiveDotStroke, strokeWidth: 4 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </section>

                <section aria-label="User Competition & Performance" className="space-y-4">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                            User Competition &amp; Performance
                        </h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Weekly team scores from Monday through Saturday, weighted by training,
                            onboarding, and graduation activity.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                        <div className="min-w-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs sm:p-6">
                            <div className="mb-5 flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                                    <Trophy className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        Ranked Leaderboard
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {leaderboardPeriodLabel} — sorted by total score, with
                                        training completion as the tie-breaker.
                                    </p>
                                </div>
                            </div>

                            {isLoadingLeaderboard ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                                    Loading real team input records…
                                </div>
                            ) : leaderboardError ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-rose-200 bg-rose-50/50 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                                    {leaderboardError}
                                </div>
                            ) : leaderboardData.length === 0 ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                                    {leaderboardEmptyMessage}
                                </div>
                            ) : (
                                <div
                                    className="w-full min-w-0"
                                    style={{
                                        height: Math.max(320, leaderboardData.length * 52),
                                    }}
                                >
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={leaderboardData}
                                            layout="vertical"
                                            margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                                        >
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                horizontal={false}
                                                stroke={chartGridColor}
                                                strokeOpacity={0.7}
                                            />
                                            <XAxis
                                                type="number"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: chartAxisColor, fontSize: 12 }}
                                            />
                                            <YAxis
                                                type="category"
                                                dataKey="name"
                                                reversed
                                                width={132}
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: chartAxisColor, fontSize: 12 }}
                                            />
                                            <Tooltip content={<LeaderboardTooltip />} />
                                            <Legend
                                                wrapperStyle={{ fontSize: 12, paddingTop: 12, color: chartAxisColor }}
                                            />
                                            <Bar
                                                dataKey="training"
                                                name="Training"
                                                stackId="score"
                                                fill="#4F46E5"
                                            />
                                            <Bar
                                                dataKey="onboarding"
                                                name="Onboarding"
                                                stackId="score"
                                                fill="#0EA5E9"
                                            />
                                            <Bar
                                                dataKey="graduated"
                                                name="Graduated"
                                                stackId="score"
                                                fill="#10B981"
                                                radius={[0, 4, 4, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>

                        <div className="min-w-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs sm:p-6">
                            <div className="mb-5">
                                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                    Weekly Race
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Week {weekNumber}, {MONTH_NAMES[month - 1]} {year}: daily
                                    cumulative score for the top five. Hover a day to see its
                                    comment.
                                </p>
                            </div>

                            {isLoadingWeeklyRace ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                                    Loading real team input records…
                                </div>
                            ) : weeklyRaceError ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-rose-200 bg-rose-50/50 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                                    {weeklyRaceError}
                                </div>
                            ) : top5Users.length === 0 ? (
                                <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                                    {weeklyRaceEmptyMessage}
                                </div>
                            ) : (
                                <div className="h-[320px] w-full min-w-0">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart
                                            data={weeklyRaceData}
                                            margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                                        >
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                vertical={false}
                                                stroke={chartGridColor}
                                                strokeOpacity={0.7}
                                            />
                                            <XAxis
                                                dataKey="day"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: chartAxisColor, fontSize: 12 }}
                                                dy={8}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: chartAxisColor, fontSize: 12 }}
                                            />
                                            <Tooltip content={<WeeklyRaceTooltip />} />
                                            <Legend
                                                wrapperStyle={{ fontSize: 12, paddingTop: 12, color: chartAxisColor }}
                                            />
                                            {top5Users.map((user, index) => (
                                                <Line
                                                    key={user.userId}
                                                    type="monotone"
                                                    dataKey={String(user.userId)}
                                                    name={user.name}
                                                    stroke={RACE_COLORS[index % RACE_COLORS.length]}
                                                    strokeWidth={2.5}
                                                    dot={{
                                                        r: 3,
                                                        fill: RACE_COLORS[index % RACE_COLORS.length],
                                                        strokeWidth: 2,
                                                        stroke: chartDotStroke,
                                                    }}
                                                    activeDot={{
                                                        r: 5,
                                                        fill: RACE_COLORS[index % RACE_COLORS.length],
                                                        stroke: chartActiveDotStroke,
                                                        strokeWidth: 3,
                                                    }}
                                                />
                                            ))}
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs sm:p-6">
                        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                                    <BarChart3 className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        Ranking &amp; Performance Example
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Change the sample values to see the scoring formula and ranking
                                        update instantly. These are example values, not live data.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-expanded={isEditingRankingWeights}
                                onClick={() =>
                                    setIsEditingRankingWeights((isEditing) => !isEditing)
                                }
                                className="shrink-0 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-indigo-500/40 dark:text-indigo-300 dark:hover:bg-indigo-500/15"
                            >
                                {isEditingRankingWeights ? 'Done Editing' : 'Edit Weights'}
                            </button>
                        </div>

                        <form
                            aria-label="Sample ranking form"
                            className="space-y-5"
                            onSubmit={(event) => event.preventDefault()}
                        >
                            <div className="grid gap-5 md:grid-cols-3">
                                {RANKING_EXAMPLE_FIELD_GROUPS.map((group) => (
                                    <fieldset
                                        key={group.key}
                                        className={`space-y-3 rounded-xl border p-4 ${RANKING_GROUP_STYLES[group.key].fieldset}`}
                                    >
                                        <legend
                                            className={`mb-1 px-1 text-sm font-semibold ${RANKING_GROUP_STYLES[group.key].legend}`}
                                        >
                                            {group.label}
                                        </legend>
                                        {group.fields.map((field) => {
                                            const fieldWeight = Object.hasOwn(
                                                rankingExampleWeights[group.key],
                                                field.key
                                            )
                                                ? rankingExampleWeights[group.key][field.key]
                                                : null;
                                            const inputId = `ranking-example-${field.key}`;

                                            return (
                                                <div key={field.key}>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <label
                                                            htmlFor={inputId}
                                                            className="text-xs font-medium text-slate-700 dark:text-slate-300"
                                                        >
                                                            {field.label}
                                                        </label>
                                                        <span
                                                            title={
                                                                fieldWeight === null
                                                                    ? 'Used for completion percentage, not points'
                                                                    : 'Points awarded or deducted per activity'
                                                            }
                                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${fieldWeight === null ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : RANKING_GROUP_STYLES[group.key].badge}`}
                                                        >
                                                            {fieldWeight === null
                                                                ? '0 pts'
                                                                : formatWeightBadge(fieldWeight)}
                                                        </span>
                                                    </div>
                                                    <input
                                                        id={inputId}
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        value={rankingExampleMember[field.key]}
                                                        onChange={(event) => {
                                                            const value = Number(event.target.value);
                                                            setRankingExampleUsers((sampleUsers) =>
                                                                sampleUsers.map((user, index) =>
                                                                    index === 0
                                                                        ? {
                                                                              ...user,
                                                                              [field.key]: Number.isFinite(
                                                                                  value
                                                                              )
                                                                                  ? Math.max(0, value)
                                                                                  : 0,
                                                                          }
                                                                        : user
                                                                )
                                                            );
                                                        }}
                                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-indigo-500/20"
                                                    />
                                                    {isEditingRankingWeights &&
                                                        fieldWeight !== null && (
                                                            <label
                                                                htmlFor={`${inputId}-weight`}
                                                                className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
                                                            >
                                                                Weight
                                                                <input
                                                                    id={`${inputId}-weight`}
                                                                    type="number"
                                                                    step="0.5"
                                                                    value={fieldWeight}
                                                                    onChange={(event) => {
                                                                        const value = Number(
                                                                            event.target.value
                                                                        );
                                                                        if (!Number.isFinite(value))
                                                                            return;
                                                                        setRankingExampleWeights(
                                                                            (weights) => ({
                                                                                ...weights,
                                                                                [group.key]: {
                                                                                    ...weights[
                                                                                        group.key
                                                                                    ],
                                                                                    [field.key]: value,
                                                                                },
                                                                            })
                                                                        );
                                                                    }}
                                                                    className="w-20 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-indigo-500/20"
                                                                />
                                                                pts / activity
                                                            </label>
                                                        )}
                                                </div>
                                            );
                                        })}
                                    </fieldset>
                                ))}
                            </div>
                        </form>

                        <section
                            aria-label="Scoring formula"
                            className="mt-6 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/10"
                        >
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                Scoring Formula
                            </h4>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Step-by-step example using {rankingExampleMember.name} and the current
                                example weights.
                            </p>
                            <dl className="mt-4 grid gap-3 md:grid-cols-2">
                                {rankingFormulaExamples.map((item) => {
                                    const groupStyle =
                                        RANKING_GROUP_STYLES[item.label.toLowerCase()];
                                    return (
                                        <div
                                            key={item.label}
                                            className={`rounded-lg border p-3 ${groupStyle ? groupStyle.fieldset : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
                                        >
                                            <dt
                                                className={`text-sm font-semibold ${groupStyle ? groupStyle.legend : 'text-slate-800 dark:text-slate-200'}`}
                                            >
                                                {item.label}
                                            </dt>
                                            <dd className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                                <span className="font-medium">Formula: </span>
                                                {item.formula}
                                            </dd>
                                            <dd className="mt-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                                <span className="text-slate-500 dark:text-slate-400">Example: </span>
                                                {item.calculation}
                                            </dd>
                                        </div>
                                    );
                                })}
                            </dl>
                        </section>

                        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                    Example calculated ranking
                                </h4>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    Ranked by total points; training completion breaks ties.
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        <tr>
                                            <th scope="col" className="px-4 py-3">Rank</th>
                                            <th scope="col" className="px-4 py-3">Example member</th>
                                            <th scope="col" className="px-4 py-3">Training</th>
                                            <th scope="col" className="px-4 py-3">Onboarding</th>
                                            <th scope="col" className="px-4 py-3">Graduated</th>
                                            <th scope="col" className="px-4 py-3">Total</th>
                                            <th scope="col" className="px-4 py-3">Completion</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {rankingExampleResults.map((result, index) => (
                                            <tr key={result.name} className="text-slate-700 dark:text-slate-300">
                                                <td className="px-4 py-3 font-semibold text-indigo-700 dark:text-indigo-300">
                                                    #{index + 1}
                                                </td>
                                                <td className="px-4 py-3 font-medium">{result.name}</td>
                                                <td className="px-4 py-3">{result.training} pts</td>
                                                <td className="px-4 py-3">{result.onboarding} pts</td>
                                                <td className="px-4 py-3">{result.graduated} pts</td>
                                                <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                                                    {result.total} pts
                                                </td>
                                                <td className="px-4 py-3">{result.completionPct}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
