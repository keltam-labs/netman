#!/usr/bin/env bash
# Comprueba los comandos del inicio rápido con el checkout y sin abrir puertos.
set -euo pipefail

export GOWORK=off GOFLAGS=
site="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
project="$(mktemp -d)"
trap 'rm -rf -- "$project"' EXIT

cp "$site/tutorial/01-instalacion/go.mod" "$site/tutorial/01-instalacion/go.sum" "$project/"
cd "$project"
go mod edit -module example.com/app -replace "github.com/keltam-labs/netman=$site/.."
go tool netman init example.com/app
go tool netman new feature orders
for layer in api data data/datasource domain usecase; do
	test -s "internal/orders/$layer/doc.go"
done

controller=internal/hello/api/hello_controller.go
cp "$controller" original.txt
sed 's|^//netman:prefix /hello$|//netman:prefix hello|' original.txt > "$controller"
status=0
go tool netman ./... > diagnostic.txt 2>&1 || status=$?
if [ "$status" != 1 ]; then
	cat diagnostic.txt >&2
	echo "Se esperaba que el CLI fallara con código 1, devolvió $status." >&2
	exit 1
fi
diff -u "$site/src/data/quickstart/prefix.txt" diagnostic.txt

mv original.txt "$controller"
go generate ./...
go tool netman -check ./...
go test ./...
