// Seeded loops + one reframe card per loop. Generic labels; editable in-app.
export type SeedLoop = {
  key: string;
  label: string;
  trigger: string;
  thought: string;
  reframe: string;
  principle: string;
  next_move: string;
  minutes: number;
};

export const SEED: SeedLoop[] = [
  {
    key: "relationship_insecurity",
    label: "Relationship insecurity",
    trigger: "Hungry, sitting still, unmotivated",
    thought: "Why would my partner want to be with me?",
    reframe: "I don't need to audition for love.",
    principle: "Hunger talks loud. It isn't the truth.",
    next_move: "Eat something real, then change rooms.",
    minutes: 15,
  },
  {
    key: "future_tripping",
    label: "Future-tripping",
    trigger: "Uncertainty in the relationship",
    thought: "I'm losing him.",
    reframe: "I can't predict the future. I can live today.",
    principle: "Today is the only place I can act.",
    next_move: "Put the phone down and walk outside.",
    minutes: 10,
  },
  {
    key: "work_conflict",
    label: "Work conflict rumination",
    trigger: "Someone went around me",
    thought: "They went behind my back.",
    reframe: "This deserves a conversation, not an entire day of suffering.",
    principle: "Regulate the reaction. Address the behavior.",
    next_move: "Write down what you'll say in that conversation tomorrow.",
    minutes: 10,
  },
  {
    key: "career_doubt",
    label: "Career doubt",
    trigger: "Low energy, scrolling",
    thought: "I'm not qualified for anything.",
    reframe: "My emotional state is not my résumé.",
    principle: "Low energy lies about my ability.",
    next_move: "Drink water, then open the doc and do 5 minutes.",
    minutes: 5,
  },
  {
    key: "comparison",
    label: "Comparison",
    trigger: "Social media",
    thought: "Everyone is ahead of me.",
    reframe: "Their timeline is not my deadline.",
    principle: "Compare to yesterday's me, not their highlight reel.",
    next_move: "Close the app, stand up, do one task for 5 minutes.",
    minutes: 5,
  },
  {
    key: "lost_day",
    label: "Lost-day spiral",
    trigger: "Afternoon, nothing done",
    thought: "I've wasted the entire day.",
    reframe: "I can change the direction of the next five minutes.",
    principle: "The day isn't over. Neither am I.",
    next_move: "Pick the smallest task and do it for 5 minutes.",
    minutes: 5,
  },
  {
    key: "urge_to_unload",
    label: "Urge to unload",
    trigger: "A thought I want to say right now",
    thought: "I need to talk about this immediately.",
    reframe: "I can hold a thought without expressing it.",
    principle: "Not every thought needs an audience.",
    next_move: "Write it in your notes. Decide tomorrow if it still matters.",
    minutes: 5,
  },
  {
    key: "waiting_to_feel_ready",
    label: "Waiting to feel ready",
    trigger: "Before any task",
    thought: "I need to feel better first.",
    reframe: "I can take action while feeling uncomfortable.",
    principle: "Action creates the feeling, not the other way around.",
    next_move: "Start for 2 minutes. You're allowed to stop after.",
    minutes: 2,
  },
];
