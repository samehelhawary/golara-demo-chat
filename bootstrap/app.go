// Package bootstrap configures the application: the source framework's
// bootstrap/app.php. Both the binary (cmd/app) and the tests start from
// App.
package bootstrap

import (
	"context"
	"os"
	"path/filepath"

	"github.com/samehelhawary/golara-framework/broadcast"
	"github.com/samehelhawary/golara-framework/contrib/pusher"
	"github.com/samehelhawary/golara-framework/contrib/wsserver"
	"github.com/samehelhawary/golara-framework/foundation"
	"github.com/samehelhawary/golara-framework/routing"
	"github.com/samehelhawary/golara-framework/schedule"

	"chat/app/models"
	"chat/config"
	"chat/routes"

	// Migrations and seeders register themselves when imported.
	_ "chat/database/migrations"
	_ "chat/database/seeders"
	// The compiled Katana views register themselves when imported.
	_ "chat/resources/views"
)

// App returns the application builder. RunConsole, Create and the
// testing package's NewApp boot it.
func App() *foundation.Builder {
	return foundation.Configure(foundation.UseBasePath(BasePath())).
		WithProviders(Providers()...).
		WithConfig(config.Configure).
		WithRouting(func(r *routing.Router) {
			r.Group(routes.Web, routing.Middleware("web"))
			r.Group(routes.API, routing.Prefix("api"), routing.Middleware("api"))
		}).
		WithBroadcasting(func(m *broadcast.Manager) {
			// Every signed-in user may join the room. The member info is
			// what the others see of them.
			m.Channel("chat", broadcast.For(func(ctx context.Context, user *models.User, p broadcast.Params) (any, error) {
				if user == nil {
					return false, nil
				}
				return map[string]any{"id": user.ID, "name": user.Name}, nil
			}))
		}).
		WithMiddleware(func(m *foundation.Middleware) {
			//
		}).
		WithCommands(routes.Commands()...).
		// ws:start runs the WebSocket server.
		WithCommands(wsserver.Command()).
		Booting(func(app *foundation.App) error {
			// The "pusher" broadcasting driver publishes to the server.
			pusher.Register(app.Broadcast())
			return nil
		}).
		WithSchedule(func(s *schedule.Schedule) {
			routes.Schedule(s)
		})
}

// BasePath is the application root: APP_BASE_PATH when set, else the
// nearest directory holding go.mod above the working directory (so
// "go run" and "go test" in any package find it), else the working
// directory (a deployed binary).
func BasePath() string {
	if p := os.Getenv("APP_BASE_PATH"); p != "" {
		return p
	}
	wd, err := os.Getwd()
	if err != nil {
		return "."
	}
	for dir := wd; ; {
		if _, err := os.Stat(filepath.Join(dir, "go.mod")); err == nil {
			return dir
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return wd
		}
		dir = parent
	}
}
