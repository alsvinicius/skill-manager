.PHONY: start stop dev test check

# Written by Project Gallery with the assigned port; takes precedence when present.
-include .project-gallery.mk
WEB_PORT ?= 30040
export WEB_PORT

start:
	node scripts/start.mjs

stop:
	node scripts/stop.mjs

dev:
	node --watch src/server.mjs

test:
	node --test test/*.test.mjs

check: test
	@for f in src/*.mjs scripts/*.mjs public/app.js; do node --check $$f || exit 1; done
