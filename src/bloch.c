#include "bloch.h"

#include <math.h>

/* Interface only: every call reports failure until the model is written. */

int bloch_init(BlochChain *chain, const BlochSpec *spec, BlochPacket packet)
{
    (void)chain;
    (void)spec;
    (void)packet;
    return -2;
}

int bloch_step(BlochChain *chain, double dt)
{
    (void)chain;
    (void)dt;
    return -2;
}

double bloch_position(const BlochChain *chain)
{
    (void)chain;
    return NAN;
}

double bloch_norm(const BlochChain *chain)
{
    (void)chain;
    return NAN;
}

double bloch_return(const BlochChain *chain)
{
    (void)chain;
    return NAN;
}
