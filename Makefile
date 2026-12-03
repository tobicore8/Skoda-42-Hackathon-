.PHONY: setup ingest run test build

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

test:
	npm test

build:
	npm run build
