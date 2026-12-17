package controllers

import (
	"slices"

	"github.com/samehelhawary/golara-framework/broadcast"
	"github.com/samehelhawary/golara-framework/database/strata"
	golaraevents "github.com/samehelhawary/golara-framework/events"
	"github.com/samehelhawary/golara-framework/http"
	"github.com/samehelhawary/golara-framework/validation"

	"chat/app/events"
	"chat/app/models"
	"chat/resources/views"
)

// ChatController shows the room and sends its messages.
type ChatController struct{ Controller }

// Index is the room, with its last 50 messages.
func (ChatController) Index(c *http.Ctx) error {
	user, err := currentUser(c)
	if err != nil {
		return err
	}
	messages, err := strata.Query[*models.Message](c).
		With(models.MessageRel.User).
		OrderByDesc(models.MessageColID).
		Limit(50).
		Get(c)
	if err != nil {
		return err
	}
	slices.Reverse(messages) // oldest first
	return http.RenderView(c, 200, views.Chat, views.ChatData{Messages: messages, User: user})
}

// Store saves a message and broadcasts it to the others.
func (ChatController) Store(c *http.Ctx) error {
	user, err := currentUser(c)
	if err != nil {
		return err
	}
	input, err := validation.ValidateRequest(c, validation.Rules{
		"body": "required|string|max:500",
	})
	if err != nil {
		return err
	}
	message := &models.Message{UserID: user.ID, Body: input["body"].(string)}
	if err := strata.Save(c, message); err != nil {
		return err
	}
	sent := events.NewMessageSent(message, user)
	if err := golaraevents.Dispatch(broadcast.ToOthers(c), sent); err != nil {
		return err
	}
	return c.JSON(201, sent)
}
