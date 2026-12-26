/* The harmonic oscillator (handbook S35): src/oscillator.c against E_n = omega (n + 1/2) and the
 * coherent state against the classical orbit. Every comparison is written so that NaN fails, and
 * each check counts the comparisons it made so a loop that silently runs zero times fails too. */
#include <complex.h>
#include <math.h>
#include <stdio.h>

#include "../src/oscillator.h"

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

/* True when |got - want| <= tol * scale; false for NaN. */
static int near(double got, double want, double scale, double tol)
{
    return fabs(got - want) <= tol * fabs(scale);
}

static void test_levels_are_equally_spaced(void)
{
    const double omegas[] = {1.0, 2.0};
    Grid grid = {1001, -10.0, 0.02, 0.0};
    int compared = 0;
    for (int k = 0; k < 2; k++) {
        double levels[10] = {0};
        CHECK(oscillator_levels(grid, omegas[k], (LevelsOut){10, levels}) == 0,
              "valid grid refused");
        for (int n = 0; n < 10; n++) {
            double want = omegas[k] * (n + 0.5);
            CHECK(near(levels[n], want, want, 0.001), "omega %g, n %d: E = %.8g, theory %g",
                  omegas[k], n, levels[n], want);
            compared++;
        }
    }
    CHECK(compared >= 20, "compared %d levels, need at least 20", compared);
}

static int follow(double x0, double p0)
{
    const double omega = 1.0, period = 2.0 * 3.14159265358979323846 / omega;
    Wave w;
    if (wave_init(&w, (Grid){1921, -12.0, 0.0125, 0.002}) != 0) {
        CHECK(0, "wave_init failed");
        return 0;
    }
    oscillator_set_well(&w, omega);
    oscillator_coherent(&w, omega, x0, p0);
    double amplitude = hypot(x0, p0 / omega);
    int samples = 0;
    for (int step = 0; step * w.dt <= 2.0 * period + 1e-9; step++) {
        if (step % 250 == 0) {
            double t = step * w.dt;
            double want = x0 * cos(omega * t) + p0 / omega * sin(omega * t);
            double x = wave_mean_x(&w), var = wave_variance_x(&w);
            CHECK(near(x, want, amplitude, 0.01), "x0 %g p0 %g t %g: <x> = %g, classical %g", x0,
                  p0, t, x, want);
            CHECK(near(var, 0.5 / omega, 0.5 / omega, 0.01), "x0 %g p0 %g t %g: variance %g", x0,
                  p0, t, var);
            samples++;
        }
        wave_step(&w);
    }
    wave_free(&w);
    return samples;
}

static void test_coherent_state_follows_the_classical_orbit(void)
{
    int samples = follow(3.0, 0.0) + follow(0.0, 2.0);
    CHECK(samples >= 50, "compared %d samples, need at least 50", samples);
}

static void test_kick_makes_the_moving_coherent_state(void)
{
    Wave a, b;
    Grid g = {1921, -12.0, 0.0125, 0.002};
    if (wave_init(&a, g) != 0 || wave_init(&b, g) != 0) {
        CHECK(0, "wave_init failed");
        return;
    }
    oscillator_coherent(&a, 1.0, 3.0, 0.0);
    oscillator_kick(&a, 2.0);
    oscillator_coherent(&b, 1.0, 3.0, 2.0);
    double complex overlap = 0.0;
    for (int j = 0; j < g.n; j++) {
        overlap += conj(a.psi[j]) * b.psi[j] * g.dx;
    }
    CHECK(near(cabs(overlap), 1.0, 1.0, 1e-12), "|<kicked|coherent(3, 2)>| = %.15g", cabs(overlap));
    wave_free(&a);
    wave_free(&b);
}

static void test_rejects_bad_grid(void)
{
    double levels[4];
    CHECK(oscillator_levels((Grid){2, -1.0, 1.0, 0.0}, 1.0, (LevelsOut){1, levels}) == -1,
          "2 points accepted");
    CHECK(oscillator_levels((Grid){100, -1.0, 0.0, 0.0}, 1.0, (LevelsOut){1, levels}) == -1,
          "zero spacing accepted");
}

int main(void)
{
    test_levels_are_equally_spaced();
    test_coherent_state_follows_the_classical_orbit();
    test_kick_makes_the_moving_coherent_state();
    test_rejects_bad_grid();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("oscillator: all tests passed\n");
    return 0;
}
