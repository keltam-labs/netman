package main

import (
	"context"
	"net/http"

	"github.com/keltam-labs/netman"
)

func main() { netman.Run() }

func NewmanScope(ctx context.Context) {}

var _ http.Handler
