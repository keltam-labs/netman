// Command app is the application, which netman generates in its directory
// from the root of the module: it is the package main that calls
// netman.Run.
package main

import (
	"github.com/keltam-labs/netman"

	_ "github.com/keltam-labs/netman/gen/testdata/cmdapp/items"
)

func main() { netman.Run() }
