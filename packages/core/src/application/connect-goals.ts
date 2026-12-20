import type { DomainResult, Relation } from '../domain/entities.js';
import { addRelation } from '../domain/graph-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

/**
 * Use case: connects two existing goals while enforcing graph invariants (including DAG for `requires`).
 */
export async function connectGoals(
  repo: RumboRepository,
  relation: Relation,
): Promise<DomainResult<Relation>> {
  const [goals, relations] = await Promise.all([
    repo.listGoals(),
    repo.listRelations(),
  ]);

  const validated = addRelation(goals, relations, relation);
  if (!validated.ok) return validated;

  await repo.saveRelation(relation);
  return { ok: true, value: relation };
}
