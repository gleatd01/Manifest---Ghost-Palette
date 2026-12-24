export type GradeBand = 'K-2' | '3-5' | '6-8' | '9-12';

export type SkillGeneratorId =
  // K-2
  | 'count_objects'
  | 'compare_numbers'
  | 'identify_shape'
  | 'add_basic'
  | 'sub_basic'
  | 'missing_addend'
  | 'place_value'
  | 'word_add_sub'
  | 'two_digit_add_sub'
  | 'skip_count'
  | 'coin_value'
  | 'equal_groups'
  // 3-5
  | 'mul_facts'
  | 'div_facts'
  | 'fraction_visual'
  | 'rect_area_perimeter'
  | 'multi_digit_mul'
  | 'clean_division'
  | 'equiv_fraction'
  | 'angle_type'
  | 'decimal_ops'
  | 'fraction_add_unlike'
  | 'prism_volume'
  | 'order_of_ops'
  // 6-8
  | 'ratio_unit_rate'
  | 'percent_of'
  | 'coord_quadrant'
  | 'eval_expr'
  | 'proportion_solve'
  | 'signed_int_ops'
  | 'two_step_linear'
  | 'circle_measure'
  | 'slope_two_points'
  | 'exponent_laws'
  | 'pythagorean_triple'
  | 'linear_system'
  // 9-12
  | 'quadratic_roots'
  | 'linear_inequality'
  | 'midpoint_distance'
  | 'triangle_angle_proof'
  | 'geometry_congruence_proof'
  | 'complex_ops'
  | 'log_eval'
  | 'quadratic_vertex'
  | 'right_trig_ratio'
  | 'unit_circle_exact'
  | 'radian_degree'
  | 'seq_or_comp'
  | 'stats_mean_median'
  | 'probability_comb'
  | 'limit_eval'
  | 'derivative_power'
  | 'definite_integral';

export interface SkillTemplate {
  id: string;
  generator: SkillGeneratorId;
  domain: string;
  label: string;
  params: Record<string, number | boolean | string>;
}

export interface ConceptCard {
  badge: string;
  title: string;
  formula: string;
  summary: string;
}

export interface ScriptureMoral {
  reference: string;
  verse: string;
  moralTitle: string;
  moral: string;
}

export interface GradeMathData {
  id: string;
  gradeNumber: number; // 0 = K .. 12 = Grade 12
  shortLabel: string;
  label: string;
  band: GradeBand;
  topicTitle: string;
  readingLevel: string;
  accentColor: string;
  bossName: string;
  bossTitle: string;
  bossGreeting: string;
  passThresholdPct: number;
  bossQuestionCount: number;
  scripture: ScriptureMoral;
  conceptCards: ConceptCard[];
  skills: SkillTemplate[];
}

export interface MathBandFile {
  band: GradeBand;
  schemaVersion: number;
  contentPolicy: string;
  grades: GradeMathData[];
}

export type DiagramSpec =
  | { kind: 'count_stars'; count: number; color: string; emoji: string }
  | { kind: 'shape'; shape: 'circle' | 'triangle' | 'square' | 'rectangle' | 'pentagon' | 'hexagon' }
  | { kind: 'fraction_bar'; numerator: number; denominator: number }
  | { kind: 'angle'; degrees: number }
  | { kind: 'right_triangle'; a: number; b: number; c: number; unknown: 'c' | 'b' | 'sinA' | 'cosA' | 'tanA' };

export interface GeneratedProblem {
  uid: string;
  skillId: string;
  domain: string;
  skillLabel: string;
  prompt: string;
  equationDisplay?: string;
  diagram?: DiagramSpec;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  hintSteps: string[];
  explanation: string;
}

export interface MathProgress {
  unlockedGrade: number;
  gradeStars: Record<string, number>;
  gradeBestPct: Record<string, number>;
  practiceDone: Record<string, boolean>;
  graduated: boolean;
  readAloud: boolean;
  soundEnabled: boolean;
}
