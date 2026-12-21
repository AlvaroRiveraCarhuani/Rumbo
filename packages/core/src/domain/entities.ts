export type GoalId = string;
export type SubGoalId = string;
export type RelationId = string;
export type TagId = string;
export type CycleLogId = string;
export type PlanTemplateId = string;
export type PlanBlockId = string;
export type GoalResourceId = string;

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type PlanSlotDay = Weekday | 'flexible';

export const WEEKDAYS: readonly Weekday[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
];

export interface PlanBlock {
  readonly id: PlanBlockId;
  readonly day: PlanSlotDay;
  readonly time?: string;
  readonly title: string;
  readonly items: readonly string[];
}

export interface PlanTemplate {
  readonly id: PlanTemplateId;
  readonly name: string;
  readonly activeDays: readonly PlanSlotDay[];
  readonly blocks: readonly PlanBlock[];
}

export type PlanRotationMode = 'sequential' | 'manual';

export interface GoalPlanConfig {
  readonly rotationMode: PlanRotationMode;
  readonly rotationAnchorPeriod?: string;
  readonly activeTemplateId?: PlanTemplateId;
  readonly templates: readonly PlanTemplate[];
}

export interface CyclePlanState {
  readonly goalId: GoalId;
  readonly period: string;
  readonly templateIdOverride?: PlanTemplateId;
  readonly customActiveDays?: readonly PlanSlotDay[];
  readonly customBlocks?: readonly PlanBlock[];
  readonly completedBlockIds: readonly PlanBlockId[];
}

export interface ResolvedPeriodPlan {
  readonly goalId: GoalId;
  readonly period: string;
  readonly resolvedTemplateId?: PlanTemplateId;
  readonly resolvedTemplateName?: string;
  readonly activeDays: readonly PlanSlotDay[];
  readonly blocks: readonly PlanBlock[];
  readonly completedBlockIds: readonly PlanBlockId[];
  readonly isCustomizedForPeriod: boolean;
  readonly isTemplateOverridden: boolean;
}

export type GoalResourceKind = 'note' | 'link' | 'image';

export interface GoalResource {
  readonly id: GoalResourceId;
  readonly goalId: GoalId;
  readonly blockId?: PlanBlockId;
  readonly kind: GoalResourceKind;
  readonly title: string;
  readonly content?: string;
  readonly url?: string;
  readonly storagePath?: string;
  readonly mimeType?: string;
  readonly createdAt: string;
}

export type RecurringStatus = 'blocked' | 'active' | 'at_risk' | 'paused';
export type FiniteStatus = RecurringStatus | 'completed';
export type GoalStatus = FiniteStatus;

export type CadenceUnit = 'days' | 'weeks' | 'months' | 'years';
export type CadencePreset = 'weekly' | 'monthly' | 'quarterly' | 'annual';

export interface Cadence {
  readonly every: number;
  readonly unit: CadenceUnit;
}

export type CadenceInput = CadencePreset | Cadence;

export const CADENCE_PRESETS: Readonly<Record<CadencePreset, Cadence>> = {
  weekly: { every: 1, unit: 'weeks' },
  monthly: { every: 1, unit: 'months' },
  quarterly: { every: 3, unit: 'months' },
  annual: { every: 1, unit: 'years' },
};

export interface SubGoal {
  readonly id: SubGoalId;
  readonly title: string;
  readonly done: boolean;
  readonly parentIds: readonly SubGoalId[];
}

export type FiniteResource = 'time' | 'energy' | 'money';

export interface Tag {
  readonly id: TagId;
  readonly name: string;
  readonly color: string;
}

export const DEFAULT_TAGS: readonly Tag[] = [
  { id: 'tag-finance', name: 'Finanzas', color: '#3ecf8e' },
  { id: 'tag-health', name: 'Salud', color: '#638cff' },
  { id: 'tag-study', name: 'Estudio', color: '#a78bfa' },
  { id: 'tag-work', name: 'Trabajo', color: '#f5b942' },
  { id: 'tag-personal', name: 'Personal', color: '#f472b6' },
];

interface GoalBase {
  readonly id: GoalId;
  readonly title: string;
  readonly tagIds: readonly TagId[];
  readonly subGoals: readonly SubGoal[];
  readonly plan?: GoalPlanConfig;
  readonly clarity?: string;
  readonly commitmentWhy?: string;
  readonly ifThenPlan?: string;
  readonly notes?: string;
}

export interface FiniteGoal extends GoalBase {
  readonly kind: 'finite';
  readonly status: FiniteStatus;
}

export interface RecurringGoal extends GoalBase {
  readonly kind: 'recurring';
  readonly status: RecurringStatus;
  readonly cadence: Cadence;
  readonly targetCount?: number;
}

export type Goal = FiniteGoal | RecurringGoal;

export type RelationKind = 'requires' | 'supports' | 'competes_with';

export interface RequiresRelation {
  readonly id: RelationId;
  readonly fromId: GoalId;
  readonly toId: GoalId;
  readonly kind: 'requires';
  readonly note?: string;
}

export interface SupportsRelation {
  readonly id: RelationId;
  readonly fromId: GoalId;
  readonly toId: GoalId;
  readonly kind: 'supports';
  readonly note?: string;
}

export interface CompetesRelation {
  readonly id: RelationId;
  readonly fromId: GoalId;
  readonly toId: GoalId;
  readonly kind: 'competes_with';
  readonly sharedResource: FiniteResource;
  readonly note?: string;
}

export type Relation = RequiresRelation | SupportsRelation | CompetesRelation;

export type CycleOutcome = 'completed' | 'partial' | 'missed';

export type DiagnosisCause =
  | 'trigger_missed'
  | 'blocked_by_goal'
  | 'resource_shortage'
  | 'miscalibrated';

export type RecalibrationAction =
  | 'keep'
  | 'recalibrate'
  | 'pause'
  | 'link_blocker';

export interface Diagnosis {
  readonly cause: DiagnosisCause;
  readonly blockingGoalId?: GoalId;
  readonly missingResource?: FiniteResource;
  readonly actionTaken: RecalibrationAction;
  readonly note?: string;
}

export interface CycleLog {
  readonly id: CycleLogId;
  readonly goalId: GoalId;
  readonly period: string;
  readonly outcome: CycleOutcome;
  readonly progressCount?: number;
  readonly diagnosis?: Diagnosis;
}

export interface ActiveConflict {
  readonly otherGoalId: GoalId;
  readonly sharedResource: FiniteResource;
}

export interface DerivedGoalSignals {
  readonly goalId: GoalId;
  readonly inheritedRiskFrom: readonly GoalId[];
  readonly unsatisfiedPrerequisites: readonly GoalId[];
  readonly activeConflicts: readonly ActiveConflict[];
  readonly supportedBy: readonly GoalId[];
  readonly supports: readonly GoalId[];
}

export type DomainResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };
