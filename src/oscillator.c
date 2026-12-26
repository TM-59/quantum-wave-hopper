/* The harmonic oscillator (handbook S35): the levels of the grid Hamiltonian by Sturm-sequence
 * bisection, and the coherent state prepared for the Crank-Nicolson step of wave.c. */
#include "oscillator.h"

#include <complex.h>
#include <math.h>

/* Number of eigenvalues of the tridiagonal grid Hamiltonian (diagonal 1/dx^2 + V_j, off-diagonal
 * -1/(2 dx^2)) below e: the sign changes of the Sturm sequence, counted through the pivots of
 * the LDL^T factorisation of H - e. */
static int count_below(Grid g, double omega, double e)
{
    const double diag = 1.0 / (g.dx * g.dx), off2 = 0.25 / (g.dx * g.dx * g.dx * g.dx);
    int count = 0;
    double q = 1.0;
    for (int j = 0; j < g.n; j++) {
        double x = g.x0 + j * g.dx;
        double a = diag + 0.5 * omega * omega * x * x - e;
        q = j == 0 ? a : a - off2 / q;
        if (q == 0.0) {
            q = -1e-300; /* a pivot of exactly zero: step past it on the negative side */
        }
        count += q < 0.0;
    }
    return count;
}

int oscillator_levels(Grid grid, double omega, LevelsOut out)
{
    int count = out.count;
    double *levels = out.energy;
    if (grid.n < 3 || !(grid.dx > 0.0) || count < 1 || count > grid.n) {
        return -1;
    }
    /* Gershgorin: every eigenvalue lies in [0, 2/dx^2 + max V]. */
    double xmax = fmax(fabs(grid.x0), fabs(grid.x0 + (grid.n - 1) * grid.dx));
    double top = 2.0 / (grid.dx * grid.dx) + 0.5 * omega * omega * xmax * xmax;
    for (int k = 0; k < count; k++) {
        double lo = 0.0, hi = top;
        while (hi - lo > 1e-12 * hi) {
            double mid = 0.5 * (lo + hi);
            if (count_below(grid, omega, mid) > k) {
                hi = mid;
            } else {
                lo = mid;
            }
        }
        levels[k] = 0.5 * (lo + hi);
    }
    return 0;
}

void oscillator_set_well(Wave *w, double omega)
{
    for (int j = 0; j < w->n; j++) {
        double x = wave_x(w, j);
        w->v[j] = 0.5 * omega * omega * x * x;
    }
}

void oscillator_coherent(Wave *w, double omega, double x0, double p0)
{
    wave_gaussian(w, (Packet){x0, sqrt(0.5 / omega), p0});
}

void oscillator_kick(Wave *w, double dp)
{
    for (int j = 0; j < w->n; j++) {
        w->psi[j] *= cexp(I * dp * wave_x(w, j));
    }
}
