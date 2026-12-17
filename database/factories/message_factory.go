package factories

import (
	"github.com/samehelhawary/golara-framework/database/strata/factory"

	"chat/app/models"
)

// MessageFactory makes messages, each from a new user unless For names
// the sender.
var MessageFactory = factory.New(func(f *factory.F) *models.Message {
	return &models.Message{Body: f.Sentence(6)}
}).For(factory.Parent(models.MessageRel.User, UserFactory))
