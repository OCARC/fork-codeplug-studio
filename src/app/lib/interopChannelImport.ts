import type { InteropChannelImportPlan } from '@core/services/interopChannelImport.ts';
import type { ProjectPersistence, PutResult } from '@integrations/persistence/index.ts';

export interface PersistInteropChannelImportOptions {
  persistence: ProjectPersistence;
  plan: InteropChannelImportPlan;
}

export interface PersistInteropChannelImportSuccess {
  ok: true;
  addedCount: number;
  skippedCount: number;
  advisoryCount: number;
  zoneIds: string[];
}

export interface PersistInteropChannelImportFailure {
  ok: false;
  reason: 'revision_conflict' | 'not_found' | 'persist_failed';
  message: string;
  addedCount: number;
}

export type PersistInteropChannelImportOutcome =
  PersistInteropChannelImportSuccess | PersistInteropChannelImportFailure;

export async function persistInteropChannelImport(
  options: PersistInteropChannelImportOptions,
): Promise<PersistInteropChannelImportOutcome> {
  const { persistence, plan } = options;
  let addedCount = 0;

  for (const channel of plan.channelsToAdd) {
    const result = await persistence.putChannel(channel, null);
    if (!result.ok) {
      return persistFailure(result, addedCount);
    }
    addedCount += 1;
  }

  const zoneIds: string[] = [];
  for (const zone of plan.zones) {
    const zoneResult = await persistence.putZone(zone, null);
    if (!zoneResult.ok) {
      return persistFailure(zoneResult, addedCount);
    }
    zoneIds.push(zone.id);
  }

  return {
    ok: true,
    addedCount,
    skippedCount: plan.skipped.length,
    advisoryCount: plan.advisories.length,
    zoneIds,
  };
}

function persistFailure(
  result: Extract<PutResult, { ok: false }>,
  addedCount: number,
): PersistInteropChannelImportFailure {
  if (result.reason === 'revision_conflict') {
    return {
      ok: false,
      reason: 'revision_conflict',
      message: 'Library was updated elsewhere. Reload and try again.',
      addedCount,
    };
  }
  return {
    ok: false,
    reason: result.reason,
    message: 'Could not save interoperability channels to the library.',
    addedCount,
  };
}

export function formatInteropChannelImportMessage(
  outcome: PersistInteropChannelImportSuccess,
  zoneNames: readonly string[] = [],
): string {
  const parts = [`Added ${outcome.addedCount} channel${outcome.addedCount === 1 ? '' : 's'}`];
  if (outcome.skippedCount > 0) {
    parts.push(`skipped ${outcome.skippedCount} duplicate${outcome.skippedCount === 1 ? '' : 's'}`);
  }
  if (zoneNames.length === 1) {
    parts.push(`created zone “${zoneNames[0]}”`);
  } else if (zoneNames.length > 1) {
    parts.push(`created ${zoneNames.length} zones`);
  }
  return `${parts.join('; ')}.`;
}
