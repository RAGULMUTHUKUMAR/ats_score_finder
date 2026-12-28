.PHONY: help install run dev test clean clean-all

PORT ?= 3456

help:
	@echo "ATS Score Finder - Available Make Targets:"
	@echo "  make install    - Install npm dependencies"
	@echo "  make run        - Start the server on http://localhost:$(PORT)"
	@echo "  make test       - Run ATS scorer smoke test"
	@echo "  make clean      - Remove node_modules (preserves saved job tracker data)"
	@echo "  make clean-all  - Remove node_modules and reset saved job tracker data"

install:
	npm install

run:
	@if [ ! -d node_modules ]; then npm install; fi
	PORT=$(PORT) npm start

dev: run

test:
	node -e "const { analyzeATS } = require('./lib/atsScorer'); const res = analyzeATS('John Doe john@example.com SUMMARY Backend Engineer Node.js PostgreSQL AWS Docker', 'Senior Backend Engineer requiring Node.js, TypeScript, PostgreSQL, Docker, AWS', { jobTitle: 'Senior Backend Engineer' }); console.log('ATS Score:', res.overallScore, res.grade); if (typeof res.overallScore !== 'number') process.exit(1);"

clean:
	rm -rf node_modules

clean-all: clean
	rm -rf data
