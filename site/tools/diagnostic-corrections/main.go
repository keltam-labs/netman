// Command diagnostic-corrections exports the public corrections for the guide.
package main

import (
	"encoding/json"
	"log"
	"os"

	"github.com/keltam-labs/netman/internal/diag"
)

func main() {
	corrections := make(map[diag.Code]string)
	for _, info := range diag.Codes() {
		corrections[info.Code] = info.Correction
	}
	if err := json.NewEncoder(os.Stdout).Encode(corrections); err != nil {
		log.Fatal(err)
	}
}
