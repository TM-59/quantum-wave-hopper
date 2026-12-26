/* Bloch oscillations (handbook S38): src/bloch.c, a packet on a chain of sites under a constant
 * force, against the Bloch period 2 pi / force and the swing 4 hop / force. Every comparison is
 * written so that NaN fails, and each check counts the comparisons it made so a loop that
 * silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#include "../src/bloch.h"

#define PI 3.14159265358979323846
#define SITES 400
#define WIDTH 6.0
#define DT 0.01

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

/* True when got is within the relative tolerance tol of want; false for NaN. */
static int near(double got, double want, double tol)
{
    return fabs(got - want) <= tol * fabs(want);
}

/* What one run of 1.2 Bloch periods shows. */
typedef struct {
    double period;   /* time of the first return to the initial state */
    double returned; /* probability of being in the initial state then */
    double farthest; /* largest mean position on the way */
    double halfway;  /* probability of being in the initial state half a period in */
    double back;     /* mean position after one period */
    double norm;     /* largest departure of the total probability from 1 */
} Swing;

static Swing swing(double hop, double force)
{
    Swing out = {NAN, NAN, NAN, NAN, NAN, NAN};
    BlochChain *chain = malloc(sizeof *chain);
    const BlochSpec spec = {SITES, hop, force};
    if (!chain || bloch_init(chain, &spec, (BlochPacket){WIDTH, 0.0}) != 0) {
        free(chain);
        return out;
    }
    double period = 2.0 * PI / force, before = 0.0, last = 0.0, best = 0.0;
    int steps = (int)(1.2 * period / DT), half = (int)(0.5 * period / DT);
    int whole = (int)lround(period / DT);
    out.farthest = 0.0;
    out.norm = 0.0;
    for (int n = 1; n <= steps; n++) {
        if (bloch_step(chain, DT) != 0) {
            free(chain);
            out.period = NAN;
            return out;
        }
        double now = bloch_return(chain);
        out.farthest = fmax(out.farthest, bloch_position(chain));
        out.norm = fmax(out.norm, fabs(bloch_norm(chain) - 1.0));
        if (n == half) {
            out.halfway = now;
        }
        if (n == whole) {
            out.back = bloch_position(chain);
        }
        /* A peak of the return probability after 0.8 periods: the parabola through it. */
        if (n > (int)(0.8 * period / DT) && last > before && last > now && last > best) {
            best = last;
            out.returned = last;
            out.period = chain->time - DT + 0.5 * DT * (before - now) / (before - 2.0 * last + now);
        }
        before = last;
        last = now;
    }
    free(chain);
    return out;
}

static const double HOPS[] = {1.0, 2.0}, FORCES[] = {0.1, 0.2, 0.4};

static void test_period_is_h_over_force(void)
{
    int compared = 0;
    double periods[3] = {NAN, NAN, NAN};
    for (int h = 0; h < 2; h++) {
        for (int i = 0; i < 3; i++) {
            Swing s = swing(HOPS[h], FORCES[i]);
            CHECK(near(s.period, 2.0 * PI / FORCES[i], 0.002),
                  "hop %g, force %g: period %g, not 2 pi / force = %g", HOPS[h], FORCES[i],
                  s.period, 2.0 * PI / FORCES[i]);
            CHECK(s.returned > 0.999, "hop %g, force %g: back in the initial state with %g only",
                  HOPS[h], FORCES[i], s.returned);
            if (h == 0) {
                periods[i] = s.period;
            }
            compared++;
        }
    }
    CHECK(compared >= 6, "only %d cases compared", compared);
    CHECK(near(periods[0], 2.0 * periods[1], 0.002), "halving the force: period %g, was %g",
          periods[0], periods[1]);
    CHECK(near(periods[1], 2.0 * periods[2], 0.002), "halving the force: period %g, was %g",
          periods[1], periods[2]);
}

static void test_swing_is_four_hops_over_force(void)
{
    int compared = 0;
    for (int h = 0; h < 2; h++) {
        for (int i = 0; i < 3; i++) {
            Swing s = swing(HOPS[h], FORCES[i]);
            double want = 4.0 * HOPS[h] / FORCES[i] * exp(-1.0 / (8.0 * WIDTH * WIDTH));
            CHECK(near(s.farthest, want, 1e-3), "hop %g, force %g: swing %g, not %g", HOPS[h],
                  FORCES[i], s.farthest, want);
            CHECK(s.halfway >= 0.0 && s.halfway < 1e-3,
                  "hop %g, force %g: half a period in, still in the initial state with %g", HOPS[h],
                  FORCES[i], s.halfway);
            CHECK(fabs(s.back) <= 0.02, "hop %g, force %g: %g sites from the start after a period",
                  HOPS[h], FORCES[i], s.back);
            compared++;
        }
    }
    CHECK(compared >= 6, "only %d cases compared", compared);
}

static void test_without_force_it_runs_away(void)
{
    BlochChain *chain = malloc(sizeof *chain);
    const BlochSpec spec = {SITES, 1.0, 0.0};
    CHECK(chain != NULL && bloch_init(chain, &spec, (BlochPacket){WIDTH, 0.5 * PI}) == 0,
          "valid chain refused");
    if (!chain || chain->spec.sites != SITES) {
        free(chain);
        return;
    }
    for (int n = 0; n < 2000; n++) {
        CHECK(bloch_step(chain, DT) == 0, "valid step refused");
    }
    double want = 2.0 * exp(-1.0 / (8.0 * WIDTH * WIDTH)) * chain->time;
    CHECK(near(bloch_position(chain), want, 1e-3), "free packet at %g, not %g",
          bloch_position(chain), want);
    CHECK(bloch_return(chain) < 1e-3, "free packet still in its initial state with %g",
          bloch_return(chain));
    free(chain);
}

static void test_norm_is_kept(void)
{
    int compared = 0;
    for (int i = 0; i < 3; i++) {
        Swing s = swing(1.0, FORCES[i]);
        CHECK(s.norm <= 1e-10, "force %g: total probability off by %g", FORCES[i], s.norm);
        compared++;
    }
    CHECK(compared >= 3, "only %d cases compared", compared);
}

static void test_rejects_bad_input(void)
{
    BlochChain *chain = malloc(sizeof *chain);
    CHECK(chain != NULL, "no memory");
    if (!chain) {
        return;
    }
    const BlochSpec good = {64, 1.0, 0.2};
    const BlochPacket packet = {4.0, 0.0};
    BlochSpec tiny = good, huge = good, stuck = good, backwards = good;
    tiny.sites = 8;
    huge.sites = BLOCH_SITES + 1;
    stuck.hop = 0.0;
    backwards.force = -0.1;
    CHECK(bloch_init(chain, &tiny, packet) == -1, "eight sites accepted");
    CHECK(bloch_init(chain, &huge, packet) == -1, "too many sites accepted");
    CHECK(bloch_init(chain, &stuck, packet) == -1, "zero hop accepted");
    CHECK(bloch_init(chain, &backwards, packet) == -1, "negative force accepted");
    CHECK(bloch_init(chain, &good, (BlochPacket){0.0, 0.0}) == -1, "zero width accepted");
    CHECK(bloch_init(chain, &good, (BlochPacket){4.0, 4.0}) == -1, "wavenumber 4 accepted");
    CHECK(bloch_init(chain, &good, packet) == 0, "valid chain refused");
    CHECK(bloch_step(chain, 0.0) == -1, "zero time step accepted");
    CHECK(bloch_step(chain, -0.01) == -1, "negative time step accepted");
    free(chain);
}

int main(void)
{
    test_period_is_h_over_force();
    test_swing_is_four_hops_over_force();
    test_without_force_it_runs_away();
    test_norm_is_kept();
    test_rejects_bad_input();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("bloch: all tests passed\n");
    return 0;
}
