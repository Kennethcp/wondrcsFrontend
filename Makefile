# ==============================================================================
# wondr Care · CallCS Web Workspace — Docker & GHCR Makefile
#
# Service:
#   web (React 19 + Vite 8 SPA -> Nginx) -> Dockerfile -> ghcr.io/azzban/wondr-cs-frontend
# ==============================================================================

SHELL := /bin/sh

GHCR_OWNER           ?= azzban
IMAGE_PREFIX         ?= ghcr.io/$(GHCR_OWNER)/wondr-cs
IMAGE_TAG            ?= latest
FRONTEND_IMAGE       := $(IMAGE_PREFIX)-frontend:$(IMAGE_TAG)

COMPOSE_FILE         ?= docker-compose.yml
OVERRIDE_FILE        := $(wildcard docker-compose.override.yml)
COMPOSE_FILES        := -f $(COMPOSE_FILE) $(if $(OVERRIDE_FILE),-f $(OVERRIDE_FILE),)
DOCKER_BUILD_ARGS    ?=
NPM                  ?= npm

DEFAULT_API_BASE_URL := https://wondr-api.azzban.my.id
ENV_LOCAL_API_URL    := $(shell [ -f .env.local ] && sed -n 's/^VITE_API_BASE_URL=//p' .env.local | tail -n 1 | tr -d ' "\047\r')
ENV_API_URL          := $(shell [ -f .env ] && sed -n 's/^VITE_API_BASE_URL=//p' .env | tail -n 1 | tr -d ' "\047\r')
ifeq ($(origin VITE_API_BASE_URL),command line)
RESOLVED_API_URL     := $(VITE_API_BASE_URL)
else
RESOLVED_API_URL     := $(or $(VITE_API_BASE_URL),$(ENV_LOCAL_API_URL),$(ENV_API_URL),$(DEFAULT_API_BASE_URL))
endif

ENV_LOCAL_PORT       := $(shell [ -f .env.local ] && sed -n 's/^PORT=//p' .env.local | tail -n 1 | tr -d ' "\047\r')
ENV_PORT             := $(shell [ -f .env ] && sed -n 's/^PORT=//p' .env | tail -n 1 | tr -d ' "\047\r')
RESOLVED_PORT        := $(or $(PORT),$(ENV_LOCAL_PORT),$(ENV_PORT),8080)

COMPOSE := IMAGE_PREFIX="$(IMAGE_PREFIX)" IMAGE_TAG="$(IMAGE_TAG)" \
	VITE_API_BASE_URL="$(RESOLVED_API_URL)" PORT="$(RESOLVED_PORT)" \
	docker compose $(COMPOSE_FILES)

.DEFAULT_GOAL := help

.PHONY: help \
	build build-no-cache images \
	push release pull \
	up up-build down down-volumes restart ps logs health config \
	install dev preview build-local typecheck lint test test-watch check clean

##@ Help
help: ## Show all available Docker build, GHCR push, stack & local dev commands
	@printf "\n\033[1mwondr Care · CallCS Web Workspace — Docker & GHCR Makefile\033[0m\n"
	@printf "Image: \033[36m$(FRONTEND_IMAGE)\033[0m | API origin: \033[36m$(if $(RESOLVED_API_URL),$(RESOLVED_API_URL),<same-origin>)\033[0m | Port: \033[36m$(RESOLVED_PORT)\033[0m\n"
	@awk 'BEGIN {FS = ":.*##"} \
		/^##@/ { printf "\n\033[1;33m%s\033[0m\n", substr($$0, 5) } \
		/^[a-zA-Z0-9_-]+:.*?##/ { printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)
	@printf "\n"

##@ Image Builds
build: ## Build production Frontend Docker image (Dockerfile, bakes VITE_API_BASE_URL)
	@echo "==> Building Frontend image: $(FRONTEND_IMAGE) (VITE_API_BASE_URL=$(if $(RESOLVED_API_URL),$(RESOLVED_API_URL),<same-origin>))"
	docker build $(DOCKER_BUILD_ARGS) \
		--build-arg VITE_API_BASE_URL="$(RESOLVED_API_URL)" \
		-t $(FRONTEND_IMAGE) -f Dockerfile .

build-no-cache: ## Rebuild Frontend Docker image without layer cache
	$(MAKE) build DOCKER_BUILD_ARGS="--no-cache $(DOCKER_BUILD_ARGS)"

images: ## List built Frontend Docker images and sizes
	@docker images --filter "reference=$(IMAGE_PREFIX)-frontend*" --filter "reference=wondrcs-frontend*" --filter "reference=wondr-cs-frontend*"

##@ GHCR Registry Push & Pull (ghcr.io)
push: ## Push built Frontend image to ghcr.io
	@echo "==> Pushing $(FRONTEND_IMAGE)"
	docker push $(FRONTEND_IMAGE)

release: build push ## Build and push Frontend image to ghcr.io

pull: ## Pull Frontend image from ghcr.io (for server deployment)
	@echo "==> Pulling $(FRONTEND_IMAGE)"
	$(COMPOSE) pull

##@ Container Lifecycle (docker-compose.yml)
up: ## Start Frontend container in background (default port 8080, override with PORT=...)
	@echo "==> Starting Frontend ($(FRONTEND_IMAGE)) on http://localhost:$(RESOLVED_PORT)"
	$(COMPOSE) up -d

up-build: build up ## Build Frontend image, then start/recreate container

down: ## Stop and remove Frontend container
	$(COMPOSE) down

down-volumes: ## Stop Frontend container and remove volumes & orphans
	$(COMPOSE) down -v --remove-orphans

restart: ## Restart running Frontend container
	$(COMPOSE) restart

ps: ## Show status and health of Frontend container
	$(COMPOSE) ps -a

logs: ## Tail logs from Frontend Nginx container
	$(COMPOSE) logs -f

health: ## Probe running container /healthz endpoint over HTTP
	@curl -fsS "http://127.0.0.1:$(RESOLVED_PORT)/healthz" >/dev/null && \
		echo "==> Healthy: http://127.0.0.1:$(RESOLVED_PORT)/healthz"

config: ## Validate and render resolved docker-compose.yml configuration
	$(COMPOSE) config

##@ Local Development & Quality Checks
install: ## Install npm dependencies locally
	$(NPM) install

dev: ## Start Vite dev server with HMR and backend proxy
	$(NPM) run dev

preview: ## Preview local production dist/ build via Vite
	$(NPM) run preview

build-local: ## Typecheck and build static SPA bundle into dist/
	$(NPM) run build

typecheck: ## Run TypeScript project-references check (tsc -b)
	$(NPM) exec -- tsc -b

lint: ## Run ESLint across the project
	$(NPM) run lint

test: ## Run Vitest test suite once
	$(NPM) run test

test-watch: ## Run Vitest in interactive watch mode
	$(NPM) run test:watch

check: typecheck lint test ## Run all local quality checks (typecheck, lint, test)

clean: ## Remove local dist/ build artifacts and tsbuildinfo caches
	rm -rf dist node_modules/.tmp/*.tsbuildinfo *.tsbuildinfo
