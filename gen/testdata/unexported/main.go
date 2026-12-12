package main

import (
	"github.com/keltam-labs/netman"
	_ "github.com/keltam-labs/netman/gen/testdata/unexported/items"
)

func main() { netman.Run() }
