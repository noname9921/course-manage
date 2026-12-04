import { type Questions } from "../types/question";
import { type Listening } from "../types/listening";
import type { ReadingProps } from "../types/reading";
import type { Vocabulary } from "../types/vocabulary";
import type { Grammar } from "../types/grammar";
export const mockQuestions: Questions = {
  title: "Post-reading",
  questions: [
    {
      id: "q-001",
      questionType: "mcq",
      question: "What is the main idea of the passage?",
      choices: [
        "Cities are growing faster than villages",
        "Rivers shaped early human settlements",
        "Farming was invented independently twice",
        "Trade routes replaced rivers",
      ],
      shuffle: true,
    },
    {
      id: "q-002",
      questionType: "mcq",
      question: "Which civilization is mentioned first?",
      choices: ["Sumer", "Egypt", "Indus Valley"],
    },
    {
      id: "q-003",
      questionType: "short-answer",
      question: "Name one reason people settled near rivers.",
      min: 50,
      max: 500,
    },
    {
      id: "q-004",
      questionType: "short-answer",
      question: "What does the author mean by 'fertile'?",
      min: 10,
      max: 200,
    },
    {
      id: "q-005",
      questionType: "paragraph",
      question: "In your own words, summarize the author's argument.",
      vn: "Bằng từ ngữ của bạn, tóm tắt lập luận của tác giả.",
      min: 50,
      max: 1000,
    },
  ]
}

export const mockReading: ReadingProps = {
  instruction: "Read the following passage. Then, answer the exercises below",
  id: "r-001",
  title: "Rivers and Early Cities",
  author: "A. Nguyen",
  paragraphs: [
    "Long before roads, rivers were the highways of the ancient world.",
    "Settlements clustered along their banks because the soil was fertile and water was never far away.",
    "Over centuries, these small villages grew into the first cities.",
  ],
};

export const mockListenings: Listening[] = [
  {
    title: "Rescheduling the school trip",
    instruction: "Listen to the audio.",
    id: "listening-1",
    passage:
      "Hi, Tom. This is Anna. I'm calling about the school trip on Friday. We're meeting at the front gate at eight o'clock, not nine. Please bring a packed lunch and a bottle of water. See you there!",
    speed: 0.9,
    gender: "female",
    allowTranscript: true,
  },
  {
    title: "The city library's schedule",
    instruction: "Listen to the audio.",
    id: "listening-2",
    passage:
      "Welcome to the city library. The library is open from nine in the morning to six in the evening, Monday to Saturday. It is closed on Sundays. You can borrow up to five books for two weeks.",
    speed: 1,
    gender: "male",
    allowTranscript: false,
  },
  {
    title: "Lily",
    instruction: "Listen to the audio.",
    id: "listening-3",
    passage:
      "My name is Lily and I live in a small house near the park. Every morning I walk my dog, Max, before school. On weekends, we play football with my friends.",
    speed: 0.8,
    gender: "female",
    allowTranscript: true,
  },
];

export const mockVocabulary: Vocabulary[] = [
  {
    instruction: "Match each word with its meaning, then use it in a sentence.",
    title: "Academic Essentials",
    description: "Words you'll run into constantly in academic writing and scholarship essays.",
    words: [
      {
        en: "ubiquitous",
        vi: "phổ biến khắp nơi",
        meaning_en: "present or found everywhere",
        meaning_vn: "có mặt ở khắp mọi nơi"
      },
      {
        en: "meticulous",
        vi: "tỉ mỉ",
        meaning_en: "showing great attention to detail",
        meaning_vn: "cẩn thận đến từng chi tiết"
      },
      {
        en: "scrutinize",
        vi: "xem xét kỹ lưỡng",
        meaning_en: "to examine something very carefully"
      },
      {
        en: "paradigm",
        meaning_en: "a typical model or pattern of something",
        meaning_vn: "mô hình, khuôn mẫu"
      },
      {
        en: "ambiguous"
      }
    ]
  },
  {
    title: "Everyday Verbs",
    description: "Common verbs with simple definitions, good for B1 to B2 review.",
    words: [
      {
        en: "postpone",
        vi: "hoãn lại",
        meaning_en: "to delay something until a later time",
        meaning_vn: "dời sang thời điểm muộn hơn"
      },
      {
        en: "inspire",
        vi: "truyền cảm hứng",
        meaning_en: "to fill someone with the urge to do something",
        meaning_vn: "khơi dậy động lực cho ai đó"
      },
      {
        en: "overcome",
        vi: "vượt qua",
        meaning_en: "to succeed in dealing with a problem or difficulty"
      },
      {
        en: "contribute",
        vi: "đóng góp",
        meaning_vn: "góp phần vào một việc chung"
      }
    ]
  },
  {
    instruction: "Translate each word, then write one sentence using it.",
    title: "Technology & Computing",
    description: "Core tech vocabulary for reading documentation and CP editorials.",
    words: [
      {
        en: "algorithm",
        vi: "thuật toán",
        meaning_en: "a step-by-step procedure for solving a problem",
        meaning_vn: "quy trình từng bước để giải quyết bài toán"
      },
      {
        en: "recursion",
        vi: "đệ quy",
        meaning_en: "when a function calls itself to solve smaller versions of a problem"
      },
      {
        en: "latency",
        vi: "độ trễ",
        meaning_en: "the delay before a transfer of data begins"
      },
      {
        en: "deprecated",
        vi: "không còn khuyến khích dùng",
        meaning_en: "still works but discouraged because it may be removed later"
      },
      {
        en: "scalable"
      }
    ]
  }
];

export const mockGrammar: Grammar[] = [
  {
    title: "Continuous Tenses",
    instruction: "Read the following grammar. Then use it to complete the exercises below.",
    description: "Describes actions happening at a specific moment or in progress.",
    structure: "S + V_to-be + V_ing",
    examples: [
      "She is reading a book.",
      "They were playing chess when I arrived.",
    ],
    other_structure: [
      {
        structure: "S + V_to-be + not + V_ing",
        examples: "He isn't listening to me.",
      },
      {
        structure: "V_to-be + S + V_ing?",
        examples: "Are you coming tonight?",
      },
    ],
  },
  {
    title: "Present Perfect",
    description: "Links a past action or state to the present.",
    structure: "S + have/has + V_pp",
    examples: [
      "I have finished my homework.",
      "She has lived here since 2020.",
    ],
    other_structure: [
      {
        structure: "S + have/has + not + V_pp",
        examples: "We haven't seen that film yet.",
      },
      {
        structure: "Have/Has + S + V_pp?",
        examples: "Have you ever been to Japan?",
      },
    ],
  },
  {
    title: "Used To",
    description: "Talks about past habits or states that no longer continue.",
    structure: "S + used to + V_inf",
    examples: ["He used to smoke, but he quit last year."],
    other_structure: [
      {
        structure: "S + V_to-be/get used to + V_ing",
        examples: "I'm used to waking up early.",
      },
    ],
  },
  {
    title: "Second Conditional",
    description: "Talks about unlikely or imaginary situations in the present or future.",
    structure: "If + S + V_ed, S + would + V_inf",
    examples: [
      "If I won the lottery, I would travel the world.",
      "She would help you if she knew how.",
    ],
    other_structure: [
      {
        structure: "If + S + were + ..., S + would + V_inf",
        examples: "If I were you, I would apologize.",
      },
    ],
  },
];