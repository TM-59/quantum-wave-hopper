/* The finite square well (handbook S36): src/well.c against the roots of the even and odd
 * transcendental equations. Every comparison is written so that NaN fails, and each check counts
 * the comparisons it made so a loop that silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/well.h"

#define PI 3.14159265358979323846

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

/* The k-th root (k = 0, 1, 2, ...) of z tan z = sqrt(z0^2 - z^2) (even k) or
 * -z cot z = sqrt(z0^2 - z^2) (odd k), by bisection on its own branch; NaN if there is none. */
static double root(int k, double z0)
{
    double lo = k * PI / 2.0, hi = fmin((k + 1) * PI / 2.0, z0);
    if (!(lo < z0)) {
        return NAN;
    }
    for (int it = 0; it < 200; it++) {
        double z = 0.5 * (lo + hi);
        double side = sqrt(z0 * z0 - z * z);
        double f = k % 2 == 0 ? z * tan(z) - side : -z / tan(z) - side;
        if (f > 0.0) {
            hi = z;
        } else {
            lo = z;
        }
    }
    return 0.5 * (lo + hi);
}

static const Grid GRID = {4001, -10.0 + 0.0025, 0.005, 0.0};

static void test_levels_are_the_roots(void)
{
    const double depths[] = {10.0, 30.0};
    int compared = 0;
    for (int d = 0; d < 2; d++) {
        WellSpec w = {depths[d], 1.0};
        double z0 = w.half_width * sqrt(2.0 * w.depth), levels[8] = {0};
        int states = (int)ceil(2.0 * z0 / PI);
        CHECK(well_levels(GRID, w, (LevelsOut){states, levels}) == 0, "valid well refused");
        for (int k = 0; k < states; k++) {
            double z = root(k, z0);
            double want = z * z / (2.0 * w.half_width * w.half_width) - w.depth;
            CHECK(near(levels[k], want, w.depth, 1e-3), "V0 %g, state %d: E = %.8g, root %.8g",
                  w.depth, k, levels[k], want);
            compared++;
        }
    }
    CHECK(compared >= 8, "compared %d states, need at least 8", compared);
}

static void test_number_of_states(void)
{
    const double depths[] = {0.5, 2.0, 8.0, 10.0, 30.0, 60.0};
    int compared = 0;
    for (int d = 0; d < 6; d++) {
        WellSpec w = {depths[d], 1.0};
        int want = (int)ceil(2.0 * sqrt(2.0 * w.depth) / PI);
        int got = well_count(GRID, w);
        CHECK(got == want, "V0 %g: %d bound states on the grid, theory %d", depths[d], got, want);
        compared++;
    }
    CHECK(compared >= 6, "compared %d depths, need at least 6", compared);
}

static void test_rejects_bad_well(void)
{
    double levels[1];
    CHECK(well_count(GRID, (WellSpec){0.0, 1.0}) == -1, "zero depth accepted");
    CHECK(well_levels(GRID, (WellSpec){10.0, 0.0}, (LevelsOut){1, levels}) == -1,
          "zero width accepted");
    CHECK(well_count((Grid){2, 0.0, 0.1, 0.0}, (WellSpec){10.0, 1.0}) == -1, "2 points accepted");
}

int main(void)
{
    test_levels_are_the_roots();
    test_number_of_states();
    test_rejects_bad_well();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("well: all tests passed\n");
    return 0;
}
