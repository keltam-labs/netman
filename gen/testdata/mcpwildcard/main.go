//netman:mcp /mcp
package main

import (
	"context"

	"github.com/keltam-labs/netman"
	"github.com/keltam-labs/netman/mcp"
)

func main() { netman.Run() }

type OrdersController struct{}

type ByID struct {
	ID string `path:"id"`
}

type ByPath struct {
	Path string `path:"path"`
}

//netman:get /{id}
func (*OrdersController) Get(context.Context, ByID) (string, error) { return "", nil }

//netman:patch /{path...}
func (*OrdersController) Patch(context.Context, ByPath) (string, error) { return "", nil }

func NetmanMCP(*mcp.Config) error { return nil }
