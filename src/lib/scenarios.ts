import { uid } from "@/lib/ids";
import type {
  Assumption,
  Campaign,
  ClarificationAnswer,
  GuideQuestion,
  LabeledText,
  Objective,
  QuestionBank,
  SampleAnswer,
  ScenarioId,
  Strategy,
  Suggestion,
} from "@/lib/types";

export const RILEY = "Riley Chen (scripted sample)";
export const JORDAN = "Jordan Patel (scripted sample)";

export const CLARIFICATION_QUESTIONS = [
  "Who is the specific person you believe has this problem?",
  "What do those people do today when the problem shows up?",
  "What decision are you hoping these interviews will help you make?",
];

export const EXAMPLE_PROMPTS = {
  nightshift:
    "I want to place a refrigerated meal locker outside a hospital staff entrance for nurses working nights. The cafeteria closes at 7 p.m., and I believe night-shift nurses end up using vending machines or delivery apps. The locker would stock prepared meals they could grab on a break. I assume they have ten minutes or less to eat and that they already spend about 12 to 15 dollars when they order delivery. I want to learn whether the closed cafeteria is actually the reason their meal routine looks like that, and what would have to change before they picked up a prepared meal instead.",
  locker:
    "Apartment renters often are not allowed to keep a full toolbox, but they still need a drill or a stud finder for an afternoon. I want to put a tool-lending locker in the lobby of mid-size apartment buildings. People would reserve a tool with a deposit and return it the same day. I am not sure whether residents already borrow from neighbors or just buy a cheap tool they use once.",
  vague: "I want to build an app that helps people be more productive.",
} as const;

type QuestionDraft = {
  text: string;
  rationale: string;
  objectiveKey: string;
  followUp: string;
  clarification: string;
  suggestions: Suggestion[];
  samples: SampleAnswer[];
};

type ScenarioShape = {
  id: ScenarioId;
  label: string;
  title: string;
  naturalMinutes: number;
  summary: string;
  defaultAudience: string;
  problem: string;
  solution: string;
  customers: string;
  pains: string[];
  alternatives: string[];
  uncertainties: string[];
  assumptions: { text: string; source: "founder" | "inferred"; objectiveKey: string }[];
  objectives: { key: string; text: string }[];
  banks: Record<QuestionBank, QuestionDraft[]>;
};

const pair = (
  support: string,
  contradict: string,
  mixed?: string,
): Suggestion[] => [
  { text: support, stance: "support" },
  { text: contradict, stance: "contradict" },
  { text: mixed ?? "It depends on the week, and I do not have one routine.", stance: "mixed" },
];

const samples = (support: string, contradict: string): SampleAnswer[] => [
  { participantLabel: RILEY, text: support, stance: "support" },
  { participantLabel: JORDAN, text: contradict, stance: "contradict" },
];

const sameStance = (a: string, b: string, stance: "support" | "contradict"): SampleAnswer[] => [
  { participantLabel: RILEY, text: a, stance },
  { participantLabel: JORDAN, text: b, stance },
];

const neutralSamples = (a: string, b: string): SampleAnswer[] => [
  { participantLabel: RILEY, text: a, stance: "neutral" },
  { participantLabel: JORDAN, text: b, stance: "neutral" },
];

const nightshift: ScenarioShape = {
  id: "nightshift",
  label: "Night-shift meals",
  title: "Hospital meal locker for night-shift nurses",
  naturalMinutes: 22,
  summary:
    "A founder wants to know whether night-shift nurses actually struggle to eat because the hospital cafeteria is closed, and what they do instead. The proposed locker of prepared meals is an untested idea, not a validated solution.",
  defaultAudience: "Nurses who work overnight hospital shifts",
  problem:
    "The founder says the hospital cafeteria closes at 7 p.m. and believes night-shift nurses then rely on vending machines or delivery.",
  solution:
    "A refrigerated locker of prepared meals outside the staff entrance, meant to be picked up during a short break.",
  customers: "Hospital nurses working nights, as described by the founder.",
  pains: [
    "Very short breaks",
    "Limited hot food after the cafeteria closes",
    "Delivery timing that does not match a break",
  ],
  alternatives: [
    "Vending machines",
    "Delivery apps",
    "Food brought from home",
    "Leaving campus when a break allows it",
  ],
  uncertainties: [
    "Whether the closed cafeteria is the real cause of their current meal routine",
    "Whether a locker near the entrance would change what they already do",
    "What they already pay for food during a shift",
  ],
  assumptions: [
    {
      source: "founder",
      objectiveKey: "meals",
      text: "Night-shift nurses regularly eat from vending machines or delivery because the cafeteria is closed.",
    },
    {
      source: "inferred",
      objectiveKey: "change",
      text: "A prepared-meal locker at the staff entrance would replace that routine.",
    },
    {
      source: "founder",
      objectiveKey: "price",
      text: "Nurses already spend about 12 to 15 dollars on delivery during a shift.",
    },
  ],
  objectives: [
    {
      key: "meals",
      text: "Learn what night-shift nurses actually eat, and where that food comes from.",
    },
    {
      key: "change",
      text: "Learn what they have already tried, and what has kept their current routine in place.",
    },
    {
      key: "price",
      text: "Learn what they have paid for food during recent shifts.",
    },
  ],
  banks: {
    primary: [
      {
        objectiveKey: "meals",
        text: "Walk me through the last night shift when you needed food. What did you actually eat?",
        rationale: "Starts from a specific recent shift instead of a hypothetical opinion about the locker.",
        followUp: "You mentioned “{answer}.” About how long did that take out of the shift?",
        clarification: "I mean the most recent overnight shift, and the food you really had, not what you wish had been available.",
        suggestions: pair(
          "I bought something from the lobby vending machines.",
          "I ate a meal I had packed before the shift.",
          "Some nights I pack food, and some nights I use the vending machines.",
        ),
        samples: sameStance(
          "On my last night shift I ate chips and a sandwich from the lobby vending machines because the cafeteria was already closed.",
          "I bought a sandwich from the vending machine after the cafeteria closed.",
          "support",
        ),
      },
      {
        objectiveKey: "meals",
        text: "Where did that food come from, and what else was open at the time?",
        rationale: "Separates the cafeteria story from the options they actually used.",
        followUp: "When you said “{answer},” was that the usual option on nights, or a one-off?",
        clarification: "I am asking about the place or person the food came from: home, a machine, a restaurant, a coworker, or somewhere else.",
        suggestions: pair(
          "The cafeteria was closed, so the vending machines were what was open.",
          "The cafeteria was closed, but I had already brought food from home.",
        ),
        samples: sameStance(
          "The cafeteria was dark. Vending machines and a delivery driver were the options I noticed.",
          "After midnight the cafeteria was closed, so I used the vending machines.",
          "support",
        ),
      },
      {
        objectiveKey: "meals",
        text: "How often does a night shift include food you planned ahead, versus food you get during the shift?",
        rationale: "Asks for a rough pattern of real behavior instead of a yes or no about the product.",
        followUp: "What usually decides which of those two it will be?",
        clarification: "A rough share is enough, such as most shifts, about half, or rarely.",
        suggestions: pair(
          "I usually decide during the shift and use the vending machines.",
          "I pack food before almost every night shift.",
        ),
        samples: sameStance(
          "I plan ahead less than once a week. Most night shifts I buy something in the building.",
          "I buy food during the shift on most nights.",
          "support",
        ),
      },
      {
        objectiveKey: "change",
        text: "What have you already tried so you would not have to figure out food in the middle of a night shift?",
        rationale: "Looks for existing workarounds before assuming a new locker is needed.",
        followUp: "What happened the last time you tried “{answer}”?",
        clarification: "Examples of trying something include packing food, asking a coworker, leaving campus, or ordering ahead. Skipping the problem also counts.",
        suggestions: pair(
          "I tried packing food, then stopped because I was too tired before work.",
          "Packing food already works, so I have not looked for another option.",
        ),
        samples: sameStance(
          "I tried a new food option once and went back to the machines. I would not add another pickup.",
          "I have packed a meal for years. I do not want another thing to pick up at the door.",
          "contradict",
        ),
      },
      {
        objectiveKey: "change",
        text: "What gets in the way of eating the way you would prefer on a night shift?",
        rationale: "Collects constraints such as time, storage, and diet without naming the locker as the fix.",
        followUp: "Which of those constraints showed up on the last shift you described?",
        clarification: "Think about time, where you can store food, what you are allowed to eat, or anything else that changed the meal.",
        suggestions: pair(
          "The break is short, and hot food nearby is already closed.",
          "Nothing structural. I eat what I brought and the break is long enough.",
        ),
        samples: sameStance(
          "A locker would not change my ten-minute break. I would still use the machine.",
          "I have a thirty-minute break and a fridge. The closed cafeteria is not a problem for me.",
          "contradict",
        ),
      },
      {
        objectiveKey: "price",
        text: "The last time you paid for food during a shift, what did you buy and about how much was it?",
        rationale: "Uses a real purchase instead of asking whether a future price would be acceptable.",
        followUp: "Was “{answer}” a typical amount for you, or unusual?",
        clarification: "An approximate amount from the last time you actually paid is enough. If you did not pay, say that.",
        suggestions: pair(
          "I paid about 14 dollars for delivery last Thursday.",
          "I did not pay for food at work. I brought it.",
          "I sometimes spend a few dollars on snacks and sometimes order a larger meal.",
        ),
        samples: samples(
          "Last Friday I paid 16 dollars for delivery during the shift.",
          "I cannot remember a recent shift where I paid for food at the hospital.",
        ),
      },
      {
        objectiveKey: "price",
        text: "When you do spend money on food at work, what has to be true for that purchase to feel worth it?",
        rationale: "Asks about the last kind of purchase they already make, not whether they would buy this product.",
        followUp: "Tell me about the last purchase that did not feel worth it.",
        clarification: "Worth it can mean speed, cost, dietary needs, or simply that you were hungry. Use whatever mattered last time.",
        suggestions: pair(
          "It has to arrive during the break and stay around 15 dollars.",
          "I avoid paying at work unless I forgot my packed meal.",
        ),
        samples: samples(
          "Delivery is worth it when it hits the break window, even at 15 dollars.",
          "I only pay if I forgot my food, and even then I try to spend under 5 dollars.",
        ),
      },
    ],
    alternate: [
      {
        objectiveKey: "meals",
        text: "Think about your last three night shifts. What did you eat on each one?",
        rationale: "Three recent shifts are harder to answer with a vague opinion.",
        followUp: "Which of those meals was the most typical?",
        clarification: "Name the meals as well as you remember them, even if one of the nights is fuzzy.",
        suggestions: pair(
          "Vending-machine snacks on all three nights.",
          "Packed meals from home on all three nights.",
        ),
        samples: samples(
          "The last three nights were all vending-machine snacks after the cafeteria closed.",
          "The last three nights were containers I packed at home.",
        ),
      },
      {
        objectiveKey: "meals",
        text: "Who or what usually supplies your food on nights: you, the hospital, a restaurant, or someone else?",
        rationale: "Identifies the current supplier without assuming the hospital should supply a locker.",
        followUp: "How long has that been the pattern?",
        clarification: "Supplier means whoever made or sold the food, including yourself.",
        suggestions: pair(
          "A vending machine or a delivery restaurant.",
          "I supply it myself before the shift.",
        ),
        samples: samples(
          "Machines and delivery restaurants supply almost all of my night food.",
          "I supply it. The hospital does not feed me, and I do not expect it to.",
        ),
      },
      {
        objectiveKey: "meals",
        text: "On a night when the cafeteria is closed, what do you do in the first hour you feel hungry?",
        rationale: "Pins the closed-cafeteria claim to a specific moment.",
        followUp: "What did you do the last time that happened?",
        clarification: "Describe the action you take, not whether a locker would be nice.",
        suggestions: pair(
          "I walk to the vending machines.",
          "I eat the food already in my bag.",
        ),
        samples: samples(
          "I go straight to the vending machines when I get hungry after midnight.",
          "I open the container I brought. The cafeteria hours do not change that.",
        ),
      },
      {
        objectiveKey: "change",
        text: "Tell me about a time you changed how you eat at work. What made you change, and did it last?",
        rationale: "Past changes are better evidence than a promise to use a new service.",
        followUp: "What made that change stick, or what made it fade?",
        clarification: "Any past change counts, including one that failed.",
        suggestions: pair(
          "I switched to delivery and it lasted because packing food did not.",
          "I switched to packing food and I still do it.",
        ),
        samples: samples(
          "I gave up packing food last year and now I buy something every night.",
          "I started packing meals two years ago and still do.",
        ),
      },
      {
        objectiveKey: "change",
        text: "What would have to be different about your shift before your current meal routine stopped working?",
        rationale: "Asks for conditions around the current habit instead of pitching a replacement.",
        followUp: "Has any of that happened recently?",
        clarification: "This is about your current routine failing, not about features you want in a product.",
        suggestions: pair(
          "If the vending machines were empty I would have a real problem.",
          "My packed-meal routine already works, so little would force a change.",
        ),
        samples: samples(
          "The routine fails when the machines are empty or delivery is late.",
          "Nothing about the cafeteria would make me stop bringing food.",
        ),
      },
      {
        objectiveKey: "price",
        text: "Over your last two weeks of shifts, about how much did you spend on food at or around work?",
        rationale: "A recent total is more concrete than a hypothetical price test.",
        followUp: "Was that higher or lower than you wanted?",
        clarification: "A rough total is fine. Include only money you actually spent.",
        suggestions: pair(
          "About 60 dollars, mostly delivery.",
          "Nothing. I did not buy food at work.",
        ),
        samples: samples(
          "I spent about 70 dollars on delivery across the last two weeks of nights.",
          "I spent zero on food at work in the last two weeks.",
        ),
      },
      {
        objectiveKey: "price",
        text: "Tell me about the last food purchase at work that you regretted, if there was one.",
        rationale: "A regretted purchase shows the real spending boundary.",
        followUp: "What did you do on the next shift after that?",
        clarification: "If you cannot think of one, say so. That is a useful answer.",
        suggestions: pair(
          "I regretted a 20 dollar delivery that arrived after my break.",
          "I have not bought food at work recently, so there is nothing to regret.",
        ),
        samples: samples(
          "Last month a late delivery cost me 18 dollars and I missed most of the meal break.",
          "I do not buy meals at work, so I do not have a purchase like that.",
        ),
      },
    ],
  },
};

const locker: ScenarioShape = {
  id: "locker",
  label: "Tool-lending locker",
  title: "Lobby tool locker for apartment renters",
  naturalMinutes: 12,
  summary:
    "A founder wants to learn how apartment renters handle one-off tool needs when they cannot keep a full toolbox. A lobby lending locker is an untested proposal.",
  defaultAudience: "Renters in mid-size apartment buildings",
  problem:
    "The founder believes renters need a drill or similar tool for occasional jobs but cannot store a full toolbox.",
  solution:
    "A lobby locker where a resident reserves a tool with a deposit and returns it the same day.",
  customers: "Renters in apartment buildings, if that is who actually has this problem.",
  pains: ["Rules against large tool storage", "A job that only takes an afternoon"],
  alternatives: ["Buying a cheap tool", "Borrowing from a neighbor", "Hiring someone", "Skipping the job"],
  uncertainties: [
    "How often the problem actually happens",
    "Whether people already solve it without a shared locker",
  ],
  assumptions: [
    {
      source: "founder",
      objectiveKey: "need",
      text: "Renters regularly need a tool they are not allowed to store at home.",
    },
    {
      source: "inferred",
      objectiveKey: "pay",
      text: "Those renters would rather borrow from a lobby locker than use whatever they do today.",
    },
  ],
  objectives: [
    {
      key: "need",
      text: "Learn the last time a renter needed a tool, and what they did.",
    },
    {
      key: "pay",
      text: "Learn whether they have paid, borrowed, or gone without, and why.",
    },
  ],
  banks: {
    primary: [
      {
        objectiveKey: "need",
        text: "When did you last need a tool at home that you did not already own?",
        rationale: "A recent job shows whether the problem is real.",
        followUp: "What were you trying to do when you needed it?",
        clarification: "A tool can be a drill, hammer, ladder, or anything you needed for a home task.",
        suggestions: pair(
          "Last month I needed a drill to hang shelves.",
          "I cannot remember needing a tool I did not already own.",
        ),
        samples: samples(
          "In September I needed a drill for shelves and I do not own one.",
          "I have not needed a tool I did not already own in the last year.",
        ),
      },
      {
        objectiveKey: "need",
        text: "What did you do that time, from the moment you realized you needed it?",
        rationale: "Captures the current alternative before introducing a locker.",
        followUp: "How long did that take?",
        clarification: "Include buying, borrowing, hiring, or deciding not to do the job.",
        suggestions: pair(
          "I bought an inexpensive drill and used it once.",
          "I borrowed one from a neighbor the same day.",
        ),
        samples: samples(
          "I bought a cheap drill online and used it once.",
          "My neighbor lent me a drill that afternoon.",
        ),
      },
      {
        objectiveKey: "need",
        text: "What, if anything, got in the way of getting that job done?",
        rationale: "Looks for friction in the current path instead of asking if a locker sounds convenient.",
        followUp: "Did you finish the job?",
        clarification: "Friction might be cost, building rules, time, or not knowing anyone who owns the tool.",
        suggestions: pair(
          "Building rules say I cannot store a large toolbox, and buying felt wasteful.",
          "Nothing serious. Borrowing from a neighbor was easy.",
        ),
        samples: samples(
          "I am not supposed to keep power tools in the apartment, and buying one felt wasteful.",
          "There was no real obstacle. A neighbor had what I needed.",
        ),
      },
      {
        objectiveKey: "pay",
        text: "Have you paid for a one-off home repair or tool in the last year? What was it, if so?",
        rationale: "A past payment is better evidence than a promise to use a deposit locker.",
        followUp: "Would you handle a similar job the same way again?",
        clarification: "Payment includes buying a tool, hiring help, or a deposit. If you did not pay, say what you did instead.",
        suggestions: [
          { text: "I am not sure. I would have to look it up.", stance: "neutral" },
          { text: "I do not remember paying for anything like that.", stance: "neutral" },
          { text: "Maybe once, but I cannot recall the amount.", stance: "neutral" },
        ],
        samples: neutralSamples(
          "I am not sure if I paid for a tool this year.",
          "I cannot remember a repair I paid for.",
        ),
      },
    ],
    alternate: [
      {
        objectiveKey: "need",
        text: "Tell me about the last home project you started and then paused.",
        rationale: "A paused project reveals a tool or skill gap without asking people to praise a locker.",
        followUp: "Why did it pause?",
        clarification: "Any small project counts, including one you finished later.",
        suggestions: pair(
          "I paused hanging shelves because I did not have a drill.",
          "I cannot think of a project I paused.",
        ),
        samples: samples(
          "I paused a shelf project for two weeks because I did not own a drill.",
          "I finish small jobs with what I own. I do not remember pausing one.",
        ),
      },
      {
        objectiveKey: "need",
        text: "Who do you ask for help when a home task needs something you do not own?",
        rationale: "Names the current helper or shows that nobody plays that role.",
        followUp: "When did you last ask them?",
        clarification: "Help can mean a person, a store, or deciding to do it yourself.",
        suggestions: pair(
          "I ask in the building group chat, and it often goes nowhere.",
          "I text one neighbor who always has tools.",
        ),
        samples: samples(
          "I posted in the building chat and nobody offered a drill.",
          "One neighbor lends tools whenever I ask.",
        ),
      },
      {
        objectiveKey: "need",
        text: "What do your building rules say, if you know, about storing tools in the apartment?",
        rationale: "Checks the founder's storage assumption against what residents have actually been told.",
        followUp: "Has that rule ever changed what you bought or stored?",
        clarification: "If you have never seen a rule about tools, that is a fine answer.",
        suggestions: pair(
          "The lease limits large equipment, so I avoid owning a drill.",
          "I have never seen a rule about tools.",
        ),
        samples: samples(
          "The lease mentions large equipment, and I took that to include power tools.",
          "Nobody has said anything about tools. I keep a small kit in a closet.",
        ),
      },
      {
        objectiveKey: "pay",
        text: "If you bought a tool for a single job, what did you do with it afterward?",
        rationale: "Shows whether one-off purchases already solve the problem.",
        followUp: "Where is that tool now?",
        clarification: "If you have never done that, say so.",
        suggestions: [
          { text: "I am not sure I have done that.", stance: "neutral" },
          { text: "I do not remember.", stance: "neutral" },
          { text: "I would have to think about it.", stance: "neutral" },
        ],
        samples: neutralSamples(
          "I am not sure what happened to the last inexpensive tool I bought.",
          "I do not remember buying a tool for a single job.",
        ),
      },
    ],
  },
};

const focus: ScenarioShape = {
  id: "focus",
  label: "Focus booths",
  title: "Rented quiet booths for freelance designers",
  naturalMinutes: 16,
  summary:
    "The description was too thin to treat as a plan. Using the founder's clarification, this scripted strategy studies how freelance designers already find quiet time. Rented booths stay an untested idea.",
  defaultAudience: "Freelance designers working from noisy apartments",
  problem: "The founder has not yet shown a specific problem, only a general wish to help people be more productive.",
  solution: "No concrete product was described. A quiet rented booth is an inference, not a founder specification.",
  customers: "Not named in the original prompt. Clarification answers are the only audience evidence.",
  pains: ["Noise while trying to do focused work", "No dedicated room at home"],
  alternatives: ["Cafes", "Headphones", "Library tables", "Working at odd hours"],
  uncertainties: [
    "Who the customer is",
    "Whether focus is a problem they already pay to solve",
    "What they do today when a workspace is too noisy",
  ],
  assumptions: [
    {
      source: "inferred",
      objectiveKey: "place",
      text: "Freelance designers regularly lose work time because their apartment is too noisy.",
    },
    {
      source: "inferred",
      objectiveKey: "workaround",
      text: "Their current workaround is good enough that a rented booth may be unnecessary.",
    },
    {
      source: "inferred",
      objectiveKey: "spend",
      text: "They already pay for cafes, coworking, or another room when they need quiet.",
    },
  ],
  objectives: [
    {
      key: "place",
      text: "Learn where they last tried to do focused work, and what interrupted it.",
    },
    {
      key: "workaround",
      text: "Learn what they do when their usual place is too noisy.",
    },
    {
      key: "spend",
      text: "Learn whether they have paid for a quieter place, and what it cost.",
    },
  ],
  banks: {
    primary: [
      {
        objectiveKey: "place",
        text: "Where did you last try to do focused design work?",
        rationale: "Anchors the interview in a real place instead of a productivity pitch.",
        followUp: "How long were you there?",
        clarification: "Name the room, cafe, library, or other place from the most recent work session.",
        suggestions: pair(
          "At my apartment desk, and the neighbors were loud.",
          "At my apartment desk, and it was quiet enough.",
        ),
        samples: samples(
          "I last worked at my kitchen table while construction ran next door.",
          "I last worked in my bedroom and it was quiet the whole afternoon.",
        ),
      },
      {
        objectiveKey: "place",
        text: "What interrupted that session, if anything?",
        rationale: "Tests the noise assumption against one session.",
        followUp: "What did you do right after the interruption?",
        clarification: "Interruptions include people, noise, notifications, or your own decision to stop.",
        suggestions: pair(
          "Construction noise stopped me after about twenty minutes.",
          "Nothing external interrupted me.",
        ),
        samples: samples(
          "Jackhammers next door stopped the session.",
          "I worked for three hours without an interruption.",
        ),
      },
      {
        objectiveKey: "workaround",
        text: "What do you do today when your usual place is too noisy?",
        rationale: "Finds the current workaround before suggesting a booth.",
        followUp: "When did you last do that?",
        clarification: "Describe the action you take. Staying put is also an answer.",
        suggestions: [
          { text: "I am not sure. It does not happen often enough to have a routine.", stance: "neutral" },
          { text: "I cannot think of a recent example.", stance: "neutral" },
          { text: "I would have to guess, so I would rather not.", stance: "neutral" },
        ],
        samples: neutralSamples(
          "I am not sure what I do when it is noisy. It is rare.",
          "I cannot remember the last time noise changed my plans.",
        ),
      },
      {
        objectiveKey: "spend",
        text: "Have you paid for a cafe, desk, or room so you could focus? What did that cost the last time?",
        rationale: "Looks for an existing spend instead of a hypothetical booth price.",
        followUp: "Did you go back after that?",
        clarification: "If you have not paid, say what you did instead.",
        suggestions: pair(
          "I have not paid for a workspace.",
          "I paid for a day pass last month and did not go back.",
          "I buy a coffee and stay, but I do not rent a desk.",
        ),
        samples: samples(
          "I have not paid for a workspace this year.",
          "I bought a coworking day pass for 35 dollars and did not return.",
        ),
      },
      {
        objectiveKey: "spend",
        text: "What would have to be true before you stopped using your current workaround?",
        rationale: "Asks for the condition that breaks the current habit.",
        followUp: "Has that happened in the last month?",
        clarification: "Talk about your current way of working, not about features you want.",
        suggestions: pair(
          "I would need the apartment to be unusable for several days a week.",
          "My current setup already works, so I am not looking to replace it.",
        ),
        samples: samples(
          "Noise would have to ruin several workdays a week before I changed anything.",
          "I like working at home and I am not trying to replace it.",
        ),
      },
    ],
    alternate: [
      {
        objectiveKey: "place",
        text: "Describe yesterday's main work block. Where were you?",
        rationale: "Yesterday is specific and recent.",
        followUp: "Was that a normal place for you?",
        clarification: "Use whatever you were doing for paid or portfolio work.",
        suggestions: pair(
          "I was at home and left early because of noise.",
          "I was at home and finished the work I planned.",
        ),
        samples: samples(
          "Yesterday I left my apartment after an hour because of noise.",
          "Yesterday I finished my work block at home.",
        ),
      },
      {
        objectiveKey: "place",
        text: "How many of your last five workdays included a noise problem?",
        rationale: "A small count checks whether the problem is regular.",
        followUp: "What counted as a noise problem in that tally?",
        clarification: "A rough count from zero to five is enough.",
        suggestions: pair(
          "Four of the five.",
          "None of them.",
        ),
        samples: samples(
          "Noise got in the way on four of my last five workdays.",
          "None of the last five workdays had a noise problem.",
        ),
      },
      {
        objectiveKey: "workaround",
        text: "Show me the last thing you tried when you could not concentrate. What was it?",
        rationale: "A single attempt is easier to recall than a general strategy.",
        followUp: "Did it help that day?",
        clarification: "Headphones, a walk, a cafe, or stopping work all count.",
        suggestions: [
          { text: "I rarely get to that point.", stance: "neutral" },
          { text: "I am not sure.", stance: "neutral" },
          { text: "I do not have a go-to move.", stance: "neutral" },
        ],
        samples: neutralSamples(
          "I do not have a go-to move because it rarely happens.",
          "I am not sure what I tried last time.",
        ),
      },
      {
        objectiveKey: "spend",
        text: "What is the last receipt you can remember for a place where you worked?",
        rationale: "A receipt is stronger than a guess about willingness to pay.",
        followUp: "What was that place?",
        clarification: "A cafe, transit to a library, or a membership all count. No receipt is an answer.",
        suggestions: pair(
          "I do not have one. I work at home.",
          "A coffee shop receipt for about 6 dollars, and I did not stay long.",
        ),
        samples: samples(
          "I do not pay to sit anywhere. I work at home.",
          "The last one was a 6 dollar coffee, and I left when it got loud.",
        ),
      },
      {
        objectiveKey: "spend",
        text: "What did you do the last time a cafe or library did not work out?",
        rationale: "Follows the backup plan they already use.",
        followUp: "Where did you finish the work?",
        clarification: "If you have not tried a cafe or library, say where you work instead.",
        suggestions: pair(
          "I went back home and finished less than I planned.",
          "I do not use cafes or libraries for work.",
        ),
        samples: samples(
          "I went home and finished less than I planned.",
          "I do not use public places for client work.",
        ),
      },
    ],
  },
};

function customShape(prompt: string, answers: ClarificationAnswer[]): ScenarioShape {
  const title = prompt.replace(/\s+/g, " ").trim().slice(0, 72) || "Untitled idea";
  const answerText = answers
    .map((item) => item.answer.trim())
    .filter(Boolean)
    .join(" ");
  return {
    id: "custom",
    label: "Custom description",
    title,
    naturalMinutes: 15,
    summary: `Scripted strategy for a founder description that does not match a sample scenario. The idea is treated as untested. Founder text: “${title}”`,
    defaultAudience: "The people named in the description, if any",
    problem: prompt.trim() || "The founder has not stated a problem yet.",
    solution: "The proposed product is whatever the description says. Nothing here confirms that customers want it.",
    customers: answerText || "No specific customer was established beyond the description.",
    pains: ["The founder believes a problem exists, and interviews still need to check that with recent behavior."],
    alternatives: ["Whatever people already do when the situation comes up."],
    uncertainties: [
      "Who actually has the problem",
      "How they handle it today",
      "Whether they have paid for a workaround",
    ],
    assumptions: [
      {
        source: "inferred",
        objectiveKey: "recent",
        text: "The people described run into this situation often enough to remember a recent example.",
      },
      {
        source: "inferred",
        objectiveKey: "tried",
        text: "They already have a workaround, and it may be good enough.",
      },
      {
        source: "inferred",
        objectiveKey: "switch",
        text: "They would change that workaround if a new offer appeared. This is not yet evidenced.",
      },
    ],
    objectives: [
      { key: "recent", text: "Learn the last time this situation happened and what the person did." },
      { key: "tried", text: "Learn what they have already tried or paid for." },
      { key: "switch", text: "Learn what would have to change before they dropped the current workaround." },
    ],
    banks: {
      primary: customQuestions(false),
      alternate: customQuestions(true),
    },
  };
}

function customQuestions(alternate: boolean): QuestionDraft[] {
  const first = alternate
    ? "Tell me about the last time this situation showed up in your week."
    : "When did this situation last happen to you?";
  return [
    {
      objectiveKey: "recent",
      text: first,
      rationale: "Asks for a recent episode instead of an opinion about the idea.",
      followUp: "What were you trying to get done then?",
      clarification: "Use a real day you remember. If it never happens, say that.",
      suggestions: pair(
        "It happened last week and I handled it the same way I always do.",
        "I cannot remember this happening recently.",
      ),
      samples: samples(
        "This happened last week and I dealt with it the way I always have.",
        "I cannot remember this coming up in the last few months.",
      ),
    },
    {
      objectiveKey: "recent",
      text: alternate
        ? "What did you do in the hour after it showed up?"
        : "What did you do once you noticed it?",
      rationale: "Captures the behavior that followed the episode.",
      followUp: "How did that turn out?",
      clarification: "Describe the action you took, including doing nothing.",
      suggestions: pair(
        "I used the same workaround I have used before.",
        "I ignored it because it was not urgent.",
      ),
      samples: samples(
        "I used the same workaround as last time.",
        "I ignored it and the day continued.",
      ),
    },
    {
      objectiveKey: "tried",
      text: "What have you already tried, bought, or paid someone else to do about this?",
      rationale: "Existing spend and effort are stronger than interest in a new product.",
      followUp: "Which of those attempts was the most recent?",
      clarification: "Include attempts that failed. If you have not tried anything, say so.",
      suggestions: pair(
        "I tried one workaround and still use it.",
        "I have not tried or paid for anything.",
      ),
      samples: samples(
        "I paid for a workaround once and still use a free version of the same idea.",
        "I have not paid anyone or bought anything for this.",
      ),
    },
    {
      objectiveKey: "tried",
      text: "What got in the way the last time you dealt with it?",
      rationale: "Looks for friction in the current path.",
      followUp: "Was that unusual or typical?",
      clarification: "Time, money, other people, or your own habit can all count.",
      suggestions: [
        { text: "I am not sure anything got in the way.", stance: "neutral" },
        { text: "I do not remember.", stance: "neutral" },
        { text: "It is hard to say from one example.", stance: "neutral" },
      ],
      samples: neutralSamples(
        "I am not sure anything got in the way last time.",
        "I do not remember a specific obstacle.",
      ),
    },
    {
      objectiveKey: "switch",
      text: "What would have to be true before you stopped using your current approach?",
      rationale: "Asks for the switching condition without assuming the new idea is the answer.",
      followUp: "Has any of that happened lately?",
      clarification: "Talk about your current approach, even if that approach is doing nothing.",
      suggestions: pair(
        "It would have to fail several times before I looked for something else.",
        "I am not looking to replace what I do now.",
      ),
      samples: samples(
        "It would have to fail repeatedly before I changed.",
        "I am happy with the current approach and I am not shopping for a replacement.",
      ),
    },
  ];
}

const SHAPES: Record<Exclude<ScenarioId, "custom">, ScenarioShape> = {
  nightshift,
  locker,
  focus,
};

export function resolveScenario(prompt: string): ScenarioId {
  const text = prompt.toLowerCase();
  if (
    text.includes("nurse") ||
    text.includes("night shift") ||
    text.includes("night-shift") ||
    text.includes("cafeteria")
  ) {
    return "nightshift";
  }
  if (
    (text.includes("tool") || text.includes("drill") || text.includes("lend")) &&
    (text.includes("apartment") || text.includes("renter") || text.includes("locker"))
  ) {
    return "locker";
  }
  if (
    text.includes("productive") ||
    text.includes("focus booth") ||
    text.includes("freelance")
  ) {
    return "focus";
  }
  return "custom";
}

export function shouldClarify(prompt: string, hasAnswers: boolean): boolean {
  if (hasAnswers) return false;
  const words = prompt.trim().split(/\s+/).filter(Boolean).length;
  const scenario = resolveScenario(prompt);
  if ((scenario === "nightshift" || scenario === "locker") && words >= 40) {
    return false;
  }
  if (scenario === "custom" && words >= 45) return false;
  return true;
}

function questionCap(duration: number | null, available: number): number {
  if (duration == null) return available;
  const cap =
    duration <= 10 ? 3 : duration <= 15 ? 4 : duration <= 20 ? 5 : duration <= 25 ? 7 : available;
  return Math.min(available, cap);
}

function labeled(text: string, source: "founder" | "inferred"): LabeledText {
  return { id: uid(), text, source };
}

function materialize(drafts: QuestionDraft[]): GuideQuestion[] {
  return drafts.map((draft) => ({ ...draft, id: uid() }));
}

export type BuildInput = {
  prompt: string;
  audience: string;
  preferences: string;
  durationMinutes: number | null;
  clarificationAnswers: ClarificationAnswer[];
  scenarioId?: ScenarioId;
  questionBank?: QuestionBank;
};

export const PUBLIC_DEMO_ID = "11111111-1111-4111-8111-111111111111";

/** Prepared fictional campaign shipped with the app so a public link works without a local model. */
export function demonstrationCampaign(): Campaign {
  const questions: GuideQuestion[] = nightshift.banks.primary.map((draft, index) => ({
    ...draft,
    id: `demo-q-${index + 1}`,
  }));
  const objectives: Objective[] = nightshift.objectives.map((objective, index) => ({
    id: `demo-obj-${index + 1}`,
    key: objective.key,
    text: objective.text,
  }));
  const assumptions: Assumption[] = nightshift.assumptions.map((assumption, index) => ({
    id: `demo-assume-${index + 1}`,
    ...assumption,
  }));
  const labeledFixed = (id: string, text: string, source: "founder" | "inferred"): LabeledText => ({
    id,
    text,
    source,
  });
  const now = "2026-12-17T18:00:00.000Z";
  return {
    id: PUBLIC_DEMO_ID,
    createdAt: now,
    updatedAt: now,
    status: "published",
    prompt: EXAMPLE_PROMPTS.nightshift,
    audience: nightshift.defaultAudience,
    preferences: "",
    additionalContext: "Prepared demonstration. Not a live model and not web research.",
    durationMinutes: null,
    generationMode: "demo",
    clarificationRound: 0,
    pendingQuestions: [],
    clarificationAnswers: [],
    pendingClarification: false,
    publishedAt: now,
    publishedGuide: questions,
    strategy: {
      scenarioId: "nightshift",
      scenarioLabel: "Demonstration",
      questionBank: "primary",
      title: "Demonstration: Night-shift hospital meals",
      summary:
        "A prepared example about night-shift nurses and a meal locker. It is not live AI and it is not web research.",
      audience: nightshift.defaultAudience,
      audienceSource: "founder",
      problem: labeledFixed("demo-problem", nightshift.problem, "founder"),
      solution: labeledFixed("demo-solution", nightshift.solution, "founder"),
      customers: labeledFixed("demo-customers", nightshift.customers, "founder"),
      pains: nightshift.pains.map((text, index) => labeledFixed(`demo-pain-${index + 1}`, text, "inferred")),
      alternatives: nightshift.alternatives.map((text, index) =>
        labeledFixed(`demo-alt-${index + 1}`, text, "inferred"),
      ),
      uncertainties: nightshift.uncertainties.map((text, index) =>
        labeledFixed(`demo-unc-${index + 1}`, text, "inferred"),
      ),
      assumptions,
      objectives,
      questions,
      estimatedMinutes: nightshift.naturalMinutes,
      fitNote: null,
      simulated: true,
      model: null,
    },
  };
}

export function buildStrategy(input: BuildInput): Strategy {
  const scenarioId = input.scenarioId ?? resolveScenario(input.prompt);
  const bank = input.questionBank ?? "primary";
  const shape =
    scenarioId === "custom"
      ? customShape(input.prompt, input.clarificationAnswers)
      : SHAPES[scenarioId];
  const cap = questionCap(input.durationMinutes, shape.banks[bank].length);
  let drafts = shape.banks[bank].slice(0, cap);
  if (/price|pay|purchas|cost|spend/i.test(input.preferences)) {
    drafts = [...drafts].sort((a, b) => {
      const aSpend = a.objectiveKey === "price" || a.objectiveKey === "pay" || a.objectiveKey === "spend";
      const bSpend = b.objectiveKey === "price" || b.objectiveKey === "pay" || b.objectiveKey === "spend";
      return Number(bSpend) - Number(aSpend);
    });
  }
  const audience = input.audience.trim();
  const objectives: Objective[] = shape.objectives.map((objective) => ({
    id: uid(),
    key: objective.key,
    text: objective.text,
  }));
  const assumptions: Assumption[] = shape.assumptions.map((assumption) => ({
    id: uid(),
    ...assumption,
  }));
  const founderNotes = input.clarificationAnswers
    .filter((item) => item.answer.trim())
    .map((item) => labeled(`${item.question} ${item.answer.trim()}`, "founder"));
  const fitNote =
    drafts.length < shape.banks[bank].length
      ? `Shortened from ${shape.banks[bank].length} to ${drafts.length} questions to fit a ${input.durationMinutes}-minute preference. Objectives without a remaining question will not collect evidence.`
      : null;
  return {
    scenarioId,
    scenarioLabel: shape.label,
    questionBank: bank,
    title: shape.title,
    summary: shape.summary,
    audience: audience || shape.defaultAudience,
    audienceSource: audience ? "founder" : "inferred",
    problem: labeled(shape.problem, "founder"),
    solution: labeled(shape.solution, scenarioId === "focus" || scenarioId === "custom" ? "inferred" : "founder"),
    customers: labeled(shape.customers, audience ? "founder" : "inferred"),
    pains: [...shape.pains.map((text) => labeled(text, "inferred")), ...founderNotes],
    alternatives: shape.alternatives.map((text) => labeled(text, "inferred")),
    uncertainties: shape.uncertainties.map((text) => labeled(text, "inferred")),
    assumptions,
    objectives,
    questions: materialize(drafts),
    estimatedMinutes: input.durationMinutes ?? shape.naturalMinutes,
    fitNote,
    simulated: true,
    model: null,
  };
}

export function regenerateQuestions(
  strategy: Strategy,
  input: BuildInput,
): Strategy {
  const nextBank: QuestionBank = strategy.questionBank === "primary" ? "alternate" : "primary";
  const fresh = buildStrategy({
    ...input,
    scenarioId: strategy.scenarioId,
    questionBank: nextBank,
  });
  const keys = new Set(strategy.objectives.map((objective) => objective.key));
  const fallback = strategy.objectives[0]?.key ?? fresh.questions[0]?.objectiveKey ?? "recent";
  return {
    ...strategy,
    questionBank: nextBank,
    questions: fresh.questions.map((question) => ({
      ...question,
      objectiveKey: keys.has(question.objectiveKey) ? question.objectiveKey : fallback,
    })),
    estimatedMinutes: fresh.estimatedMinutes,
    fitNote: fresh.fitNote,
  };
}

export function regenerateOneDemoQuestion(
  strategy: Strategy,
  input: BuildInput,
  questionId: string,
): Strategy {
  const current = strategy.questions.find((question) => question.id === questionId);
  if (!current) return strategy;
  const other: QuestionBank = strategy.questionBank === "primary" ? "alternate" : "primary";
  const fresh = buildStrategy({
    ...input,
    scenarioId: strategy.scenarioId,
    questionBank: other,
  });
  const replacement =
    fresh.questions.find(
      (question) => question.objectiveKey === current.objectiveKey && question.text !== current.text,
    ) ?? fresh.questions.find((question) => question.text !== current.text);
  if (!replacement) return strategy;
  return {
    ...strategy,
    questions: strategy.questions.map((question) =>
      question.id === questionId
        ? { ...replacement, id: questionId, objectiveKey: current.objectiveKey }
        : question,
    ),
  };
}

export function regenerateObjectives(strategy: Strategy, input: BuildInput): Strategy {
  const fresh = buildStrategy({
    ...input,
    scenarioId: strategy.scenarioId,
    questionBank: strategy.questionBank,
  });
  const fallback = fresh.objectives[0]?.key ?? "recent";
  return {
    ...strategy,
    objectives: fresh.objectives,
    assumptions: fresh.assumptions,
    questions: strategy.questions.map((question) => ({
      ...question,
      objectiveKey: fresh.objectives.some((objective) => objective.key === question.objectiveKey)
        ? question.objectiveKey
        : fallback,
    })),
  };
}
