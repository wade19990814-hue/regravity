package app

import tokenusage "regravity/internal/usage"

// GetUsageDashboard scans local Antigravity conversation databases read-only
// and returns aggregated token statistics, activity heatmap, daily trend,
// model breakdown, and recent conversations for the selected time range.
func (a *App) GetUsageDashboard(rangeKey string, forceRefresh bool) (*tokenusage.Dashboard, error) {
	a.usageOnce.Do(func() {
		a.usageSvc, a.usageErr = tokenusage.NewDefaultService()
	})
	if a.usageErr != nil {
		return nil, a.usageErr
	}
	return a.usageSvc.Query(rangeKey, forceRefresh)
}
