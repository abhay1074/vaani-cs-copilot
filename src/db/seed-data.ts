import { addDays, lastFullWeekStart } from "@/lib/dates";
import type { accounts, checkIns, feedback, issues, weeklyMetrics } from "./schema";

// Everything in this file is made up for the demo. No real customers,
// call data or quotes. Dates are relative to the day the data is seeded.

const OWNER = "Abhay";

type Week = [calls: number, answeredPct: number, handoffPct: number, avgCallSeconds: number];
type SeedAccount = Omit<typeof accounts.$inferInsert, "owner" | "goLiveDate"> & {
  liveDaysAgo: number;
  weeks: Week[]; // oldest first, 8 per account
};

const seedAccounts: SeedAccount[] = [
  {
    // Story: sliding. Volume and answer rate falling, handoffs climbing.
    id: "sample-admissions",
    name: "Sample Admissions Co",
    useCase: "Education admissions",
    callDirection: "both",
    languages: ["Hindi", "English"],
    repeatCallers: true,
    liveDaysAgo: 142,
    weeks: [
      [5200, 71, 12, 96], [5150, 70, 13, 97], [5080, 70, 15, 99], [4900, 68, 17, 102],
      [4700, 67, 19, 104], [4450, 65, 22, 108], [4200, 64, 25, 111], [3440, 56, 29, 118],
    ],
  },
  {
    // Story: growing fast.
    id: "sample-realty",
    name: "Sample Realty Group",
    useCase: "Outbound sales",
    callDirection: "outbound",
    languages: ["Hindi", "English", "Marathi"],
    repeatCallers: false,
    liveDaysAgo: 98,
    weeks: [
      [1800, 61, 11, 121], [1950, 62, 11, 124], [2200, 62, 10, 126], [2550, 63, 10, 129],
      [2900, 64, 9, 131], [3400, 64, 9, 134], [4100, 65, 9, 136], [5200, 66, 8, 138],
    ],
  },
  {
    // Story: steady.
    id: "sample-motors",
    name: "Sample Motors",
    useCase: "Inbound sales",
    callDirection: "inbound",
    languages: ["Hindi", "Tamil", "English"],
    repeatCallers: false,
    liveDaysAgo: 210,
    weeks: [
      [2600, 92, 10, 88], [2620, 93, 9, 87], [2580, 92, 10, 88], [2640, 93, 10, 89],
      [2610, 92, 9, 88], [2630, 93, 9, 87], [2600, 92, 10, 88], [2625, 93, 9, 88],
    ],
  },
  {
    id: "sample-staffing",
    name: "Sample Staffing Partners",
    useCase: "Candidate screening",
    callDirection: "outbound",
    languages: ["English", "Hindi"],
    repeatCallers: false,
    liveDaysAgo: 120,
    weeks: [
      [1500, 68, 13, 165], [1540, 68, 14, 168], [1490, 67, 14, 170], [1530, 68, 15, 172],
      [1560, 67, 16, 171], [1510, 68, 17, 174], [1550, 67, 17, 175], [1570, 67, 18, 176],
    ],
  },
  {
    id: "sample-lending",
    name: "Sample Lending Services",
    useCase: "Payment reminders",
    callDirection: "outbound",
    languages: ["Hindi"],
    repeatCallers: true,
    liveDaysAgo: 75,
    weeks: [
      [8200, 55, 6, 48], [8350, 54, 6, 47], [8300, 54, 7, 49], [8400, 53, 7, 48],
      [8250, 53, 7, 47], [8300, 53, 8, 48], [8200, 53, 8, 47], [7150, 52, 8, 47],
    ],
  },
  {
    id: "sample-coaching",
    name: "Sample Coaching Classes",
    useCase: "Education admissions",
    callDirection: "both",
    languages: ["Hindi", "English", "Telugu"],
    repeatCallers: true,
    liveDaysAgo: 165,
    weeks: [
      [1900, 74, 12, 102], [1940, 74, 12, 101], [1980, 75, 11, 103], [2010, 75, 11, 102],
      [2050, 75, 11, 104], [2080, 76, 10, 103], [2120, 76, 10, 105], [2160, 76, 10, 104],
    ],
  },
  {
    id: "sample-insurance",
    name: "Sample Insurance Desk",
    useCase: "Outbound sales",
    callDirection: "outbound",
    languages: ["Hindi", "Bengali"],
    repeatCallers: false,
    liveDaysAgo: 84,
    weeks: [
      [3100, 66, 14, 109], [3150, 66, 14, 110], [3080, 65, 15, 111], [3200, 66, 16, 112],
      [3180, 65, 16, 112], [3220, 66, 17, 113], [3190, 65, 18, 114], [3150, 58, 19, 114],
    ],
  },
  {
    id: "sample-supplies",
    name: "Sample Clinic Supplies",
    useCase: "Inbound sales",
    callDirection: "inbound",
    languages: ["English", "Kannada"],
    repeatCallers: true,
    liveDaysAgo: 190,
    weeks: [
      [980, 90, 12, 94], [1010, 90, 12, 95], [1000, 91, 13, 94], [1030, 90, 12, 96],
      [1040, 91, 12, 95], [1060, 91, 11, 94], [1050, 91, 12, 95], [1080, 91, 11, 94],
    ],
  },
];

type Dated<T, K extends string> = Omit<T, K> & { daysAgo: number };

// Two accounts (Lending, Insurance) have no check-in logged, on purpose.
const seedCheckIns: Dated<typeof checkIns.$inferInsert, "date" | "owner">[] = [
  { accountId: "sample-admissions", daysAgo: 12, channel: "call", summary: "Counsellors say more parents are asking to speak to a person. They are not sure why.", nextStep: "Pull the top handoff reasons and share them." },
  { accountId: "sample-realty", daysAgo: 3, channel: "meeting", summary: "Two new projects launching, so call volume will keep rising. Team is happy with lead quality.", nextStep: "Talk through how missed callbacks are handled today." },
  { accountId: "sample-motors", daysAgo: 2, channel: "WhatsApp", summary: "Quiet week, nothing blocking. Showroom team likes the call summaries.", nextStep: "Check in again next week as usual." },
  { accountId: "sample-staffing", daysAgo: 9, channel: "email", summary: "Recruiters want screening results in their own hiring tool.", nextStep: "Write up the request with an example record." },
  { accountId: "sample-coaching", daysAgo: 5, channel: "call", summary: "New batch enquiries are steady. Asked how repeat callers are recognised.", nextStep: "Send a short note on context from past calls." },
  { accountId: "sample-supplies", daysAgo: 4, channel: "WhatsApp", summary: "Confirmed the festival-week greeting worked. No complaints.", nextStep: "Ask for a reorder-call example next time." },
];

const seedIssues: (Dated<typeof issues.$inferInsert, "createdAt" | "startedAt"> & { startedDaysAgo: number })[] = [
  { accountId: "sample-admissions", severity: "high", startedDaysAgo: 10, daysAgo: 8, description: "Callers asking about fees are handed to a counsellor even when the answer is in the script.", exampleCallIds: ["DEMO-CALL-1041", "DEMO-CALL-1057", "DEMO-CALL-1063"], alreadyChecked: "Listened to three calls. Happens in Hindi and English. The fee question is in the script.", status: "With FDE", notes: "Looking at how the fee question is matched." },
  { accountId: "sample-insurance", severity: "medium", startedDaysAgo: 6, daysAgo: 3, description: "Fewer people are picking up since the calling window moved to the evening.", exampleCallIds: ["DEMO-CALL-2210", "DEMO-CALL-2234"], alreadyChecked: "Answer rate fell from 65% to 58% in the same week the window changed.", status: "New", notes: "" },
  { accountId: "sample-staffing", severity: "medium", startedDaysAgo: 20, daysAgo: 16, description: "Notice period is sometimes noted as days when the candidate said months.", exampleCallIds: ["DEMO-CALL-3308", "DEMO-CALL-3315"], alreadyChecked: "Compared five recordings with the notes. Two were wrong.", status: "Fixed", notes: "Fix is in. Need to confirm with the customer." },
  { accountId: "sample-motors", severity: "low", startedDaysAgo: 34, daysAgo: 33, description: "One showroom name was mispronounced in the greeting.", exampleCallIds: ["DEMO-CALL-4102"], alreadyChecked: "Only affects one of four showrooms.", status: "Confirmed with customer", notes: "Customer replied that it sounds right now." },
];

const seedFeedback: Dated<typeof feedback.$inferInsert, "createdAt">[] = [
  { accountId: "sample-admissions", daysAgo: 11, theme: "Latency", severity: "high", status: "Shared with product", saidBy: "Admissions head", quote: "There is a small gap before it replies, and parents start talking over it." },
  { accountId: "sample-admissions", daysAgo: 9, theme: "Accent / dialect", severity: "high", status: "New", saidBy: "Counsellor", quote: "Callers from smaller towns have to repeat the course name two or three times." },
  { accountId: "sample-admissions", daysAgo: 6, theme: "Reporting", severity: "medium", status: "New", saidBy: "Admissions head", quote: "I want to see why calls get passed to my team, not just how many." },
  { accountId: "sample-realty", daysAgo: 13, theme: "Pricing", severity: "medium", status: "New", saidBy: "Sales director", quote: "If we double our calls next quarter, I need to know what the bill looks like." },
  { accountId: "sample-realty", daysAgo: 4, theme: "Integration", severity: "medium", status: "Planned", saidBy: "Sales operations lead", quote: "Site visit bookings should land in our CRM without anyone typing them in." },
  { accountId: "sample-motors", daysAgo: 30, theme: "Other", severity: "low", status: "Told the customer", saidBy: "Showroom manager", quote: "Please say the showroom name the way locals say it." },
  { accountId: "sample-staffing", daysAgo: 15, theme: "Integration", severity: "high", status: "Shared with product", saidBy: "Recruitment lead", quote: "My team copies screening answers into our hiring tool by hand every evening." },
  { accountId: "sample-staffing", daysAgo: 10, theme: "Reporting", severity: "medium", status: "New", saidBy: "Recruiter", quote: "Give me one sheet with every candidate and their answers side by side." },
  { accountId: "sample-staffing", daysAgo: 8, theme: "Latency", severity: "medium", status: "New", saidBy: "Recruiter", quote: "Candidates pause to think and the agent moves on too early." },
  { accountId: "sample-lending", daysAgo: 7, theme: "Language support", severity: "high", status: "New", saidBy: "Collections manager", quote: "Many of our borrowers mix Hindi and English in the same sentence." },
  { accountId: "sample-lending", daysAgo: 21, theme: "Reporting", severity: "low", status: "Shipped", saidBy: "Operations analyst", quote: "I need the promised payment dates in a file I can sort." },
  { accountId: "sample-coaching", daysAgo: 18, theme: "Language support", severity: "medium", status: "Planned", saidBy: "Centre manager", quote: "Some parents start in Telugu and switch to English for the fee details." },
  { accountId: "sample-insurance", daysAgo: 5, theme: "Accent / dialect", severity: "medium", status: "New", saidBy: "Team lead", quote: "Bengali callers from outside Kolkata are misheard more often." },
  { accountId: "sample-insurance", daysAgo: 2, theme: "Other", severity: "low", status: "New", saidBy: "Team lead", quote: "Can we choose which hours the calls go out without asking someone?" },
  { accountId: "sample-supplies", daysAgo: 26, theme: "Pricing", severity: "low", status: "Told the customer", saidBy: "Owner", quote: "The invoice was hard to read. I just want calls and cost per month." },
];

export function buildSeed(today: string) {
  const lastWeek = lastFullWeekStart(today);
  return {
    accounts: seedAccounts.map(({ liveDaysAgo, weeks: _weeks, ...a }) => ({
      ...a,
      owner: OWNER,
      goLiveDate: addDays(today, -liveDaysAgo),
    })) satisfies (typeof accounts.$inferInsert)[],
    weeklyMetrics: seedAccounts.flatMap((a) =>
      a.weeks.map(([calls, answeredPct, handoffPct, avgCallSeconds], i) => ({
        accountId: a.id,
        weekStart: addDays(lastWeek, (i - (a.weeks.length - 1)) * 7),
        calls,
        answeredPct,
        handoffPct,
        avgCallSeconds,
      })),
    ) satisfies (typeof weeklyMetrics.$inferInsert)[],
    checkIns: seedCheckIns.map(({ daysAgo, ...c }) => ({ ...c, owner: OWNER, date: addDays(today, -daysAgo) })),
    issues: seedIssues.map(({ daysAgo, startedDaysAgo, ...i }) => ({
      ...i,
      startedAt: addDays(today, -startedDaysAgo),
      createdAt: addDays(today, -daysAgo),
    })),
    feedback: seedFeedback.map(({ daysAgo, ...f }) => ({ ...f, createdAt: addDays(today, -daysAgo) })),
  };
}
