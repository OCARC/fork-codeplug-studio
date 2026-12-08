import type { TaflImportPlan } from '@core/services/taflImport.ts';
import type { TaflChannelInput } from '@core/domain/landMobile/types.ts';
import type { TaflListing } from '@integrations/landMobile/types.ts';
import type { ProjectPersistence, PutResult } from '@integrations/persistence/index.ts';

/**
 * TaflListing (integrations, what the ferrite client answers) to TaflChannelInput (core, what
 * taflGenerate.ts takes) — core can't import integrations types directly
 * (no-restricted-imports), the same boundary openAipAirport.ts's airportListingToAirbandInput
 * keeps for OpenAIP. Only the app layer is allowed to see both sides.
 */
export function taflListingToChannelInput(listing: TaflListing): TaflChannelInput {
  return {
    licensee: listing.licensee,
    category: listing.category,
    rxFrequencyHz: listing.rxFrequencyHz,
    location: listing.location,
    bandwidthKHz: listing.bandwidthKHz,
  };
}

export interface PersistTaflImportOptions {
  persistence: ProjectPersistence;
  plan: TaflImportPlan;
}

export interface PersistTaflImportSuccess {
  ok: true;
  addedCount: number;
  skippedCount: number;
  zoneId?: string;
}

export interface PersistTaflImportFailure {
  ok: false;
  reason: 'revision_conflict' | 'not_found' | 'persist_failed';
  message: string;
  addedCount: number;
}

export type PersistTaflImportOutcome = PersistTaflImportSuccess | PersistTaflImportFailure;

export async function persistTaflImport(
  options: PersistTaflImportOptions,
): Promise<PersistTaflImportOutcome> {
  const { persistence, plan } = options;
  let addedCount = 0;

  for (const channel of plan.channelsToAdd) {
    const result = await persistence.putChannel(channel, null);
    if (!result.ok) {
      return persistFailure(result, addedCount);
    }
    addedCount += 1;
  }

  let zoneId: string | undefined;
  if (plan.zone) {
    const zoneResult = await persistence.putZone(plan.zone, null);
    if (!zoneResult.ok) {
      return persistFailure(zoneResult, addedCount);
    }
    zoneId = plan.zone.id;
  }

  return { ok: true, addedCount, skippedCount: plan.skipped.length, zoneId };
}

function persistFailure(
  result: Extract<PutResult, { ok: false }>,
  addedCount: number,
): PersistTaflImportFailure {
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
    message: 'Could not save TAFL channels to the library.',
    addedCount,
  };
}

export function formatTaflImportMessage(
  outcome: PersistTaflImportSuccess,
  zoneName?: string,
): string {
  const parts = [`Added ${outcome.addedCount} channel${outcome.addedCount === 1 ? '' : 's'}`];
  if (outcome.skippedCount > 0) {
    parts.push(`skipped ${outcome.skippedCount} duplicate${outcome.skippedCount === 1 ? '' : 's'}`);
  }
  if (zoneName && outcome.zoneId) {
    parts.push(`created zone "${zoneName}"`);
  }
  return `${parts.join('; ')}.`;
}
