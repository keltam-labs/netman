// Command scopeelsewhere calls netman.Run, and its library srv still
// declares NewmanScope, as in netman v0.4: netman declares it in main, and
// newman would find two.
package main

import (
	"github.com/keltam-labs/netman"

	_ "github.com/keltam-labs/netman/gen/testdata/scopeelsewhere/srv"
)

func main() { netman.Run() }
