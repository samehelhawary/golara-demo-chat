package models

import "github.com/samehelhawary/golara-framework/database/strata"

// Message is one message of the chat room.
//
//golara:model
type Message struct {
	strata.IDModel
	UserID int64  `db:"user_id"`
	Body   string `db:"body"`
	User   *User  `rel:"belongsTo"`
}
