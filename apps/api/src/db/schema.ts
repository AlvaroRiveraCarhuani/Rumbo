import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const tagsTable = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color').notNull(),
});

export const goalsTable = sqliteTable('goals', {
  id: text('id').primaryKey(),
  kind: text('kind', { enum: ['finite', 'recurring'] }).notNull(),
  title: text('title').notNull(),
  status: text('status', {
    enum: ['blocked', 'active', 'at_risk', 'paused', 'completed'],
  }).notNull(),
  cadence: text('cadence'),
  targetCount: integer('target_count'),
  tagIdsJson: text('tag_ids_json').notNull().default('[]'),
  subGoalsJson: text('sub_goals_json').notNull().default('[]'),
  planJson: text('plan_json'),
  clarity: text('clarity'),
  commitmentWhy: text('commitment_why'),
  ifThenPlan: text('if_then_plan'),
  notes: text('notes'),
});

export const relationsTable = sqliteTable('relations', {
  id: text('id').primaryKey(),
  fromId: text('from_id')
    .notNull()
    .references(() => goalsTable.id, { onDelete: 'cascade' }),
  toId: text('to_id')
    .notNull()
    .references(() => goalsTable.id, { onDelete: 'cascade' }),
  kind: text('kind', {
    enum: ['requires', 'supports', 'competes_with'],
  }).notNull(),
  sharedResource: text('shared_resource', {
    enum: ['time', 'energy', 'money'],
  }),
  note: text('note'),
});

export const cycleLogsTable = sqliteTable('cycle_logs', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goalsTable.id, { onDelete: 'cascade' }),
  period: text('period').notNull(),
  outcome: text('outcome', {
    enum: ['completed', 'partial', 'missed'],
  }).notNull(),
  progressCount: integer('progress_count'),
  diagnosisJson: text('diagnosis_json'),
});

export const cyclePlanStatesTable = sqliteTable(
  'cycle_plan_states',
  {
    goalId: text('goal_id')
      .notNull()
      .references(() => goalsTable.id, { onDelete: 'cascade' }),
    period: text('period').notNull(),
    templateIdOverride: text('template_id_override'),
    customActiveDaysJson: text('custom_active_days_json'),
    customBlocksJson: text('custom_blocks_json'),
    completedBlockIdsJson: text('completed_block_ids_json').notNull().default('[]'),
  },
  (table) => [primaryKey({ columns: [table.goalId, table.period] })],
);

export const goalResourcesTable = sqliteTable('goal_resources', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goalsTable.id, { onDelete: 'cascade' }),
  blockId: text('block_id'),
  kind: text('kind', { enum: ['note', 'link', 'image'] }).notNull(),
  title: text('title').notNull(),
  content: text('content'),
  url: text('url'),
  storagePath: text('storage_path'),
  mimeType: text('mime_type'),
  createdAt: text('created_at').notNull(),
});
