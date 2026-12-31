import type { MathStrand, SprintQuestion } from '../types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueDistractors(correct: number, candidates: number[], suffix = ''): string[] {
  const set = new Set<string>([`${correct}${suffix}`]);
  for (const c of shuffle(candidates)) {
    if (set.size >= 4) break;
    if (c >= 0 && c !== correct) {
      set.add(`${c}${suffix}`);
    }
  }
  let bump = 1;
  while (set.size < 4) {
    set.add(`${correct + bump}${suffix}`);
    bump += 1;
  }
  return shuffle(Array.from(set));
}

function makeNumberQuestion(yearLevel: number, idx: number): SprintQuestion {
  if (yearLevel <= 2) {
    const target = randInt(8, 18);
    const a = randInt(2, target - 2);
    const b = target - a;
    return {
      id: `q_num_${idx}_${Date.now()}`,
      strand: 'number',
      prompt: `What number fills the gap? ${a} + ? = ${target}`,
      shortRule: `${a} + ? = ${target}`,
      options: uniqueDistractors(b, [b - 2, b - 1, b + 1, b + 2, b + 3]),
      correctAnswer: String(b),
      nudge: `Start at ${a} and count up to ${target} — how many steps did you jump?`,
      explanation: `${a} + ${b} = ${target}.`,
      yearLevel,
    };
  }
  if (yearLevel <= 4) {
    const type = idx % 2;
    if (type === 0) {
      const m = randInt(3, 6);
      const q = randInt(3, 8);
      const r = randInt(1, m - 1);
      const n = m * q + r;
      return {
        id: `q_num_${idx}_${Date.now()}`,
        strand: 'number',
        prompt: `Susie counts ${n} eggs in ${m}s. How many are left over?`,
        shortRule: `${n} ÷ ${m} remainder?`,
        options: uniqueDistractors(r, [0, 1, 2, 3, 4, 5].filter((x) => x < m + 2)),
        correctAnswer: String(r),
        nudge: `Count up in ${m}s until you get as close to ${n} as you can without going past.`,
        explanation: `${q} × ${m} = ${q * m}, leaving ${r} left over.`,
        yearLevel,
      };
    }
    const mult = randInt(4, 9);
    const factor = randInt(3, 9);
    const ans = mult * factor;
    return {
      id: `q_num_${idx}_${Date.now()}`,
      strand: 'number',
      prompt: `Susie packs ${factor} boxes of ${mult} eggs. How many eggs altogether?`,
      shortRule: `${factor} × ${mult}`,
      options: uniqueDistractors(ans, [ans - mult, ans - 2, ans + 2, ans + mult, ans + 4]),
      correctAnswer: String(ans),
      nudge: `Count up ${factor} times in the ${mult} times table!`,
      explanation: `${factor} × ${mult} = ${ans} eggs altogether.`,
      yearLevel,
    };
  }
  const div = randInt(6, 9);
  const q = randInt(5, 11);
  const rem = randInt(1, div - 1);
  const total = div * q + rem;
  if (idx % 2 === 0) {
    return {
      id: `q_num_${idx}_${Date.now()}`,
      strand: 'number',
      prompt: `Maisie shares ${total} crumbs into groups of ${div}. How many are left over?`,
      shortRule: `${total} ÷ ${div} remainder?`,
      options: uniqueDistractors(rem, [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => x < div)),
      correctAnswer: String(rem),
      nudge: `Count up in ${div}s until you get as close to ${total} as you can without going past.`,
      explanation: `${q} × ${div} = ${q * div}, leaving ${rem} left over.`,
      yearLevel,
    };
  }
  return {
    id: `q_num_${idx}_${Date.now()}`,
    strand: 'number',
    prompt: `A number makes ${q} full groups of ${div} with ${rem} left over. What is the number?`,
    shortRule: `${q} × ${div} + ${rem}`,
    options: uniqueDistractors(total, [total - div, total - 1, total + 1, total + 2, total + div]),
    correctAnswer: String(total),
    nudge: `Work out ${q} × ${div} first, then add the ${rem} left over.`,
    explanation: `${q} × ${div} = ${q * div}, plus ${rem} left over makes ${total}.`,
    yearLevel,
  };
}

function makeMoneyQuestion(yearLevel: number, idx: number): SprintQuestion {
  if (yearLevel <= 2) {
    const c5 = randInt(0, 2);
    const c2 = randInt(1, 3);
    const c1 = randInt(0, 3);
    const total = c5 * 5 + c2 * 2 + c1;
    const parts: string[] = [];
    if (c5 > 0) parts.push(`${c5}×5p`);
    if (c2 > 0) parts.push(`${c2}×2p`);
    if (c1 > 0) parts.push(`${c1}×1p`);
    return {
      id: `q_mon_${idx}_${Date.now()}`,
      strand: 'money',
      prompt: `Gob-stopper shop! Total of ${parts.join(' + ')}?`,
      shortRule: `${parts.join(' + ')}`,
      options: uniqueDistractors(total, [total - 2, total - 1, total + 1, total + 2, total + 5], 'p'),
      correctAnswer: `${total}p`,
      nudge: 'Add the biggest coins first, then count on in 2s and 1s.',
      explanation: `${parts.join(' + ')} adds up to ${total}p.`,
      yearLevel,
    };
  }
  if (yearLevel <= 4) {
    const c10 = randInt(1, 5);
    const c5 = randInt(1, 5);
    const total = c10 * 10 + c5 * 5;
    return {
      id: `q_mon_${idx}_${Date.now()}`,
      strand: 'money',
      prompt: `Tilly's stamps: ${c10} × 10p and ${c5} × 5p costs how much?`,
      shortRule: `${c10}×10p + ${c5}×5p`,
      options: uniqueDistractors(total, [total - 10, total - 5, total + 5, total + 10, total + 15], 'p'),
      correctAnswer: `${total}p`,
      nudge: `Work out ${c10} × 10p first, then count on ${c5} jumps of 5p.`,
      explanation: `${c10} × 10p = ${c10 * 10}p, plus ${c5} × 5p = ${c5 * 5}p -> ${total}p.`,
      yearLevel,
    };
  }
  const changeFrom = 100;
  const spent = randInt(22, 86);
  const ans = changeFrom - spent;
  return {
    id: `q_mon_${idx}_${Date.now()}`,
    strand: 'money',
    prompt: `Pay £1.00 (100p) for a ${spent}p snack. What is the change?`,
    shortRule: `£1.00 − ${spent}p`,
    options: uniqueDistractors(ans, [ans - 10, ans - 2, ans + 2, ans + 10, ans + 5], 'p'),
    correctAnswer: `${ans}p`,
    nudge: `Jump up from ${spent}p to the next ten first, then count tens up to 100p.`,
    explanation: `100p − ${spent}p = ${ans}p.`,
    yearLevel,
  };
}

function makeLogicQuestion(yearLevel: number, idx: number): SprintQuestion {
  if (yearLevel <= 2) {
    const trikes = randInt(2, 6);
    const gocarts = randInt(1, 4);
    const wheels = trikes * 3 + gocarts * 5;
    return {
      id: `q_log_${idx}_${Date.now()}`,
      strand: 'logic',
      prompt: `Toy shop: ${trikes} tricycles (3 wheels) + ${gocarts} go-carts (5 wheels) = ? wheels`,
      shortRule: `${trikes}×3 + ${gocarts}×5`,
      options: uniqueDistractors(wheels, [wheels - 3, wheels - 2, wheels + 2, wheels + 3, wheels + 5]),
      correctAnswer: String(wheels),
      nudge: `Count in 5s for the ${gocarts} go-carts first, then add ${trikes} jumps of 3.`,
      explanation: `${trikes} × 3 = ${trikes * 3}, plus ${gocarts} × 5 = ${gocarts * 5}, which makes ${wheels} wheels.`,
      yearLevel,
    };
  }
  if (yearLevel <= 4) {
    if (idx % 2 === 0) {
      const tripods = randInt(2, 6);
      const bipods = randInt(2, 7);
      const legs = tripods * 3 + bipods * 2;
      return {
        id: `q_log_${idx}_${Date.now()}`,
        strand: 'logic',
        prompt: `Planet Zeno: ${tripods} Tripods (3 legs) + ${bipods} Bipods (2 legs) = ? legs`,
        shortRule: `${tripods}×3 + ${bipods}×2`,
        options: uniqueDistractors(legs, [legs - 3, legs - 2, legs + 2, legs + 3, legs + 4]),
        correctAnswer: String(legs),
        nudge: `Find ${tripods} × 3 first and ${bipods} × 2 next, then add the two totals together.`,
        explanation: `${tripods} × 3 = ${tripods * 3} and ${bipods} × 2 = ${bipods * 2} -> ${legs} legs.`,
        yearLevel,
      };
    }
    const tens = randInt(2, 8);
    const units = randInt(1, 9);
    const targetSum = tens + units;
    const ans = tens * 10 + units;
    const swapped = units * 10 + tens;
    const bads = [ans - 1, ans + 1, ans + 2, ans - 2, swapped, ans + 10].filter(
      (k) => k >= 10 && k <= 99 && k !== ans,
    );
    return {
      id: `q_log_${idx}_${Date.now()}`,
      strand: 'logic',
      prompt: `Dan the Detective: My tens digit is ${tens}, and my two digits add up to ${targetSum}. What number am I?`,
      shortRule: `Tens ${tens}, sum ${targetSum}`,
      options: uniqueDistractors(ans, bads),
      correctAnswer: String(ans),
      nudge: `You already know the tens digit is ${tens} — what ones digit adds to ${tens} to make ${targetSum}?`,
      explanation: `${tens} + ${units} = ${targetSum}, so with ${tens} in the tens place the number is ${ans}!`,
      yearLevel,
    };
  }
  const zids = randInt(2, 7);
  const zods = randInt(2, 6);
  const spots = zids * 4 + zods * 9;
  return {
    id: `q_log_${idx}_${Date.now()}`,
    strand: 'logic',
    prompt: `Zeno spots: ${zids} Zids (4 spots) + ${zods} Zods (9 spots) = ? spots`,
    shortRule: `${zids}×4 + ${zods}×9`,
    options: uniqueDistractors(spots, [spots - 4, spots - 5, spots + 4, spots + 5, spots + 9]),
    correctAnswer: String(spots),
    nudge: `Multiply ${zids} × 4 and ${zods} × 9 separately, then add those two answers.`,
    explanation: `${zids} × 4 = ${zids * 4} and ${zods} × 9 = ${zods * 9} -> ${spots} spots.`,
    yearLevel,
  };
}

function makeShapeQuestion(yearLevel: number, idx: number): SprintQuestion {
  const bankY12: Omit<SprintQuestion, 'id' | 'yearLevel'>[] = [
    {
      strand: 'shape',
      prompt: 'The left half of a mirror line is R-B-G. What is the right half?',
      shortRule: 'Mirror of R-B-G',
      options: ['G-B-R', 'R-B-G', 'B-G-R', 'G-R-B'],
      correctAnswer: 'G-B-R',
      nudge: 'Flip the order backwards: the letter closest to the mirror (G) comes first on the right!',
      explanation: 'R-B-G on the left mirrors backwards to G-B-R on the right!',
    },
    {
      strand: 'shape',
      prompt: 'How many sides do 2 triangles and 1 square have in total?',
      shortRule: '2 triangles + 1 square sides',
      options: ['8', '9', '10', '12'],
      correctAnswer: '10',
      nudge: 'Count 3 sides for each triangle and 4 sides for the square, then add them up.',
      explanation: '3 + 3 + 4 = 10 sides in total.',
    },
    {
      strand: 'shape',
      prompt: 'How many mirror lines does a square have?',
      shortRule: 'Square mirror lines',
      options: ['1', '2', '4', '6'],
      correctAnswer: '4',
      nudge: 'Imagine folding a square paper in half straight across AND corner to corner.',
      explanation: 'A square folds in half up-down, left-right, and corner-to-corner (4 lines).',
    },
    {
      strand: 'shape',
      prompt: 'Cross-road: 5 plates hold 1, 2, 3, 4, and 5. What is their total?',
      shortRule: '1 + 2 + 3 + 4 + 5',
      options: ['12', '14', '15', '18'],
      correctAnswer: '15',
      nudge: 'Pair numbers that make 5 first: (1 + 4) and (2 + 3), then add the 5!',
      explanation: '1 + 2 + 3 + 4 + 5 = 15 in total.',
    },
  ];

  const bankY36: Omit<SprintQuestion, 'id' | 'yearLevel'>[] = [
    {
      strand: 'shape',
      prompt: 'Opposite faces of a dice always add to 7. What is opposite 2?',
      shortRule: 'Roly Poly: opposite of 2',
      options: ['4', '5', '6', '3'],
      correctAnswer: '5',
      nudge: 'Think: 2 plus what number makes 7?',
      explanation: '2 + 5 = 7 on a standard dice!',
    },
    {
      strand: 'shape',
      prompt: 'A 3×3 square of dots has how many corner dots?',
      shortRule: 'Corners on a square grid',
      options: ['4', '6', '8', '9'],
      correctAnswer: '4',
      nudge: 'Picture the very outside corners of any square — top-left, top-right, bottom-left, bottom-right.',
      explanation: 'Every square has 4 corners.',
    },
    {
      strand: 'shape',
      prompt: 'What is the distance around (perimeter) a 6 cm by 4 cm rectangle?',
      shortRule: 'Perimeter: 6cm × 4cm',
      options: ['10 cm', '16 cm', '20 cm', '24 cm'],
      correctAnswer: '20 cm',
      nudge: 'A rectangle has TWO 6 cm sides and TWO 4 cm sides — add all four!',
      explanation: '6 + 4 + 6 + 4 = 20 cm all the way around.',
    },
    {
      strand: 'shape',
      prompt: 'Albert Square: 8 houses have numbers 1 to 8. What is their total?',
      shortRule: 'Sum of 1 through 8',
      options: ['28', '32', '36', '40'],
      correctAnswer: '36',
      nudge: 'Pair the smallest and biggest together (1+8, 2+7, 3+6, 4+5) — how many 9s is that?',
      explanation: '(1+8) + (2+7) + (3+6) + (4+5) = 4 × 9 = 36!',
    },
    {
      strand: 'shape',
      prompt: 'How many edges does a cube have?',
      shortRule: 'Cube edges count',
      options: ['6', '8', '10', '12'],
      correctAnswer: '12',
      nudge: 'Count the 4 edges around the top, 4 around the bottom, and 4 going straight up and down.',
      explanation: 'A cube has 4 top edges, 4 bottom edges, and 4 upright edges = 12.',
    },
  ];

  const pool = yearLevel <= 2 ? bankY12 : bankY36;
  const pick = pool[idx % pool.length];
  return {
    ...pick,
    id: `q_shp_${idx}_${Date.now()}`,
    options: shuffle(pick.options),
    yearLevel,
  };
}

export function generateSprintQuestions(
  yearLevel: number,
  strandFilter: MathStrand | 'mixed',
  count = 16,
): SprintQuestion[] {
  const strands: MathStrand[] =
    strandFilter === 'mixed' ? ['number', 'money', 'logic', 'shape'] : [strandFilter];
  const list: SprintQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const s = strands[i % strands.length];
    if (s === 'number') list.push(makeNumberQuestion(yearLevel, i));
    else if (s === 'money') list.push(makeMoneyQuestion(yearLevel, i));
    else if (s === 'logic') list.push(makeLogicQuestion(yearLevel, i));
    else list.push(makeShapeQuestion(yearLevel, i));
  }
  return list;
}

/**
 * Generates a fresh "twin" practice question matching the same strand and year level
 * (with brand-new numbers / wording) to verify transfer after a worked Fix-It explanation.
 */
export function generateTwinQuestion(
  strand: MathStrand,
  yearLevel: number,
  avoidPrompt: string,
): SprintQuestion {
  for (let attempt = 0; attempt < 8; attempt++) {
    const idx = randInt(0, 7);
    const candidate =
      strand === 'number'
        ? makeNumberQuestion(yearLevel, idx)
        : strand === 'money'
          ? makeMoneyQuestion(yearLevel, idx)
          : strand === 'logic'
            ? makeLogicQuestion(yearLevel, idx)
            : makeShapeQuestion(yearLevel, idx);
    if (candidate.prompt !== avoidPrompt) {
      return candidate;
    }
  }
  return makeNumberQuestion(yearLevel, randInt(0, 5));
}

/**
 * Returns a non-spoiler strategy nudge for any stored Fix-It item
 * without ever leaking the final numerical answer.
 */
export function deriveNonSpoilerNudge(strand: MathStrand, prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('full groups of') && lower.includes('left over')) {
    return 'Multiply the number of full groups by the group size first, then add the leftover amount.';
  }
  if (lower.includes('boxes of') && lower.includes('altogether')) {
    return 'Multiply the number of boxes by how many eggs are in each box (or skip-count!).';
  }
  if (lower.includes('left over') || lower.includes('divided')) {
    return 'Count up in equal groups until you get as close as you can without going past, then see how many stay left over.';
  }
  if (lower.includes('multiple of')) {
    return 'Skip-count in that times table and check which number lands cleanly on it.';
  }
  if (lower.includes('change') || lower.includes('£1.00')) {
    return 'Count up to the next ten first, then count in tens up to 100p.';
  }
  if (lower.includes('stamp') || lower.includes('gob-stopper') || strand === 'money') {
    return 'Add the bigger coins or stamps first, then count on the smaller ones.';
  }
  if (lower.includes('wheels') || lower.includes('legs') || lower.includes('spots')) {
    return 'Work out each group’s total separately first, then add the two totals together.';
  }
  if (lower.includes('tens digit')) {
    return 'Take the tens digit away from the digit total to find the ones digit, then put them together.';
  }
  if (lower.includes('digits')) {
    return 'Split each 2-digit number into its tens digit and ones digit, then add them together.';
  }
  if (lower.includes('perimeter')) {
    return 'Remember a rectangle has four sides — add both long sides and both short sides!';
  }
  if (lower.includes('mirror') || lower.includes('symmetr')) {
    return 'Flip the letters backwards across the mirror line so the closest piece stays closest.';
  }
  if (lower.includes('dice')) {
    return 'Think: what number adds to this face to make 7?';
  }
  if (strand === 'shape') {
    return 'Picture or sketch the shape in your head and count one edge or side at a time.';
  }
  return 'Break the problem into two smaller steps and check your counting carefully.';
}
