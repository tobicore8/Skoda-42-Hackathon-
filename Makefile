.PHONY: setup ingest run test build demo-reset

# Install dependencies, create .env from .env.example if missing, seed the test logins.
setup:
	npm ci
	npm run setup:env
	npm run seed

# Process data/raw/ into data/processed/.
ingest:
	npm run ingest

# Start the API (port 3001) and the web app (http://localhost:5173).
run:
	npm run dev

# Put the demo back to the start: clear progress, meetings and events, restore config/journeys/ from git,
# reseed, and leave `demo` with the HR meeting next (Boot & Wasser done).
demo-reset:
	npm run demo:reset

test:
	npm test

build:
	npm run build
