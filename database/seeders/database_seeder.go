// Package seeders holds the application's database seeders. "db:seed"
// runs DatabaseSeeder.
package seeders

import (
	"context"
	"strings"

	"github.com/samehelhawary/golara-framework/database/seed"

	"chat/database/factories"
)

func init() { seed.Register("DatabaseSeeder", DatabaseSeeder{}) }

// DatabaseSeeder seeds the application's database.
type DatabaseSeeder struct{}

// Run seeds the database.
func (DatabaseSeeder) Run(ctx context.Context) error {
	for _, name := range []string{"Maya Chen", "Omar Haddad", "Lena Fischer"} {
		email := strings.ToLower(strings.Fields(name)[0]) + "@example.com"
		_, err := factories.UserFactory.CreateOne(ctx, map[string]any{"name": name, "email": email})
		if err != nil {
			return err
		}
	}
	return nil
}
