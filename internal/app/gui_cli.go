//go:build cli

package app

import (
	"fmt"

	"regravity/internal/core"
)

const guiHelp = ""

func RunGUI(*core.Service) { fmt.Print(usage) }
