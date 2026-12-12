package main

import (
	"github.com/keltam-labs/netman"
	_ "github.com/keltam-labs/netman/gen/testdata/openapi/api"
)

func main() { netman.Run() }
