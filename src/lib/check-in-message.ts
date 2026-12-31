import type { AccountOverview } from "@/db/queries";
import { formatNumber } from "./format";
import type { GrowthRuleId, HealthRuleId } from "./scoring";

// Drafts a check-in message from an account's numbers. Templates only, no AI.
// The text goes to the customer, so it avoids our own terms and never says "flag" or "score".

export const MESSAGE_CHANNELS = { WhatsApp: "WhatsApp", email: "Email", call: "Call script" } as const;
export type MessageChannel = keyof typeof MESSAGE_CHANNELS;

export const TONES = { friendly: "Friendly", formal: "Formal", short: "Short" } as const;
export type Tone = keyof typeof TONES;

type Point = { noticed: string; question: string };

const handoffs = (a: AccountOverview): Point => ({
  noticed: `${a.latestWeek?.handoffPct}% of calls were passed to someone on your team.`,
  question: "Is there a question callers keep asking that you would like the agent to handle?",
});

/** One thing to say, and one question to ask, for every rule. */
const POINTS: Record<HealthRuleId | GrowthRuleId, (a: AccountOverview) => Point> = {
  handoffVeryHigh: handoffs,
  handoffHigh: handoffs,
  answerRateDropped: (a) => ({
    noticed: `The answer rate went from ${a.previousWeek?.answeredPct}% to ${a.latestWeek?.answeredPct}% in a week.`,
    question: "Did anything change on your side, such as calling hours or the number you call from?",
  }),
  callVolumeDown: (a) => ({
    noticed: `Calls went from ${formatNumber(a.previousWeek?.calls ?? 0)} to ${formatNumber(a.latestWeek?.calls ?? 0)} in a week.`,
    question: "Is that planned, or is something getting in the way?",
  }),
  noCheckIn: (a) => ({
    noticed:
      a.daysSinceCheckIn === null
        ? "We have not had a proper check-in since you went live, and I would like to fix that."
        : `It has been ${a.daysSinceCheckIn} days since we last spoke.`,
    question: "What is the one thing you would most like us to improve?",
  }),
  tooMuchOpenFeedback: (a) => ({
    noticed: `You have shared ${a.openFeedback} points that are still open on our side.`,
    question: "Which one matters most to you right now?",
  }),
  volumeGrowing: (a) => ({
    noticed: `Calls grew from ${formatNumber(a.previousWeek?.calls ?? 0)} to ${formatNumber(a.latestWeek?.calls ?? 0)} in a week.`,
    question: "What are you planning next, and does the current setup still fit?",
  }),
  outboundOnly: () => ({
    noticed: "Your agent makes calls, but there is no agent to answer when people call back.",
    question: "What happens today when someone returns a missed call?",
  }),
  oneLanguageLowAnswerRate: (a) => ({
    noticed: `Your agent speaks ${a.languages[0]} only, and ${a.latestWeek?.answeredPct}% of calls are answered.`,
    question: "Do the people you call also use Hinglish or another language?",
  }),
  repeatCallers: () => ({
    noticed: "Many of your callers have called before.",
    question: "Do you use call memory, so the agent knows what was said last time?",
  }),
  longSalesCalls: (a) => ({
    noticed: `The average call now lasts ${a.latestWeek?.avgCallSeconds} seconds.`,
    question: "Would it help to go through the script together, for example how it offers a site visit or demo?",
  }),
};

const STEADY: Point = {
  noticed: "The numbers are steady, with nothing that worries me.",
  question: "Is there anything you would change about how the calls sound?",
};

/** The most serious flag, or else the first growth idea, or else a simple hello. */
function mainPoint(a: AccountOverview): Point & { nextStep: string } {
  const top = a.flags[0] ?? a.ideas[0];
  return top ? { ...POINTS[top.id](a), nextStep: top.message } : { ...STEADY, nextStep: "Check in again next week" };
}

function whatHappened(a: AccountOverview): string {
  const w = a.latestWeek;
  if (!w) return "I do not have your weekly numbers yet.";
  const calls = formatNumber(w.calls);
  if (a.callDirection === "outbound") return `Last week your agent made ${calls} calls, and ${w.answeredPct}% were answered.`;
  if (a.callDirection === "inbound") return `Last week you received ${calls} calls, and ${w.answeredPct}% were answered.`;
  return `Last week your agent handled ${calls} calls, and ${w.answeredPct}% were answered.`;
}

const STYLE: Record<Tone, { greet: (name: string) => string; opener: string; lead: string; close: string; sign: string }> = {
  friendly: {
    greet: (name) => `Hi ${name} team,`,
    opener: "Hope your week is going well! Here is a quick look at your calls.",
    lead: "One thing stood out. ",
    close: "Happy to talk it through on a quick call if that is easier.",
    sign: "Thanks,",
  },
  formal: {
    greet: (name) => `Dear ${name} team,`,
    opener: "Please find below a short summary of your calls.",
    lead: "I would like to raise one point. ",
    close: "Please let me know a suitable time if you would prefer to discuss this on a call.",
    sign: "Regards,",
  },
  short: { greet: (name) => `Hi ${name} team,`, opener: "", lead: "", close: "", sign: "" },
};

export function draftMessage(a: AccountOverview, channel: MessageChannel, tone: Tone): string {
  const style = STYLE[tone];
  const { noticed, question } = mainPoint(a);
  const happened = whatHappened(a);
  const lines = (...parts: string[]) => parts.filter(Boolean).join("\n\n");

  if (channel === "call") {
    return lines(
      `Open: ${style.greet(a.name).replace(/,$/, "")}, this is ${a.owner}. Is now a good time?`,
      `This week: ${happened}`,
      `What I noticed: ${style.lead}${noticed}`,
      `Ask: ${question}`,
      "Listen: let them answer fully, and write down their words.",
      tone === "short" ? "" : "Close: Thank you. I will send a short note with what we agreed.",
    );
  }

  const body = [style.greet(a.name), style.opener, happened, style.lead + noticed, question, style.close];
  if (channel === "email") {
    return lines(`Subject: ${a.name}: your calls last week`, ...body, [style.sign, a.owner].filter(Boolean).join("\n"));
  }
  return lines(...body, a.owner);
}

/** Starting text for the log entry. The user can edit it before saving. */
export function draftLogEntry(a: AccountOverview, channel: MessageChannel) {
  const { noticed, nextStep } = mainPoint(a);
  const verb = channel === "call" ? "Went through" : "Sent";
  return { summary: `${verb} the weekly numbers and raised one point. ${noticed}`, nextStep: `${nextStep}.` };
}
