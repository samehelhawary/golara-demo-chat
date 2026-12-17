package feature

import (
	"strings"
	"testing"

	golaraevents "github.com/samehelhawary/golara-framework/events"
	gtest "github.com/samehelhawary/golara-framework/testing"
	"github.com/samehelhawary/golara-framework/vite"

	"chat/app/events"
	"chat/bootstrap"
	"chat/database/factories"
)

func TestTheRoomIsForSignedInUsers(t *testing.T) {
	app := gtest.NewApp(t, bootstrap.App, gtest.RefreshDatabase())
	vite.Fake(t)
	message, err := factories.MessageFactory.CreateOne(app.Context(), map[string]any{"body": "Good morning"})
	if err != nil {
		t.Fatal(err)
	}
	user, err := factories.UserFactory.CreateOne(app.Context())
	if err != nil {
		t.Fatal(err)
	}

	app.Get("/chat").AssertRedirect("/login")
	app.ActingAs(user).Get("/chat").
		AssertOk().
		AssertSee("Good morning").
		AssertSee(message.User.Name)
}

func TestSendingAMessage(t *testing.T) {
	app := gtest.NewApp(t, bootstrap.App, gtest.RefreshDatabase())
	fake := gtest.FakeEvents(app)
	user, err := factories.UserFactory.CreateOne(app.Context(), map[string]any{"name": "Maya"})
	if err != nil {
		t.Fatal(err)
	}
	app.ActingAs(user)

	app.PostJSON("/chat/messages", map[string]any{"body": ""}).AssertUnprocessable()
	app.PostJSON("/chat/messages", map[string]any{"body": strings.Repeat("x", 501)}).AssertUnprocessable()
	golaraevents.AssertNotDispatched[events.MessageSent](t, fake)

	app.PostJSON("/chat/messages", map[string]any{"body": "Hello"}).
		AssertCreated().
		AssertJSONPath("name", "Maya").
		AssertJSONPath("body", "Hello")

	app.AssertDatabaseHas("messages", map[string]any{"user_id": user.ID, "body": "Hello"})
	golaraevents.AssertDispatched(t, fake, func(e events.MessageSent) bool {
		return e.UserID == user.ID && e.Body == "Hello"
	})
}
