export const publicPaths = {
  random: "/random-pomodoro-timer",
  flexible: "/adhd-focus-timer",
  rewards: "/gamified-pomodoro-timer",
  study: "/study-timer",
  tools: "/tools",
  calculator: "/tools/pomodoro-calculator",
  schedule: "/tools/study-schedule-generator",
  challenge: "/tools/focus-challenge-generator",
  blog: "/blog",
  variableGuide: "/blog/what-is-a-randomized-pomodoro-timer",
  flexibleGuide: "/blog/why-pomodoro-doesnt-work-for-everyone",
  rewardsGuide: "/blog/gamify-your-productivity",
  studyGuide: "/blog/build-a-study-schedule",
} as const

export type PublicKey = keyof typeof publicPaths
export type Section = {
  heading: string
  paragraphs?: readonly string[]
  steps?: readonly string[]
}
type Reference = { label: string; url: string }
const firstArticleRelease = { author: "Flodoro", published: "2026-12-15" }
export type PublicContent = {
  title: string
  description: string
  section: "product" | "tools" | "guides"
  scene: string
  sections?: readonly Section[]
  faq?: readonly (readonly [question: string, answer: string])[]
  related: readonly PublicKey[]
  article?: { author: string; published?: string; modified?: string }
  references?: readonly Reference[]
}

const pomodoro = {
  label: "Francesco Cirillo’s Pomodoro Technique",
  url: "https://www.pomodorotechnique.com/",
}
const nhs = {
  label: "NHS guidance on ADHD in adults",
  url: "https://www.nhs.uk/conditions/adhd-adults/",
}
const studying = {
  label: "John Dunlosky, Strengthening the Student Toolbox",
  url: "https://www.aft.org/sites/default/files/dunlosky_0.pdf",
}

export const publicContent: Record<PublicKey, PublicContent> = {
  random: {
    title: "Random Pomodoro Timer",
    description:
      "Roll a whole-minute focus session from a range you choose. See the duration before starting this free browser timer.",
    section: "product",
    scene: "greenhouse",
    related: ["variableGuide", "challenge", "study"],
    sections: [
      {
        heading: "Choose a window, then roll",
        paragraphs: [
          "The default range is 25–55 minutes. A roll can land on any whole minute within the bounds, including either end. Review the result before you start. Once the clock is running, Pause, Resume, and Reset apply to that same duration.",
          "A little variety may make a repeated routine feel more engaging. Try the same bounds for a few sessions and see whether the reveal makes starting easier for you.",
        ],
      },
      {
        heading: "Three ranges to try",
        steps: [
          "10–18 minutes for clearing one small task or reading a short section.",
          "25–40 minutes for drafting a few paragraphs or reviewing a set of notes.",
          "35–55 minutes for an uninterrupted block when your calendar can accommodate the longest roll.",
        ],
      },
    ],
    faq: [
      [
        "Can the timer roll exactly 37 minutes?",
        "Yes. Every integer minute in the range has the same chance, including 37 whenever it falls between your chosen bounds.",
      ],
      [
        "What if the roll is longer than I have?",
        "Reroll before starting or set your maximum to the amount of time you can realistically spend.",
      ],
      [
        "Does this timer earn XP?",
        "This standalone timer keeps its own session in this tab. Open the full Flodoro app for missions, XP and keepsakes.",
      ],
    ],
  },
  flexible: {
    title: "ADHD-Friendly Focus Timer",
    description:
      "Try a flexible focus routine with a duration you reveal before starting, optional pauses, quiet environments, and controllable audio.",
    section: "product",
    scene: "study",
    related: ["flexibleGuide", "random", "rewards"],
    references: [nhs],
    sections: [
      {
        heading: "Make the next step small",
        paragraphs: [
          "Difficulty organizing tasks or staying focused can be part of ADHD. Similar difficulties can also happen for other reasons. Flodoro is a productivity tool. For concerns about symptoms or care, use the NHS information or speak with a qualified professional.",
        ],
      },
      {
        heading: "Set up a routine you can change",
        steps: [
          "Name a visible first action, such as opening your notes and answering one question.",
          "Choose a range you have room for. Ten to fifteen minutes is a starting experiment when 25 minutes feels too long.",
          "Reveal a mission and review the duration. In the full app, choose Pausable for interruption-heavy work or Unpausable for a voluntary challenge. You can always end early.",
          "Try a quiet illustration or enable optional ambient sound if you prefer it. Reduced motion and Quiet mode are available in the app.",
        ],
      },
    ],
    faq: [
      [
        "Is Flodoro a treatment for ADHD?",
        "Flodoro is a focus timer. It does not diagnose or treat ADHD, and the randomized approach has no claimed clinical advantage.",
      ],
      [
        "Do I have to finish a session?",
        "You can end a session whenever you need to. The full app keeps the XP and rewards you already earned.",
      ],
      [
        "Can I use it in silence?",
        "Yes. Ambient sound is optional and off by default in the app. This page’s challenge tool is silent.",
      ],
    ],
  },
  rewards: {
    title: "Gamified Pomodoro Timer",
    description:
      "Preview an illustrated focus mission and see how Flodoro turns completed focus time into XP, keepsakes, and earned timed rest.",
    section: "product",
    scene: "harbor",
    related: ["rewardsGuide", "challenge", "random"],
    sections: [
      {
        heading: "The loop from reveal to rest",
        steps: [
          "Reveal a mission and an exact whole-minute focus duration. The default 25–55 range might give you 27, 41, or 54 minutes.",
          "Work until the countdown finishes. A completed session earns 10 base XP plus 1 XP per minute, so 31 minutes awards 41 XP.",
          "Level up as XP accumulates and collect keepsakes. Try Enchanted Forest, Moonlit Observatory, and Cloud Workshop.",
          "Earn 1 Rest Credit per completed minute. Ordinary timed breaks cost 3 RC per minute. Separately, each completed minute adds 1 Special Rest point, and each 100 points earns one 20-minute Lakeside Retreat token.",
        ],
      },
      {
        heading: "Keep rewards low-pressure",
        paragraphs: [
          "Timed rest in the app is optional. Bank credits for later or step away anytime. A short session can still be worthwhile, and ending it early leaves the rewards you already earned intact.",
        ],
      },
    ],
    faq: [
      [
        "Does the preview change my progress?",
        "No. The reveal is a product demo. Real XP, keepsakes, and rest rewards come only from completed focus in the full app.",
      ],
      [
        "Where are my rewards saved?",
        "The full app stores progress in your browser on this device.",
      ],
    ],
  },
  study: {
    title: "Online Study Timer",
    description:
      "Run a quiet study block with a set length or a random draw. Build routines around practice questions, reading, and exam revision.",
    section: "product",
    scene: "study",
    related: ["schedule", "calculator", "studyGuide"],
    references: [studying],
    sections: [
      {
        heading: "Match the block to the material",
        steps: [
          "15 minutes for a quick closed-book recall check. Spend the last few minutes marking what you missed.",
          "25 minutes for one practice topic. Do a short question set, then write one correction you can revisit tomorrow.",
          "50 minutes for a longer mock section or a problem set with room to review your working. Leave time to pause before moving on.",
        ],
      },
      {
        heading: "Plan tomorrow’s revision today",
        paragraphs: [
          "End each block by noting the next question to answer. Across several days, leave room for practice testing and revisiting material. The guide below explains how to allocate time and handle interruptions.",
        ],
      },
    ],
    faq: [
      [
        "Can I pick an exact study duration?",
        "Yes. Use Set length on this standalone tool, then prepare the time before starting. The full Flodoro app uses randomized work durations.",
      ],
      [
        "Does changing the room affect the clock?",
        "No. The room is selected when you prepare the block. Pause and Resume still use the original countdown.",
      ],
      [
        "Can I plan several subjects?",
        "Use the study schedule generator to alternate subjects and include breaks, then return here for the next block.",
      ],
    ],
  },
  tools: {
    title: "Free Focus & Study Tools",
    description:
      "Plan study blocks, calculate Pomodoro schedules, draw a focus challenge, or start a quiet timer without an account.",
    section: "tools",
    scene: "greenhouse",
    related: ["random", "studyGuide"],
  },
  calculator: {
    title: "Pomodoro Calculator",
    description:
      "Calculate how many focus blocks and breaks fit in the time you have, including an optional long-break cadence.",
    section: "tools",
    scene: "greenhouse",
    related: ["schedule", "study", "studyGuide"],
    sections: [
      {
        heading: "Fit a schedule into your window",
        paragraphs: [
          "Enter the minutes available, focus length, and usual break. Set Long break every to 0 to switch off the longer break. The timeline adds a break only when another full focus block fits after it.",
          "With 90 minutes, 25-minute focus blocks and 5-minute breaks, you can fit three blocks and two breaks, with 5 minutes spare. These are arithmetic results for your inputs. Choose lengths that work for the task.",
        ],
      },
    ],
    faq: [
      [
        "Why isn’t there a break after the last session?",
        "The calculator treats breaks as gaps between focus blocks. It leaves any time after your last block unallocated.",
      ],
    ],
  },
  schedule: {
    title: "Study Schedule Generator",
    description:
      "Build a study plan from available time, number of subjects, a focus range, and a break preference. Copy or print the result.",
    section: "tools",
    scene: "study",
    related: ["study", "calculator", "studyGuide"],
    sections: [
      {
        heading: "Turn spare time into a sequence",
        paragraphs: [
          "Use subject numbers as placeholders, then match them to your own tasks on paper or wherever you keep your notes. Blocks rotate through the subjects and keep each focus interval inside your bounds. If the remaining time is too short for another block, it stays spare.",
          "For a 90-minute evening with three subjects, try a 20–25 minute range and 5-minute breaks. Regenerate to see a different draw and starting subject. Copy or print the plan once it looks workable.",
        ],
      },
    ],
    faq: [
      [
        "What if not every subject fits?",
        "Increase available time, lower your minimum, or reduce the number of subjects. The plan never overbooks your time to fit an extra subject.",
      ],
    ],
  },
  challenge: {
    title: "Focus Challenge Generator",
    description:
      "Reveal a playful challenge from Flodoro’s mission catalog, choose a task type, and start a countdown from a range you set.",
    section: "tools",
    scene: "harbor",
    related: ["rewards", "random", "flexible"],
    sections: [
      {
        heading: "Give one task an adventure",
        paragraphs: [
          "Pick the kind of work and a time window. Reveal shows an actual Flodoro mission and an exact duration. Reroll before Start if you want a different challenge. Try a task small enough to begin within the first minute.",
          "A reading challenge might be a 27-minute effort to finish a section and write one sentence about it. A drafting challenge might be a rough opening and a list of what comes next.",
        ],
      },
    ],
    faq: [
      [
        "Does Start open the full app?",
        "Start runs this tool’s own countdown. Use Open Flodoro for your saved settings, missions, and rewards. The tool leaves any existing Flodoro session alone.",
      ],
    ],
  },
  blog: {
    title: "Focus & Study Guides",
    description:
      "Practical guides to variable focus intervals, flexible routines, low-pressure rewards, and schedules that leave room for breaks.",
    section: "guides",
    scene: "greenhouse",
    related: ["tools", "random"],
  },
  variableGuide: {
    title: "What Is a Randomized Pomodoro Timer?",
    description:
      "See how a pre-start duration roll differs from a classic Pomodoro, and run a simple experiment with three time ranges.",
    section: "guides",
    scene: "greenhouse",
    article: firstArticleRelease,
    related: ["random", "flexibleGuide", "calculator"],
    references: [pomodoro],
    sections: [
      {
        heading: "A classic cycle and a variable one",
        paragraphs: [
          "The classic Pomodoro Technique uses a 25-minute focus interval followed by a short break, with a longer break after several cycles. The fixed length makes it easy to estimate where a session will end. A randomized timer keeps the countdown but lets you set bounds and draws the exact duration before work begins.",
        ],
      },
      {
        heading: "Choose a range that fits the task",
        paragraphs: [
          "If you have 30 minutes before a meeting, an 18–25 minute range leaves room to put away your notes. If you already know your task needs a predictable 25 minutes, a fixed timer makes more sense. Surprise is helpful only if you can accept either end of the range.",
        ],
      },
      {
        heading: "A three-session experiment",
        steps: [
          "Run one fixed block on a task you know reasonably well. Record whether it was easy to start and whether the finish interrupted a useful step.",
          "Try a nearby randomized range on two comparable tasks. Leave your maximum below any next commitment. Reroll before starting if the result is a poor fit, and record that too.",
          "Compare your notes. Keep the range if choosing a duration felt easier. Narrow it if the extremes were awkward, or use a fixed timer on tasks with a firm handoff.",
        ],
      },
      {
        heading: "Try a roll in Flodoro",
        paragraphs: [
          "Open the random timer below, leave the default 25–55 range or set your own bounds, and select Randomize. The whole-minute result is revealed before Start. If you would rather pause after an interruption, Pause and Resume keep the original roll.",
        ],
      },
    ],
  },
  flexibleGuide: {
    title: "Why the Pomodoro Technique Doesn’t Work for Everyone",
    description:
      "Notice when fixed sessions help, when interruptions make them awkward, and which small timer adjustments to try.",
    section: "guides",
    scene: "study",
    article: firstArticleRelease,
    related: ["flexible", "random"],
    references: [pomodoro, nhs],
    sections: [
      {
        heading: "Look at the work before blaming the timer",
        paragraphs: [
          "A fixed block is a useful boundary for answering messages or doing a short question set. The same boundary can land halfway through debugging, writing, or another task that takes time to load into context. Conversely, 25 minutes can feel too long when the next action is still unclear.",
        ],
      },
      {
        heading: "Give interruptions a place in the plan",
        paragraphs: [
          "When a question arrives, jot down just enough to get back to your current work later, such as the file name or the next problem number. Pause if you expect to return. End the block if the interruption has become the real priority. A short handoff note is more useful than a record of a broken streak.",
        ],
      },
      {
        heading: "Change one thing at a time",
        steps: [
          "For work that feels hard to begin, try 8–12 minutes and name one first action.",
          "For work that feels hard to stop, choose a range with enough room to reach a useful checkpoint. Use the last minute to leave a note for your next block.",
          "For an interruption-heavy day, try pausing instead of restarting. After a few comparable tasks, keep the setting that made returning easier.",
        ],
      },
      {
        heading: "Use flexibility without making new rules",
        paragraphs: [
          "Choose quiet or sound, a fixed deadline or a revealed duration, and a break that fits your actual day. Flodoro offers those choices as productivity tools. If focus difficulties are persistent or affecting your daily life, the NHS guide offers information about assessment and support.",
        ],
      },
    ],
  },
  rewardsGuide: {
    title: "How to Gamify Your Productivity Without Making It Another Chore",
    description:
      "Define a small win, make progress visible, and use optional rewards without turning the system into extra work.",
    section: "guides",
    scene: "harbor",
    article: firstArticleRelease,
    related: ["rewards", "challenge"],
    sections: [
      {
        heading: "Give the game a clear finish line",
        paragraphs: [
          "Choose a result you can recognize, such as drafting a paragraph or checking three practice questions. You can still count a focus interval as worthwhile when the result needs more work. Your timer measures a session, while you judge the task.",
        ],
      },
      {
        heading: "Make progress visible in one place",
        paragraphs: [
          "A note with three boxes can be enough. In Flodoro, the mission reveal and XP bar show that a timed session happened. You can compare those sessions with the work you actually completed instead of treating a higher level as a productivity score.",
        ],
      },
      {
        heading: "Pick a reward you would enjoy anyway",
        paragraphs: [
          "A cup of tea, a short walk, or opening a familiar illustrated room can mark the end of a block. Keep the options easy to ignore. When setting up trackers or chasing the next unlock takes time away from the task, drop the extra layer.",
        ],
      },
      {
        heading: "Try novelty in the setup",
        steps: [
          "Keep the task and finish line the same, then change the room or reveal a different mission.",
          "Choose one small cue you enjoy and use it for several sessions. If you begin reorganizing the game more than doing the work, go back to a plain timer.",
          "Treat rest as a normal part of the day. If you use Flodoro’s earned timed breaks or retreats, save them for when a themed timer sounds enjoyable.",
        ],
      },
    ],
  },
  studyGuide: {
    title: "How to Build a Study Schedule That You Can Actually Follow",
    description:
      "Turn a real time budget into a study plan with worked examples, breaks, retrieval practice, and room for interruptions.",
    section: "guides",
    scene: "study",
    article: firstArticleRelease,
    related: ["study", "schedule", "calculator"],
    references: [studying],
    sections: [
      {
        heading: "Start with usable minutes",
        paragraphs: [
          "Subtract meals, travel, and fixed commitments before you plan. Keep one margin at the end. Write the specific outputs you want, such as ten practice questions and a list of errors, instead of a vague goal to study everything.",
        ],
      },
      {
        heading: "Work a 95-minute example",
        steps: [
          "25 minutes on algebra problems. Take 5 minutes to get up and reset.",
          "25 minutes recalling biology terms from memory. Take another 5 minutes away from the page.",
          "25 minutes marking problems or retesting the terms you missed. Keep 10 minutes free for a question that took longer than expected.",
        ],
      },
      {
        heading: "Give the next session a job",
        paragraphs: [
          "Practice testing and spaced practice have evidence behind them. An ordinary way to use both is to recall material with the notes closed, check your answers, and pick a short set of mistakes to revisit on another day. The schedule provides room for that work. It does not need to prescribe the same interval every time.",
        ],
      },
      {
        heading: "When the plan gets interrupted",
        paragraphs: [
          "Spend the spare minutes first. If those are gone, move the least urgent block to another day or shorten it to one minimum useful task. Keep a real break on a longer evening. At the end, carry forward a single next action so tomorrow’s first block is easier to start.",
        ],
      },
    ],
  },
}

export function publicKeyFor(path: string): PublicKey | undefined {
  const clean = path.replace(/\/+$/, "").replace(/\.html$/, "")
  return (Object.keys(publicPaths) as PublicKey[]).find(
    (key) => publicPaths[key] === clean
  )
}
