// Export all click event service functions
export { recordClick } from "./record-click";
export { getClickCount, getClicksByGroup, getClickTimeseries } from "./get-click-stats";
export { getClickExportData } from "./get-click-export";

// Export types
export type {
  RecordClickInput,
  ClickStatsFilters,
  GroupedClickStat,
  TimeseriesPoint,
  AnalyticsExportRow,
} from "./types";
