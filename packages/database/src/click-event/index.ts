// Export all click event service functions
export { recordClick } from "./record-click";
export { getClickCount, getClicksByGroup, getClickTimeseries } from "./get-click-stats";

// Export types
export type {
  RecordClickInput,
  ClickStatsFilters,
  GroupedClickStat,
  TimeseriesPoint,
} from "./types";
