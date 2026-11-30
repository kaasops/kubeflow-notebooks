package nsapi

import (
	_ "embed"
	"net/http"
)

// DashboardLibPath is the URL path suffix under which the stand-in dashboard
// library is served: the Jupyter web app loads /dashboard_lib.bundle.js and,
// without a central dashboard, would otherwise open the hard-coded
// "kubeflow-user" namespace with no way to change it.
const DashboardLibPath = "/dashboard_lib.bundle.js"

//go:embed dashboard_lib.bundle.js
var dashboardLib []byte

// DashboardLib serves the stand-in central dashboard library script. It is
// static, so no user header is needed here; access is limited to the web app
// by the gateway's route policy.
type DashboardLib struct{}

// ServeHTTP implements http.Handler.
func (DashboardLib) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	w.WriteHeader(http.StatusOK)
	if r.Method == http.MethodHead {
		return
	}
	_, _ = w.Write(dashboardLib)
}
