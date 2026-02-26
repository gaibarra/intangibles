.PHONY: help demo-test api-test

PYTHON := /home/gaibarra/intangibles/.venv/bin/python

help:
	@echo "Comandos disponibles:"
	@echo "  make demo-test INSTITUTION=\"Nombre\" ANSWERS=backend/examples/answers_template.json VERSION=v1"
	@echo "  make api-test"

demo-test:
	@if [ -z "$(INSTITUTION)" ]; then \
		echo "Falta INSTITUTION. Ejemplo:"; \
		echo "make demo-test INSTITUTION=\"Institución Real\" ANSWERS=backend/examples/answers_template.json VERSION=v1"; \
		exit 1; \
	fi
	@if [ -z "$(ANSWERS)" ]; then \
		echo "Falta ANSWERS. Ejemplo:"; \
		echo "make demo-test INSTITUTION=\"Institución Real\" ANSWERS=backend/examples/answers_template.json VERSION=v1"; \
		exit 1; \
	fi
	@backend/scripts/smoke_test_backend.sh "$(INSTITUTION)" "$(ANSWERS)" "$(if $(VERSION),$(VERSION),v1)"

api-test:
	@cd backend && $(PYTHON) manage.py test intangibles.tests.test_api_smoke -v 2
