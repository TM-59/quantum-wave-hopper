/* The Landau-Zener transition (handbook S37): src/zener.c, the integrated two-level Schroedinger
 * equation, against the jump probability exp(-2 pi gap^2 / rate). Every comparison is written so
 * that NaN fails, and each check counts the comparisons it made so a loop that silently runs
 * zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/zener.h"

#define PI 3.14159265358979323846
#define REACH 200.0 /* uncoupled energies at the ends of a sweep, in units of the gap */
#define STEPS 80000

static int failures;

#define CHECK(cond, ...)                                                                           \
    do {                                                                                           \
        if (!(cond)) {                                                                             \
            failures++;                                                                            \
            printf("FAIL %s:%d: ", __FILE__, __LINE__);                                            \
            printf(__VA_ARGS__);                                                                   \
            printf("\n");                                                                          \
        }                                                                                          \
    } while (0)

/* The Landau-Zener formula. */
static double formula(const ZenerSpec *spec)
{
    return exp(-2.0 * PI * spec->gap * spec->gap / spec->rate);
}

/* One sweep whose ends are REACH gaps apart. */
static double sweep(const ZenerSpec *spec) { return zener_sweep(spec, REACH * spec->gap, STEPS); }

static void test_jump_probability_follows_the_formula(void)
{
    const ZenerSpec cases[] = {{1.0, 1.0},  {1.0, 2.0},   {1.0, 5.0}, {1.0, 10.0},
                               {1.0, 20.0}, {1.0, 100.0}, {0.5, 3.0}, {2.0, 3.0}};
    int compared = 0;
    for (int i = 0; i < 8; i++) {
        double got = sweep(&cases[i]), want = formula(&cases[i]);
        CHECK(fabs(got - want) <= 1e-4, "gap %g, rate %g: jump probability %g, formula %g",
              cases[i].gap, cases[i].rate, got, want);
        compared++;
    }
    CHECK(compared >= 8, "only %d sweeps compared", compared);
}

static void test_only_the_ratio_matters(void)
{
    const ZenerSpec base = {1.0, 3.0}, doubled = {2.0, 12.0}, halved = {0.5, 0.75};
    double p = sweep(&base);
    CHECK(p > 0.1 && p < 0.2, "gap 1, rate 3: jump probability %g, not near exp(-2 pi / 3)", p);
    CHECK(fabs(sweep(&doubled) - p) <= 1e-6, "gap 2, rate 12: %g, not %g", sweep(&doubled), p);
    CHECK(fabs(sweep(&halved) - p) <= 1e-6, "gap 0.5, rate 0.75: %g, not %g", sweep(&halved), p);
}

/* The weight on the uncoupled state `which` after a whole sweep; NaN on failure. */
static double kept(const ZenerSpec *spec, int which)
{
    ZenerState s;
    double end = REACH * spec->gap / spec->rate;
    if (zener_lower(spec, -end, &s) != 0 ||
        zener_advance(spec, (ZenerSpan){-end, end, STEPS}, &s) != 0) {
        return NAN;
    }
    return s.re[which] * s.re[which] + s.im[which] * s.im[which];
}

static void test_slow_follows_fast_jumps(void)
{
    const ZenerSpec slow = {1.0, 0.2}, fast = {1.0, 1000.0};
    /* Before the crossing the lower level is the uncoupled state 0, after it state 1. */
    CHECK(sweep(&slow) < 1e-6, "slow sweep jumps with probability %g", sweep(&slow));
    CHECK(kept(&slow, 1) > 0.999, "slow sweep ends in state 1 with weight %g only", kept(&slow, 1));
    CHECK(sweep(&fast) > 0.99, "fast sweep jumps with probability %g only", sweep(&fast));
    CHECK(kept(&fast, 0) > 0.99, "fast sweep keeps state 0 with weight %g only", kept(&fast, 0));
}

static void test_norm_is_kept(void)
{
    const double rates[] = {0.2, 2.0, 20.0, 1000.0};
    int compared = 0;
    for (int i = 0; i < 4; i++) {
        const ZenerSpec spec = {1.0, rates[i]};
        ZenerState s;
        double end = REACH / rates[i];
        CHECK(zener_lower(&spec, -end, &s) == 0, "valid start refused");
        CHECK(fabs(zener_norm(&s) - 1.0) <= 1e-12, "rate %g: start not normalised", rates[i]);
        CHECK(zener_advance(&spec, (ZenerSpan){-end, end, STEPS}, &s) == 0, "valid sweep refused");
        CHECK(fabs(zener_norm(&s) - 1.0) <= 1e-12, "rate %g: norm off by %g", rates[i],
              zener_norm(&s) - 1.0);
        compared++;
    }
    CHECK(compared >= 4, "only %d sweeps compared", compared);
}

static void test_levels_are_stationary(void)
{
    const ZenerSpec frozen = {1.0, 1e-6};
    ZenerState s;
    CHECK(zener_lower(&frozen, 0.0, &s) == 0, "valid start refused");
    int compared = 0;
    for (int k = 1; k <= 5; k++) {
        CHECK(zener_advance(&frozen, (ZenerSpan){10.0 * (k - 1), 10.0 * k, 1000}, &s) == 0,
              "valid advance refused");
        double up = zener_upper(&frozen, 10.0 * k, &s);
        double on0 = s.re[0] * s.re[0] + s.im[0] * s.im[0];
        CHECK(up >= 0.0 && up <= 1e-9, "t = %d: weight %g on the upper level", 10 * k, up);
        CHECK(fabs(on0 - 0.5) <= 1e-4, "t = %d: weight %g on state 0, not one half", 10 * k, on0);
        compared++;
    }
    CHECK(compared >= 5, "only %d times compared", compared);
}

static void test_rejects_bad_input(void)
{
    const ZenerSpec good = {1.0, 1.0}, flat = {0.0, 1.0}, still = {1.0, 0.0};
    ZenerState s;
    CHECK(zener_lower(&flat, 0.0, &s) == -1, "zero gap accepted");
    CHECK(zener_lower(&still, 0.0, &s) == -1, "zero rate accepted");
    CHECK(zener_lower(&good, 0.0, &s) == 0, "valid start refused");
    CHECK(zener_advance(&good, (ZenerSpan){0.0, 1.0, 0}, &s) == -1, "zero steps accepted");
    CHECK(zener_advance(&flat, (ZenerSpan){0.0, 1.0, 10}, &s) == -1, "zero gap accepted");
    CHECK(isnan(zener_sweep(&good, 0.0, 100)), "zero reach accepted");
    CHECK(isnan(zener_sweep(&good, 10.0, 0)), "zero steps accepted");
    CHECK(isnan(zener_sweep(&still, 10.0, 100)), "zero rate accepted");
    CHECK(isnan(zener_upper(&flat, 0.0, &s)), "zero gap accepted");
}

int main(void)
{
    test_jump_probability_follows_the_formula();
    test_only_the_ratio_matters();
    test_slow_follows_fast_jumps();
    test_norm_is_kept();
    test_levels_are_stationary();
    test_rejects_bad_input();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("zener: all tests passed\n");
    return 0;
}
