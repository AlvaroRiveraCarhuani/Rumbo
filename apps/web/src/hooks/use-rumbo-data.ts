import { useCallback, useEffect, useState } from 'react';
import type { CycleLog, GoalStatus } from '@rumbo/core';
import {
  rumboApi,
  type CreateGoalPayload,
  type CreateRelationPayload,
  type RecordCyclePayload,
  type SnapshotResponse,
} from '../api/rumbo-client';

export function getCurrentWeekPeriod(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - start.getTime()) / 86400000);
  const week = Math.ceil((days + start.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function useRumboData() {
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null);
  const [cycles, setCycles] = useState<readonly CycleLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const [nextSnapshot, cycleRes] = await Promise.all([
        rumboApi.getSnapshot(),
        rumboApi.listCycles(),
      ]);
      setSnapshot(nextSnapshot);
      setCycles(cycleRes.logs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con la API de Rumbo (verifica que apps/api esté corriendo en el puerto 3001).',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const withMutation = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      setBusy(true);
      setError(null);
      try {
        const result = await fn();
        await refresh();
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error inesperado';
        setError(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  const createGoal = useCallback(
    (payload: CreateGoalPayload) => withMutation(() => rumboApi.createGoal(payload)),
    [withMutation],
  );

  const updateGoalStatus = useCallback(
    (goalId: string, status: GoalStatus) =>
      withMutation(() => rumboApi.updateGoalStatus(goalId, status)),
    [withMutation],
  );

  const addSubGoal = useCallback(
    (goalId: string, title: string, parentIds?: readonly string[]) =>
      withMutation(() => rumboApi.addSubGoal(goalId, title, parentIds)),
    [withMutation],
  );

  const connectSubGoals = useCallback(
    (goalId: string, fromId: string, toId: string) =>
      withMutation(() => rumboApi.connectSubGoals(goalId, fromId, toId)),
    [withMutation],
  );

  const disconnectSubGoals = useCallback(
    (goalId: string, fromId: string, toId: string) =>
      withMutation(() => rumboApi.disconnectSubGoals(goalId, fromId, toId)),
    [withMutation],
  );

  const toggleSubGoal = useCallback(
    (goalId: string, subGoalId: string) =>
      withMutation(() => rumboApi.toggleSubGoal(goalId, subGoalId)),
    [withMutation],
  );

  const removeSubGoal = useCallback(
    (goalId: string, subGoalId: string) =>
      withMutation(() => rumboApi.removeSubGoal(goalId, subGoalId)),
    [withMutation],
  );

  const createRelation = useCallback(
    (payload: CreateRelationPayload) => withMutation(() => rumboApi.createRelation(payload)),
    [withMutation],
  );

  const deleteRelation = useCallback(
    (relationId: string) => withMutation(() => rumboApi.deleteRelation(relationId)),
    [withMutation],
  );

  const recordCycle = useCallback(
    (payload: RecordCyclePayload) => withMutation(() => rumboApi.recordCycle(payload)),
    [withMutation],
  );

  const seedStarterGraph = useCallback(
    () =>
      withMutation(async () => {
        const sleep = await rumboApi.createGoal({
          kind: 'recurring',
          title: 'Dormir 7.5 horas',
          cadence: 'weekly',
          targetCount: 5,
          status: 'active',
          tagIds: ['tag-health'],
          clarity: 'Al menos 5 noches por semana con 7.5h de descanso',
          commitmentWhy: 'Sin descanso real cae la energía para entrenar y estudiar',
        });

        const budget = await rumboApi.createGoal({
          kind: 'recurring',
          title: 'Controlar presupuesto mensual',
          cadence: 'monthly',
          status: 'at_risk',
          tagIds: ['tag-finance'],
          clarity: 'Registrar gastos fijos y cerrar mes con excedente positivo',
          commitmentWhy: 'Base indispensable para invertir con tranquilidad',
        });

        const cook = await rumboApi.createGoal({
          kind: 'recurring',
          title: 'Cocinar en casa',
          cadence: 'weekly',
          targetCount: 4,
          status: 'active',
          tagIds: ['tag-health', 'tag-finance'],
          clarity: '4 comidas principales preparadas en casa por semana',
          commitmentWhy: 'Mejora nutrición y reduce gastos hormiga al mismo tiempo',
        });

        const train = await rumboApi.createGoal({
          kind: 'recurring',
          title: 'Entrenar fuerza',
          cadence: 'weekly',
          targetCount: 4,
          status: 'active',
          tagIds: ['tag-health'],
          clarity: '4 sesiones semanales de 45 minutos',
          commitmentWhy: 'Energía sostenida y salud a largo plazo',
          prerequisiteGoalId: sleep.goal.id,
        });

        const invest = await rumboApi.createGoal({
          kind: 'recurring',
          title: 'Invertir mensualmente en IBKR',
          cadence: 'monthly',
          status: 'active',
          tagIds: ['tag-finance'],
          clarity: 'Transferir aporte mensual al ETF objetivo',
          commitmentWhy: 'Construir independencia financiera paso a paso',
          ifThenPlan: 'Si llega el día 5 sin el excedente completo, invertir el mínimo y revisar presupuesto',
          prerequisiteGoalId: budget.goal.id,
        });

        const cert = await rumboApi.createGoal({
          kind: 'finite',
          title: 'Aprobar certificación técnica',
          status: 'active',
          tagIds: ['tag-study'],
          clarity: 'Rendir y aprobar el examen oficial',
          commitmentWhy: 'Subir el techo profesional este año',
        });

        await Promise.all([
          rumboApi.createRelation({
            fromId: cook.goal.id,
            toId: budget.goal.id,
            kind: 'supports',
            note: 'Ahorra dinero cada semana',
          }),
          rumboApi.createRelation({
            fromId: cook.goal.id,
            toId: train.goal.id,
            kind: 'supports',
            note: 'Mejor alimentación para rendir',
          }),
          rumboApi.createRelation({
            fromId: train.goal.id,
            toId: cert.goal.id,
            kind: 'competes_with',
            sharedResource: 'time',
            note: 'Ambos compiten por las tardes entre semana',
          }),
        ]);

        return { invest };
      }),
    [withMutation],
  );

  return {
    snapshot,
    cycles,
    loading,
    busy,
    error,
    refresh,
    createGoal,
    updateGoalStatus,
    addSubGoal,
    connectSubGoals,
    disconnectSubGoals,
    toggleSubGoal,
    removeSubGoal,
    createRelation,
    deleteRelation,
    recordCycle,
    seedStarterGraph,
  };
}
