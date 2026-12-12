import type { Question } from './questions'

// 英文題庫：題目順序、id、題型、選項順序與正解皆與中文題庫相同，
// 這樣同一份 useQuiz 邏輯在兩個語系下行為一致（結構一致性由測試守住）。
export const QUESTION_BANK_EN: readonly Question[] = [
  // 球場規則（4 題）
  {
    id: 'court-01',
    type: 'multiple-choice',
    guideAnchor: 'court',
    text: 'What are the dimensions of a standard pickleball court (doubles)?',
    options: [
      '6.1 m × 13.4 m',
      '7 m × 14 m',
      '5.5 m × 12 m',
      '6 m × 14.6 m',
    ],
    correctIndex: 0,
    explanation:
      'A standard pickleball court is 20 ft × 44 ft, about 6.1 m × 13.4 m, similar in size to a badminton court.',
  },
  {
    id: 'court-02',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: 'How far does the Kitchen (Non-Volley Zone) extend back from the net?',
    options: ['2.13 m (7 ft)', '1.83 m (6 ft)', '2.5 m', '3 m'],
    correctIndex: 0,
    explanation:
      'The Kitchen extends 7 feet (about 2.13 m) from the net on each side and is the most strategic area of a pickleball court.',
  },
  {
    id: 'court-03',
    type: 'true-false',
    guideAnchor: 'court',
    text: 'Pickleball singles and doubles are played on a court of the same size.',
    correct: true,
    explanation:
      'Singles and doubles are both played on the same 20 × 44 ft court. Unlike tennis, there are no separate singles sidelines.',
  },
  {
    id: 'court-04',
    type: 'multiple-choice',
    guideAnchor: 'court',
    text: 'What is the height of a pickleball net at the center?',
    options: [
      '86 cm (34 in)',
      '91.44 cm (36 in)',
      '80 cm (31.5 in)',
      '100 cm (39 in)',
    ],
    correctIndex: 0,
    explanation:
      'The net is 34 inches (about 86 cm) high at the center and 36 inches (91.44 cm) at the sidelines, so it dips slightly in the middle.',
  },
  // 發球規則（5 題）
  {
    id: 'serve-01',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: 'On a volley serve, the ball must be no higher than which part of the body when the paddle contacts it?',
    options: ['Waist', 'Shoulders', 'Chest', 'Elbow'],
    correctIndex: 0,
    explanation:
      "On a volley serve, the ball must be no higher than the server's waist at contact; the paddle must also be moving in a clear upward arc, and the highest point of the paddle head must not be above the highest part of the wrist joint. A drop serve is exempt from all three requirements.",
  },
  {
    id: 'serve-02',
    type: 'true-false',
    guideAnchor: 'serve',
    text: "At the moment the serve is hit, neither of the server's feet may touch the baseline or the court.",
    correct: true,
    explanation:
      'At the moment the serve is hit, at least one foot must be on the ground behind the baseline, neither foot may touch the baseline or the court, and neither foot may touch the ground outside the imaginary extensions of the sideline and centerline (touching an extension itself is legal).',
  },
  {
    id: 'serve-03',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: 'Where must a serve land to be valid?',
    options: [
      'The diagonally opposite service court (beyond the Kitchen)',
      "Anywhere on the opponents' side",
      'Inside the Kitchen',
      'Behind the baseline',
    ],
    correctIndex: 0,
    explanation:
      'A serve must land in the diagonally opposite service court and must not land in the Kitchen (Non-Volley Zone) or on its lines.',
  },
  {
    id: 'serve-04',
    type: 'true-false',
    guideAnchor: 'serve',
    text: 'Under the official rules since 2021, a serve that touches the top of the net and lands in the correct service court is good, and play continues.',
    correct: true,
    explanation:
      'USA Pickleball eliminated the let serve rule in January 2021: a serve that touches the net and lands in the correct service court is in play, and the serve is no longer replayed.',
  },
  {
    id: 'serve-05',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: 'A serve lands on the Kitchen line. What is the result?',
    options: [
      'Fault, loss of serve',
      'In, play continues',
      'Let, replay the serve',
      'Point',
    ],
    correctIndex: 0,
    explanation:
      "A serve that lands on any line of the Kitchen (Non-Volley Zone), including the Kitchen line, counts as landing in the Kitchen. It is a service fault, and the server loses the serve: in singles, that is a side out; in doubles, server 1's fault passes the serve to server 2, and only server 2's fault is a side out.",
  },
  // 計分規則（4 題）
  {
    id: 'score-01',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: 'In traditional (side-out) scoring, which side can score points?',
    options: [
      'Only the serving side',
      'Only the receiving side',
      'Either side',
      'The referee decides',
    ],
    correctIndex: 0,
    explanation:
      'In traditional (side-out) scoring, only the serving side can score. When the receiving side wins a rally, it scores nothing: in singles, it is a side out; in doubles, the serve passes from server 1 to server 2, and only when server 2 loses a rally is it a side out.',
  },
  {
    id: 'score-02',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: 'How many points does a pickleball game usually go to (winning by 2)?',
    options: ['11 points', '15 points', '21 points', '9 points'],
    correctIndex: 0,
    explanation:
      'Standard games are played to 11 points, and you must lead by at least 2 points to win. Some tournaments play to 15 or 21.',
  },
  {
    id: 'score-03',
    type: 'true-false',
    guideAnchor: 'scoring',
    text: 'In doubles, the score is called as three numbers, for example "5-3-2".',
    correct: true,
    explanation:
      'The doubles score is called as "serving side score – receiving side score – server number". For example, "5-3-2" means the serving side has 5, the receiving side has 3, and server 2 is serving.',
  },
  {
    id: 'score-04',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: 'In a doubles score call, what does the third number mean?',
    options: [
      'The server number (1 or 2)',
      'The current game number',
      'A handicap',
      'The number of side switches',
    ],
    correctIndex: 0,
    explanation:
      "The third number is the server number. After each side out, the player who should be on the right according to the team's score serves first as server 1; when the team loses a rally, the partner serves as server 2, and when server 2 loses a rally, it is a side out. At the start of each game, the first serving team gets only one server, so the score is called 0-0-2, and losing one rally is a side out.",
  },
  // 違規與犯規（5 題）
  {
    id: 'foul-01',
    type: 'true-false',
    guideAnchor: 'court',
    text: 'A ball that lands on the sideline or baseline is in.',
    correct: true,
    explanation:
      'A ball that lands on any line is in. The one exception is a serve that lands on a line of the Kitchen (Non-Volley Zone).',
  },
  {
    id: 'foul-02',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: 'Which of the following is always a fault?',
    options: [
      'Volleying the ball while in the Kitchen (Non-Volley Zone)',
      'Volleying the ball near the baseline',
      'Hitting a backhand volley',
      'Hitting a ball that has bounced while standing in the Kitchen',
    ],
    correctIndex: 0,
    explanation:
      'Volleying (hitting the ball before it bounces) in the Kitchen is the most common violation, known as a Kitchen violation. Stepping into the Kitchen to hit a ball that has bounced is legal.',
  },
  {
    id: 'foul-03',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: "During a rally, a ball that touches the top of the net and lands in bounds on the opponents' side is good, and play continues.",
    correct: true,
    explanation:
      "During a rally, a ball that touches the net and lands in bounds on the opponents' side is a legal shot, and play continues.",
  },
  {
    id: 'foul-04',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: "In doubles, where may the receiver's partner stand before the rally starts?",
    options: [
      'Anywhere on their side of the net, on or off the court',
      'Only in the Kitchen (Non-Volley Zone)',
      'Behind the baseline only',
      'Only in their own service court',
    ],
    correctIndex: 0,
    explanation:
      "Except for the server and the receiver, players may stand anywhere on their side of the net, on or off the court. The server's position is strictly regulated (behind the baseline when the serve is hit).",
  },
  {
    id: 'foul-05',
    type: 'true-false',
    guideAnchor: 'kitchen',
    text: 'Stepping into the Kitchen (Non-Volley Zone) is a fault whether or not the player is volleying.',
    correct: false,
    explanation:
      'It is only a fault to step into or touch the Kitchen while volleying. Entering the Kitchen when not volleying is completely legal, for example to hit a ball that has bounced.',
  },
  // 球拍與器材（4 題）
  {
    id: 'equip-01',
    type: 'multiple-choice',
    guideAnchor: 'materials',
    text: 'Compared with fiberglass paddles, what is a characteristic of carbon fiber paddles?',
    options: [
      'Stiffer, with a more controlled feel',
      'Softer and bouncier, with faster ball speed',
      'Heavier and more durable',
      'Cheaper and better for beginners',
    ],
    correctIndex: 0,
    explanation:
      'Carbon fiber faces are stiffer and thinner than fiberglass, giving more precise control and placement. Fiberglass is softer and gives more pop and power on contact.',
  },
  {
    id: 'equip-02',
    type: 'true-false',
    guideAnchor: 'starter',
    text: 'A pickleball is a hollow plastic ball with holes.',
    correct: true,
    explanation:
      'A pickleball is a hollow, hard plastic ball with 26–40 round holes. It looks like a golf ball with holes, but larger.',
  },
  {
    id: 'equip-03',
    type: 'multiple-choice',
    guideAnchor: 'specs',
    text: 'Under USA Pickleball rules, what is the maximum combined length and width of a paddle?',
    options: [
      '60.96 cm (24 in)',
      '55 cm (21.7 in)',
      '65 cm (25.6 in)',
      '70 cm (27.6 in)',
    ],
    correctIndex: 0,
    explanation:
      "USA Pickleball limits a paddle's combined length and width to 24 inches (60.96 cm), and its length alone to 17 inches (43.18 cm).",
  },
  {
    id: 'equip-04',
    type: 'true-false',
    guideAnchor: 'starter',
    text: 'Outdoor balls have smaller and more numerous holes than indoor balls, making them more resistant to wind.',
    correct: true,
    explanation:
      'Outdoor balls have smaller, more numerous holes, which reduce drag and the effect of wind. Indoor balls have larger holes and a softer body, suited to indoor courts with wooden floors.',
  },
  // 兩跳規則（3 題）
  {
    id: 'two-bounce-01',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: 'After the serve, the receiving side must let the ball bounce before hitting it and may not volley it.',
    correct: true,
    explanation:
      'The Two-Bounce Rule requires the receiving side to let the serve bounce before hitting it. This is mandatory.',
  },
  {
    id: 'two-bounce-02',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: 'The Two-Bounce Rule applies only to the receiving side, so the serving side may volley the return.',
    correct: false,
    explanation:
      'The Two-Bounce Rule applies to both sides: the receiving side must let the serve bounce, and the serving side must also let the return bounce before hitting it. After that, both sides may volley freely.',
  },
  {
    id: 'two-bounce-03',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: 'Which statement correctly describes the Two-Bounce Rule?',
    options: [
      'After the serve, the receiving side and the serving side must each let the ball bounce once before anyone may volley',
      'Every ball in a rally must bounce twice before it is hit',
      'It applies only to the serve; later shots are not restricted',
      'The receiving side must let the ball bounce twice before returning it',
    ],
    correctIndex: 0,
    explanation:
      'The Two-Bounce Rule means the first two shots of every rally (the serve and the return) must bounce before they are hit: the receiving side lets the serve bounce, then the serving side lets the return bounce. After that, both sides may volley.',
  },
]
