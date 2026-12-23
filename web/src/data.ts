export interface Word {
  word: string;
  meaning: string;
  usage: string;
  example: string;
  translation: string;
  collocation: string;
}
export interface Group {
  title: string;
  description: string;
  words: string[];
}
const rows = [
  [
    "reduce",
    "减少，降低",
    "强调主动使数量或程度变小",
    "The company plans to reduce its operating costs.",
    "公司计划降低运营成本。",
    "reduce costs",
  ],
  [
    "decrease",
    "减少，下降",
    "强调数量或程度的变化，可及物或不及物",
    "The temperature decreased steadily overnight.",
    "夜间气温持续下降。",
    "a decrease in temperature",
  ],
  [
    "decline",
    "下降；婉拒",
    "描述下降趋势，也可表示礼貌拒绝",
    "She politely declined the invitation.",
    "她礼貌地拒绝了邀请。",
    "decline an invitation",
  ],
  [
    "maintain",
    "维持，保持；保养",
    "强调使状态继续，或对物品进行保养",
    "It is important to maintain a healthy balance.",
    "保持健康的平衡很重要。",
    "maintain a balance",
  ],
  [
    "retain",
    "保留，留住",
    "强调继续拥有原有的事物",
    "The building retains its original character.",
    "这栋建筑保留了原有的特色。",
    "retain its character",
  ],
  [
    "sustain",
    "支撑，维持；遭受",
    "强调支持某事持续一段时间",
    "The team cannot sustain this pace forever.",
    "团队无法永远保持这样的节奏。",
    "sustain growth",
  ],
  [
    "say",
    "说，表达",
    "侧重说出的内容",
    "She said that she would be late.",
    "她说她会迟到。",
    "say something",
  ],
  [
    "tell",
    "告诉，讲述",
    "通常后接被告知的对象",
    "Please tell me the truth.",
    "请告诉我真相。",
    "tell the truth",
  ],
  [
    "speak",
    "说话；讲某种语言",
    "侧重说话能力、语言或正式发言",
    "He speaks three languages.",
    "他会说三种语言。",
    "speak English",
  ],
  [
    "talk",
    "交谈；讲话",
    "侧重双方交流或谈论某个话题",
    "We talked about the project.",
    "我们谈论了这个项目。",
    "talk about",
  ],
  [
    "see",
    "看见；理解；见面",
    "强调视觉感知的结果",
    "Can you see the mountains from here?",
    "你从这里能看见山吗？",
    "see a doctor",
  ],
  [
    "look",
    "看，朝……看；外观",
    "强调主动把目光转向某处",
    "Look at the picture carefully.",
    "仔细看这张图片。",
    "look at",
  ],
  [
    "watch",
    "观看，留意；手表",
    "强调持续观看动态事物",
    "We watched the birds in the garden.",
    "我们观察花园里的鸟。",
    "watch a film",
  ],
  [
    "think",
    "思考，认为",
    "表达想法或进行思考",
    "I think this is a good idea.",
    "我认为这是个好主意。",
    "think about",
  ],
  [
    "assume",
    "假定；承担",
    "在缺乏确认时假定某事为真",
    "Do not assume that everyone agrees.",
    "不要假定所有人都同意。",
    "assume responsibility",
  ],
  [
    "infer",
    "推断",
    "根据证据或线索得出结论",
    "We can infer her meaning from the context.",
    "我们可以从上下文推断她的意思。",
    "infer from",
  ],
  [
    "obtain",
    "获得，取得",
    "较正式地表示获得某物",
    "You need to obtain permission first.",
    "你需要先获得许可。",
    "obtain permission",
  ],
  [
    "acquire",
    "获得；习得",
    "常指逐渐获得知识、技能或资产",
    "Children acquire language through interaction.",
    "儿童通过互动习得语言。",
    "acquire a skill",
  ],
  [
    "achieve",
    "达到，实现",
    "强调经过努力达成目标或结果",
    "She worked hard to achieve her goal.",
    "她努力实现自己的目标。",
    "achieve a goal",
  ],
  [
    "affect",
    "影响",
    "通常作动词，表示对某事产生影响",
    "Sleep can affect your concentration.",
    "睡眠会影响你的注意力。",
    "affect health",
  ],
  [
    "effect",
    "效果，结果；促成",
    "常作名词表示结果，也可作动词表示促成",
    "The change had a positive effect.",
    "这一变化产生了积极的影响。",
    "have an effect on",
  ],
  [
    "influence",
    "影响，塑造",
    "指影响人或事物的发展和决定",
    "Friends can influence our choices.",
    "朋友会影响我们的选择。",
    "influence a decision",
  ],
];
export const initialWords: Word[] = rows.map(
  ([word, meaning, usage, example, translation, collocation]) => ({
    word: word!,
    meaning: meaning!,
    usage: usage!,
    example: example!,
    translation: translation!,
    collocation: collocation!,
  }),
);
export const groups: Group[] = [
  {
    title: "减少与下降",
    description: "主动降低、数量变化、趋势下降与婉拒。",
    words: ["reduce", "decrease", "decline"],
  },
  {
    title: "保持与维持",
    description: "维持状态、保留已有事物、支持长期持续。",
    words: ["maintain", "retain", "sustain"],
  },
  {
    title: "说与交流",
    description: "说出的内容、告知对象、语言能力及交谈。",
    words: ["say", "tell", "speak", "talk"],
  },
  {
    title: "看与观看",
    description: "视觉感知、主动看向、持续观看。",
    words: ["see", "look", "watch"],
  },
  {
    title: "思考与推断",
    description: "一般想法、未证实的假设、根据证据推断。",
    words: ["think", "assume", "infer"],
  },
  {
    title: "获得与实现",
    description: "正式取得、逐渐习得或获得、达成结果。",
    words: ["obtain", "acquire", "achieve"],
  },
  {
    title: "影响与结果",
    description: "影响的动作、产生的结果、长期塑造。",
    words: ["affect", "effect", "influence"],
  },
];
