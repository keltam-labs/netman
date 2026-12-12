package main

import (
	"context"
	"github.com/keltam-labs/netman"
)

func main() { netman.Run() }

type OrdersController struct{}

// Get reads the order.
//
//netman:get /orders
//netman:mcp
func (*OrdersController) Get(context.Context, struct{}) (string, error) { return "", nil }
