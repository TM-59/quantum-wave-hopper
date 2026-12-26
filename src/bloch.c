#include "bloch.h"

#include <math.h>
#include <string.h>

#define PI 3.14159265358979323846

int bloch_init(BlochChain *chain, const BlochSpec *spec, BlochPacket packet)
{
    if (spec->sites < 32 || spec->sites > BLOCH_SITES || !(spec->hop > 0.0) ||
        !isfinite(spec->hop) || !(spec->force >= 0.0) || !isfinite(spec->force) ||
        !(packet.width > 0.0) || !isfinite(packet.width) || !(fabs(packet.wavenumber) <= PI)) {
        return -1;
    }
    memset(chain, 0, sizeof *chain);
    chain->spec = *spec;
    double centre = 0.5 * (spec->sites - 1), total = 0.0;
    for (int n = 0; n < spec->sites; n++) {
        double d = n - centre;
        chain->psi[n] =
            exp(-d * d / (4.0 * packet.width * packet.width)) * cexp(I * packet.wavenumber * d);
        total += creal(chain->psi[n]) * creal(chain->psi[n]) +
                 cimag(chain->psi[n]) * cimag(chain->psi[n]);
    }
    for (int n = 0; n < spec->sites; n++) {
        chain->psi[n] /= sqrt(total);
        chain->start[n] = chain->psi[n];
    }
    return 0;
}

/* (1 + i dt H / 2) psi_new = (1 - i dt H / 2) psi_old; H is tridiagonal, so the left side is
 * solved by forward elimination and back substitution. */
int bloch_step(BlochChain *chain, double dt)
{
    int sites = chain->spec.sites;
    if (!(dt > 0.0) || !isfinite(dt) || sites < 32 || sites > BLOCH_SITES) {
        return -1;
    }
    double centre = 0.5 * (sites - 1), hop = chain->spec.hop, force = chain->spec.force;
    double complex off = -0.5 * I * dt * hop; /* off-diagonal of 1 + i dt H / 2 */
    double complex ratio[BLOCH_SITES], rhs[BLOCH_SITES];
    for (int n = 0; n < sites; n++) {
        double energy = -force * (n - centre);
        double complex left = n > 0 ? chain->psi[n - 1] : 0.0;
        double complex right = n < sites - 1 ? chain->psi[n + 1] : 0.0;
        double complex value = (1.0 - 0.5 * I * dt * energy) * chain->psi[n] - off * (left + right);
        double complex diag = 1.0 + 0.5 * I * dt * energy;
        if (n > 0) {
            diag -= off * ratio[n - 1];
            value -= off * rhs[n - 1];
        }
        ratio[n] = off / diag;
        rhs[n] = value / diag;
    }
    chain->psi[sites - 1] = rhs[sites - 1];
    for (int n = sites - 2; n >= 0; n--) {
        chain->psi[n] = rhs[n] - ratio[n] * chain->psi[n + 1];
    }
    chain->time += dt;
    return 0;
}

static double weight(double complex z) { return creal(z) * creal(z) + cimag(z) * cimag(z); }

double bloch_position(const BlochChain *chain)
{
    double centre = 0.5 * (chain->spec.sites - 1), sum = 0.0;
    for (int n = 0; n < chain->spec.sites; n++) {
        sum += (n - centre) * weight(chain->psi[n]);
    }
    return sum;
}

double bloch_norm(const BlochChain *chain)
{
    double sum = 0.0;
    for (int n = 0; n < chain->spec.sites; n++) {
        sum += weight(chain->psi[n]);
    }
    return sum;
}

double bloch_return(const BlochChain *chain)
{
    double complex sum = 0.0;
    for (int n = 0; n < chain->spec.sites; n++) {
        sum += conj(chain->start[n]) * chain->psi[n];
    }
    return weight(sum);
}
