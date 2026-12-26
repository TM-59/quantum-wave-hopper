/* The finite square well (handbook S36): the bound states of the grid Hamiltonian by
 * Sturm-sequence bisection. */
#include "well.h"

#include <math.h>

static int valid(Grid g, WellSpec w)
{
    return g.n >= 3 && g.dx > 0.0 && w.depth > 0.0 && w.half_width > 0.0;
}

/* Eigenvalues below e: the negative pivots of the LDL^T factorisation of H - e. */
static int count_below(Grid g, WellSpec w, double e)
{
    const double diag = 1.0 / (g.dx * g.dx), off2 = 0.25 / (g.dx * g.dx * g.dx * g.dx);
    int count = 0;
    double q = 1.0;
    for (int j = 0; j < g.n; j++) {
        double x = g.x0 + j * g.dx;
        double a = diag + (fabs(x) < w.half_width ? -w.depth : 0.0) - e;
        q = j == 0 ? a : a - off2 / q;
        if (q == 0.0) {
            q = -1e-300; /* a pivot of exactly zero: step past it on the negative side */
        }
        count += q < 0.0;
    }
    return count;
}

int well_count(Grid grid, WellSpec well)
{
    if (!valid(grid, well)) {
        return -1;
    }
    return count_below(grid, well, 0.0);
}

int well_levels(Grid grid, WellSpec well, LevelsOut out)
{
    if (!valid(grid, well) || out.count < 1 || out.count > grid.n) {
        return -1;
    }
    /* Gershgorin: every eigenvalue lies in [-depth, 2/dx^2]. */
    double bottom = -well.depth, top = 2.0 / (grid.dx * grid.dx);
    for (int k = 0; k < out.count; k++) {
        double lo = bottom, hi = top;
        while (hi - lo > 1e-12 * fmax(fabs(lo), fabs(hi))) {
            double mid = 0.5 * (lo + hi);
            if (count_below(grid, well, mid) > k) {
                hi = mid;
            } else {
                lo = mid;
            }
        }
        out.energy[k] = 0.5 * (lo + hi);
    }
    return 0;
}
