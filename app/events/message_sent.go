package events

import (
	"time"

	"github.com/samehelhawary/golara-framework/broadcast"

	"chat/app/models"
)

// MessageSent carries a new message to the other members of the room.
type MessageSent struct {
	ID     int64     `json:"id"`
	Body   string    `json:"body"`
	UserID int64     `json:"user_id"`
	Name   string    `json:"name"`
	SentAt time.Time `json:"sent_at"`
}

// NewMessageSent is the event of a saved message sent by user.
func NewMessageSent(m *models.Message, user *models.User) MessageSent {
	return MessageSent{ID: m.ID, Body: m.Body, UserID: user.ID, Name: user.Name, SentAt: m.CreatedAt}
}

// BroadcastOn broadcasts the event on the room's presence channel.
func (MessageSent) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{broadcast.Presence("chat")}
}

// BroadcastAs is the name the browser listens for.
func (MessageSent) BroadcastAs() string { return "message.sent" }

// ShouldBroadcastNow broadcasts during the dispatch, without a queue.
func (MessageSent) ShouldBroadcastNow() bool { return true }
