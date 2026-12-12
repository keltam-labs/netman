//netman:mcp /mcp
package main

import (
	"context"

	"github.com/keltam-labs/netman"
	"github.com/keltam-labs/netman/mcp"
)

func main() { netman.Run() }

type OrdersController struct{}

//netman:get /orders
func (*OrdersController) Get(context.Context, struct{}) (string, error) { return "", nil }

func NetmanMCP(*mcp.Config) {}
