/* ─────────────────────────────────────────────────────────────
   21st birthday party world — edit this file to update the copy.

   When a detail is confirmed: change the matching `answer` below
   (what the cashier says) and the matching row in `signRows`
   (what the signboard shows). `venue`, `dressCode` and `schedule` are also
   shown on the /21stbirthday invitation. If the start or end time changes, change
   the calendar times in app/21stbirthday/page.tsx too.
   ───────────────────────────────────────────────────────────── */

export const venue = "Cheras / KL area";

export const dressCode = "Casual";

export const schedule = [
  { time: "6:00 - 7:30pm", what: "Activities (TBD)" },
  { time: "7:30pm",        what: "Buka puasa together + potluck dinner" },
  { time: "8:15pm",        what: "To be revealed" },
  { time: "10:00pm",       what: "End, or stay for the after party / stayover" },
];

/* Possible activities for the 6pm slot, not confirmed yet. */
export const activityIdeas = [
  { name: "Birthday Roast & Toast", about: "Everyone gets some time to roast Chin Wei, then some to say something genuinely heartfelt." },
  { name: "The Life Trajectory of Chin Wei", about: "Chin Wei explains how life got here, then a trivia round to see who was listening." },
];

export const cashier = {
  name: "mamak boss",
  greeting: "yes boss! makan or tanya?",
  questions: [
    { id: "venue",    ask: "whats the venue of cw's birthday?", answer: "cheras / kl area, boss. exact place, chin wei hasnt told me yet." },
    { id: "theme",    ask: "whats the theme?",                  answer: "casual je boss. no need to think so hard." },
    { id: "schedule", ask: "whats the schedule?",               answer: "6 to 7.30 activities, maybe roast and toast, maybe chin wei trivia. 7.30 we buka puasa together, potluck ah. 8.15... secret. 10 finish, but can stay for the after party or stayover." },
    { id: "dress",    ask: "what should i wear?",               answer: "casual can already. come comfortable." },
  ],
  leave: "ok thanks boss, bye",
};

export const signRows = [
  { label: "when",       value: "6 March 2027, 6pm - 10pm" },
  { label: "venue",      value: venue },
  { label: "theme",      value: "Casual" },
  { label: "dress code", value: dressCode },
];

/* Things guests mutter to themselves. */
export const soloLines = [
  "teh tarik kurang manis satu!",
  "hmm... what to order",
  "la la la~",
  "nice breeze tonight",
  "should i get another roti?",
  "where's the birthday boy?",
  "ooh, a cat",
  "i came for the food",
  "how long until march?",
  "21 already ah...",
  "casual theme, my favourite",
  "boss! kira!",
  "...zzz. huh?",
  "i like it here",
];

export const eatLines = [
  "wah, sedap",
  "sambal power",
  "roti banjir best",
  "maggi goreng supremacy",
  "nom nom nom",
  "one more teh ais",
  "so full already...",
  "kuah campur, always",
];

/* Little two-person chats, spoken line by line, taking turns.
   {a} and {b} become the two guests' names. */
export const chats: string[][] = [
  ["eh {b}, you came!", "of course la {a}!"],
  ["what are you wearing?", "casual lah", "same..."],
  ["did you get a present?", "...was i supposed to?", "uh oh"],
  ["you know the venue?", "ask the boss", "cheras side, he say"],
  ["roti canai or tosai?", "why not both", "respect"],
  ["how do you know cw?", "long story", "i have time"],
  ["{b}! sit with us!", "coming coming"],
  ["who's singing the song?", "all of us, badly", "perfect"],
  ["did you see that goal?", "i was eating", "bro."],
];
