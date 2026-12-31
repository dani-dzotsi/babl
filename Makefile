.DEFAULT_GOAL := help

.PHONY: help install dev build preview typecheck lint format format-check test test-watch check clean

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	pnpm install

dev: ## Start the Vite development server
	pnpm dev

build: ## Build for production
	pnpm build

preview: ## Preview the production build locally
	pnpm preview

typecheck: ## Run TypeScript type checking
	pnpm typecheck

lint: ## Run ESLint checks
	pnpm lint

format: ## Format code with Prettier
	pnpm format

format-check: ## Check code formatting without modifying files
	pnpm format:check

test: ## Run the test suite once
	pnpm test

test-watch: ## Run tests in watch mode
	pnpm test:watch

check: typecheck lint test build ## Run full verification gate (typecheck, lint, test, build)

clean: ## Remove build artifacts and coverage
	rm -rf dist dist-ssr coverage
