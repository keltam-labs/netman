module example.com/app

go 1.26.0

require (
	github.com/keltam-labs/netman v0.0.0
	github.com/keltam-labs/newman v0.11.0
	github.com/keltam-labs/tagman v0.4.0
)

require github.com/keltam-labs/newman v0.11.0 // indirect

replace github.com/keltam-labs/netman => ../../..
