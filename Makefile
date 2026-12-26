CC      ?= cc
CFLAGS  ?= -std=c11 -O2 -Wall -Wextra -Wpedantic -Werror
LDLIBS  += -lm
# The terminal mode of src/main.c is POSIX; the feature macro is set here because a name starting
# with an underscore and a capital letter is reserved inside the program.
POSIX   := -D_POSIX_C_SOURCE=200809L
SRC     := src/wave.c src/svg.c src/render.c src/gif.c src/wave2d.c src/slits.c src/oscillator.c src/well.c src/zener.c src/bloch.c
EMCC    ?= emcc
PYTHON  ?= python3
PORT    ?= 4216

.PHONY: all test bench story story-check web play smoke plots clean theory-figs theory-check
all: quantum-wave-hopper

quantum-wave-hopper: $(SRC) src/main.c
	$(CC) $(CFLAGS) $(POSIX) -o $@ $^ $(LDLIBS)

test_wave: $(SRC) tests/test_wave.c
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

test_gif: src/gif.c tests/test_gif.c
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

test_observer: src/wave.c src/observer.c tests/test_observer.c src/wave.h src/observer.h
	$(CC) $(CFLAGS) -o $@ $(filter %.c,$^) $(LDLIBS)

FARSIDE   := src/wave.c src/observer.c src/farside.c
FARSIDE_H := src/wave.h src/observer.h src/farside.h tests/farside_policy.h tests/farside_run.h

test_resonance: src/wave.c src/resonance.c tests/test_resonance.c src/wave.h src/resonance.h
	$(CC) $(CFLAGS) -o $@ $(filter %.c,$^) $(LDLIBS)

test_slits: src/wave2d.c src/slits.c tests/test_slits.c src/wave2d.h src/slits.h
	$(CC) $(CFLAGS) -o $@ $(filter %.c,$^) $(LDLIBS)

test_farside: $(FARSIDE) tests/test_farside.c $(FARSIDE_H)
	$(CC) $(CFLAGS) -o $@ $(FARSIDE) tests/test_farside.c $(LDLIBS)

story_bench: $(FARSIDE) tests/story_bench.c $(FARSIDE_H)
	$(CC) $(CFLAGS) -o $@ $(FARSIDE) tests/story_bench.c $(LDLIBS)

# The story rows are compared byte for byte; the CI runs them with the Debian 13 toolchain of the Dockerfile.
test_oscillator: src/wave.c src/oscillator.c tests/test_oscillator.c src/wave.h src/oscillator.h
	$(CC) $(CFLAGS) -o $@ $(filter %.c,$^) $(LDLIBS)

test_well: src/well.c tests/test_well.c src/well.h src/oscillator.h src/wave.h
	$(CC) $(CFLAGS) -o $@ src/well.c tests/test_well.c $(LDLIBS)

test_zener: src/zener.c tests/test_zener.c src/zener.h
	$(CC) $(CFLAGS) -o $@ src/zener.c tests/test_zener.c $(LDLIBS)

test_bloch: src/bloch.c tests/test_bloch.c src/bloch.h
	$(CC) $(CFLAGS) -o $@ src/bloch.c tests/test_bloch.c $(LDLIBS)

test: test_wave test_oscillator test_well test_zener test_bloch test_gif test_observer test_resonance test_slits test_farside story_bench
	./test_wave
	./test_oscillator
	./test_well
	./test_zener
	./test_bloch
	./test_gif
	./test_observer
	./test_resonance
	./test_slits
	./test_farside
	./story_bench --check docs/narrative

# Rewrites docs/narrative/{play-order,ablation,tension}.json.
story: story_bench
	mkdir -p docs/narrative
	./story_bench docs/narrative

# Regenerates every row into a scratch directory and compares the three files byte for byte.
story-check: story_bench
	rm -rf .story-check && mkdir .story-check
	./story_bench .story-check
	cmp .story-check/play-order.json docs/narrative/play-order.json
	cmp .story-check/ablation.json docs/narrative/ablation.json
	cmp .story-check/tension.json docs/narrative/tension.json
	rm -rf .story-check

bench: test_observer test_resonance test_slits
	./test_observer
	@mkdir -p build
	./test_observer --trace > build/native-trace.csv
	./test_resonance --trace > build/resonance-trace.csv
	./test_slits --trace > build/slits-trace.csv

web: dist/physics.mjs
	cp web/index.html web/style.css web/app.mjs web/story.mjs web/resonance.mjs web/slits.mjs web/bgm.mjs web/i18n.mjs web/reach.mjs web/hud.mjs web/coach.mjs web/lessons.mjs web/labcoach.mjs web/howto.mjs dist/
	mkdir -p dist/bgm
	cp web/bgm/* dist/bgm/
	mkdir -p dist/art
	cp assets/art/* dist/art/
	$(PYTHON) scripts/check_size.py

dist/physics.mjs: src/wave.c src/observer.c src/wave.h src/observer.h src/farside.c src/farside.h src/farside_web.c src/resonance.c src/resonance.h src/wave2d.c src/wave2d.h src/slits.c src/slits.h
	mkdir -p dist
	$(EMCC) $(CFLAGS) src/wave.c src/observer.c src/farside.c src/farside_web.c src/resonance.c src/wave2d.c src/slits.c -lm --no-entry -o $@ \
	  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,node -sFILESYSTEM=0 -sALLOW_MEMORY_GROWTH=1 -sEXPORTED_RUNTIME_METHODS=HEAPU8 \
	  -sEXPORTED_FUNCTIONS=_qw_reset,_qw_controls,_qw_launch,_qw_step,_qw_value,_qw_density,_qw_real,_qw_half_height,_fw_reset,_fw_dial,_fw_fire,_fw_seal,_fw_answer,_fw_value,_fw_share,_rs_reset,_rs_energy,_rs_launch,_rs_step,_rs_value,_rs_density,_rs_zoom,_rs_curve,_rs_curve_packet,_sl_reset,_sl_controls,_sl_scramble,_sl_seed,_sl_launch,_sl_step,_sl_measure,_sl_value,_sl_image,_sl_screen,_sl_screen_theory,_sl_screen_ideal,_sl_particle

play: web
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory dist

smoke: web bench quantum-wave-hopper
	node scripts/smoke.cjs

# Regenerates the CSV and the SVG charts shown in the README.
plots: quantum-wave-hopper
	mkdir -p docs
	./quantum-wave-hopper --headless docs
	./quantum-wave-hopper --gif docs/demo.gif
	./quantum-wave-hopper --resonance docs
	./quantum-wave-hopper --slits docs
	head -c6 docs/demo.gif | grep -q GIF89a

# Regenerates the plotted figures and the measured-values table of docs/theory (one command).
theory_figs: src/wave.c src/observer.c src/resonance.c src/wave2d.c src/slits.c src/svg.c src/oscillator.c src/well.c src/zener.c src/bloch.c tests/theory_figs.c src/oscillator.h src/well.h src/zener.h src/bloch.h src/wave.h src/observer.h src/resonance.h src/wave2d.h src/slits.h src/svg.h
	$(CC) $(CFLAGS) -o $@ $(filter %.c,$^) $(LDLIBS)

theory-figs: theory_figs
	mkdir -p docs/theory/figures
	./theory_figs docs/theory/figures

# Fails when a statement of docs/theory has no figure, a link is broken, or a referenced function or test is gone.
theory-check:
	python3 scripts/theory_check.py

clean:
	rm -f quantum-wave-hopper test_wave test_oscillator test_well test_zener test_bloch test_gif test_observer test_resonance test_slits test_farside story_bench theory_figs
	rm -rf build dist

# ---- M61: local-only test standard (~/project-context/rules/test-standard.json) ----
# `make test` above stays the CI gate. `make check` runs every adopted kind through the
# common isolated runner (tm test) and writes git-ignored JUnit + test-results/summary.json.
TM_TEST_PYTHON ?= python3.14
TM_TEST_CMAKE ?= cmake
TM_TEST_CTEST ?= ctest
TM_TEST_NPM_CACHE ?= $(HOME)/.npm
TM_UNIT_BINS := test_wave test_oscillator test_well test_zener test_bloch test_gif test_observer test_resonance test_slits test_farside story_bench

.PHONY: test-unit check test-trace test-perf test-e2e tm-ctest tm-deps test-tm-unit test-tm-trace test-tm-perf test-tm-e2e
test-unit:
	$(TM_TEST_PYTHON) scripts/local_test.py unit

check:
	$(TM_TEST_PYTHON) scripts/local_test.py all

test-trace test-perf test-e2e:
	$(TM_TEST_PYTHON) scripts/local_test.py $(@:test-%=%)

tm-ctest:
	mkdir -p test-results
	"$(TM_TEST_CMAKE)" -S tests/ctest -B .tm-ctest >/dev/null

test-tm-unit test-tm-trace: tm-ctest
	$(MAKE) -j1 $(TM_UNIT_BINS)
	"$(TM_TEST_CTEST)" --test-dir .tm-ctest -j 1 -L '^$(@:test-tm-%=%)$$' --output-on-failure --output-junit "$(CURDIR)/test-results/$(@:test-tm-%=%).xml"

test-tm-perf: tm-ctest
	"$(TM_TEST_CTEST)" --test-dir .tm-ctest -j 1 -L '^perf$$' --output-on-failure --output-junit "$(CURDIR)/test-results/perf.xml"

tm-deps:
	@test -n "$(TM_TEST_RUN_ID)" || { echo "Requires isolated tm test" >&2; exit 1; }
	mkdir -p .tm-home && touch .tm-home/user.npmrc .tm-home/global.npmrc
	@test -d node_modules/playwright || npm ci --offline --ignore-scripts --no-audit --no-fund --userconfig="$(CURDIR)/.tm-home/user.npmrc" --globalconfig="$(CURDIR)/.tm-home/global.npmrc" --cache="$(TM_TEST_NPM_CACHE)"

test-tm-e2e: tm-ctest tm-deps
	"$(TM_TEST_CTEST)" --test-dir .tm-ctest -j 1 -L '^e2e$$' --output-on-failure --output-junit "$(CURDIR)/test-results/e2e.xml"
# ---- Formatter, linter and type checker (no ignores) ----
# C: clang-format, clang-tidy (.clang-tidy) and the compiler with -Wall -Wextra -Wpedantic -Werror.
# Python (scripts/*.py): Ruff format, Ruff with every rule, mypy strict. These are pinned by uv.lock.
# JavaScript, CSS, HTML, JSON: Biome (recommended rules, warnings fail) and tsc --checkJs strict,
# pinned by package-lock.json. TIDY_EXTRA passes -isystem paths when the C library headers are elsewhere.
RUN        = uv run --locked
STYLE_C    = $(shell git ls-files '*.c' '*.h')
STYLE_TU   = $(shell git ls-files '*.c')
TIDY_EXTRA ?=
.PHONY: fmt lint typecheck check-style
fmt:
	$(RUN) clang-format -i $(STYLE_C)
	$(RUN) ruff format scripts
	$(RUN) ruff check --fix scripts
	npm run fmt
lint:
	$(RUN) clang-format --dry-run --Werror $(STYLE_C)
	$(RUN) clang-tidy $(STYLE_TU) -- -std=c11 -Isrc -Itests $(POSIX) $(TIDY_EXTRA)
	$(RUN) ruff format --check scripts
	$(RUN) ruff check scripts
	npm run lint
typecheck:
	for f in $(STYLE_TU); do $(CC) $(CFLAGS) $(POSIX) -Isrc -Itests -fsyntax-only $$f || exit 1; done
	$(RUN) mypy
	npm run typecheck
check-style: lint typecheck
