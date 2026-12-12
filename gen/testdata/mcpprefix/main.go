//netman:mcp /api/mcp
package main

import (
	"context"

	"github.com/keltam-labs/netman"
	"github.com/keltam-labs/netman/mcp"
)

func main() { netman.Run() }

type OrdersController struct{}

//netman:put /api/
func (*OrdersController) Put(context.Context, struct{}) (string, error) { return "", nil }

func NetmanMCP(*mcp.Config) error { return nil }
