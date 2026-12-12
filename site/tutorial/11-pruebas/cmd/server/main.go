// Command server is an HTTP API built with netman.
//
//go:generate go run github.com/keltam-labs/netman/cmd/netman ../../...
package main

import "github.com/keltam-labs/netman"

func main() { netman.Run() }
