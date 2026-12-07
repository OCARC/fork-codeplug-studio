import type { RepeaterSource } from '@integrations/repeaters/index.ts';

export interface RepeaterSearchCapabilities {
  unifiedQuery: boolean;
  bandFilter: boolean;
  modeFilter: boolean;
  geometryFilter: boolean;
  operationalOnly: boolean;
  titleCaseNames: boolean;
  useMyLocation: boolean;
  locatorFilter: boolean;
  countryAutocomplete: boolean;
  locationLabel: 'Town' | 'City';
  regionSelector: boolean;
}

export function repeaterSearchCapabilities(source: RepeaterSource): RepeaterSearchCapabilities {
  if (source === 'ukrepeater') {
    return {
      unifiedQuery: true,
      bandFilter: true,
      modeFilter: true,
      geometryFilter: true,
      operationalOnly: true,
      titleCaseNames: true,
      useMyLocation: true,
      locatorFilter: false,
      countryAutocomplete: false,
      locationLabel: 'Town',
      regionSelector: false,
    };
  }
  if (source === 'irts') {
    return {
      unifiedQuery: false,
      bandFilter: true,
      modeFilter: true,
      geometryFilter: false,
      operationalOnly: false,
      titleCaseNames: true,
      useMyLocation: false,
      locatorFilter: false,
      countryAutocomplete: false,
      locationLabel: 'City',
      regionSelector: false,
    };
  }
  if (source === 'ocarc') {
    return {
      unifiedQuery: false,
      // Off, not just unused: this app's shared band catalog (bandCatalog.ts) covers 2 m as
      // 144-146 MHz and 70 cm as 430-440 MHz (narrower than the North American 144-148/420-450
      // convention OCARC's listings actually use), so most real OCARC repeaters resolve to no
      // band at all. A filter that silently misses most of the data it claims to cover is worse
      // than no filter — leave this off until the shared catalog's ranges are revisited.
      bandFilter: false,
      modeFilter: true,
      geometryFilter: false,
      operationalOnly: true,
      titleCaseNames: true,
      useMyLocation: false,
      locatorFilter: false,
      countryAutocomplete: false,
      locationLabel: 'City',
      regionSelector: false,
    };
  }
  if (source === 'repeaterbook') {
    return {
      unifiedQuery: false,
      bandFilter: true,
      modeFilter: true,
      geometryFilter: true,
      operationalOnly: true,
      titleCaseNames: true,
      useMyLocation: true,
      locatorFilter: true,
      countryAutocomplete: true,
      locationLabel: 'City',
      regionSelector: true,
    };
  }
  return {
    unifiedQuery: false,
    bandFilter: false,
    modeFilter: false,
    geometryFilter: false,
    operationalOnly: false,
    titleCaseNames: false,
    useMyLocation: false,
    locatorFilter: false,
    countryAutocomplete: false,
    locationLabel: 'City',
    regionSelector: false,
  };
}
