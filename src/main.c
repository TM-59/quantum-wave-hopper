#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <termios.h>
#include <time.h>
#include <unistd.h>

#include "bloch.h"
#include "gif.h"
#include "oscillator.h"
#include "render.h"
#include "slits.h"
#include "svg.h"
#include "wave.h"
#include "well.h"
#include "zener.h"

#define GRID 3900
#define DX 0.1
#define SIGMA 10.0
#define K0 1.0
#define START (-100.0)

/* Density snapshots of a packet hitting a barrier, plus T(k0) from simulation vs theory. */
static int headless(const char *dir)
{
    char path[512];
    Wave w;
    if (wave_init(&w, (Grid){.n = 4000, .x0 = -200.0, .dx = DX, .dt = 0.05})) {
        return 1;
    }
    wave_gaussian(&w, (Packet){.center = START, .sigma = SIGMA, .k0 = K0});
    wave_set_barrier(&w, 0.0, 2.0, 0.6);
    enum { M = 800 };
    static float x[M], d0[M], d1[M], d2[M];
    int stride = w.n / M;
    for (int snap = 0; snap < 3; snap++) {
        float *d = snap == 0 ? d0 : snap == 1 ? d1 : d2;
        for (int j = 0; j < M; j++) {
            double p = creal(w.psi[(size_t)j * stride] * conj(w.psi[(size_t)j * stride]));
            d[j] = (float)p;
            x[j] = (float)wave_x(&w, j * stride);
        }
        for (int k = 0; k < 1800 && snap < 2; k++) {
            wave_step(&w);
        }
    }
    (void)snprintf(path, sizeof path, "%s/density.svg", dir);
    Series sd[] = {{"t = 0", d0, "#1f77b4"}, {"t = 90", d1, "#ff7f0e"}, {"t = 180", d2, "#2ca02c"}};
    if (svg_plot(path, &(Chart){"Wave packet hitting a barrier (V = 0.6, width 2)", "x", "|psi|^2"},
                 x, M, sd, 3)) {
        return 1;
    }
    wave_free(&w);

    enum { K = 11 };
    static float ks[K], tn[K], tt[K];
    (void)snprintf(path, sizeof path, "%s/run.csv", dir);
    FILE *csv = fopen(path, "w");
    if (!csv) {
        return 1;
    }
    (void)fprintf(csv, "k0,T_numeric,T_theory\n");
    for (int i = 0; i < K; i++) {
        double k0 = 0.6 + 0.1 * i;
        ks[i] = (float)k0;
        tn[i] = (float)simulate_transmission((Launch){.k0 = k0, .sigma = SIGMA},
                                             (Barrier){.height = 0.6, .width = 2.0});
        tt[i] = (float)packet_transmission((Launch){.k0 = k0, .sigma = SIGMA},
                                           (Barrier){.height = 0.6, .width = 2.0});
        (void)fprintf(csv, "%.2f,%.5f,%.5f\n", k0, tn[i], tt[i]);
    }
    if (fclose(csv) != 0) {
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/transmission.svg", dir);
    Series st[] = {{"simulation", tn, "#d62728"}, {"theory (packet-averaged)", tt, "#1f77b4"}};
    if (svg_plot(path, &(Chart){"Barrier transmission vs wavenumber", "k0", "T"}, ks, K, st, 2)) {
        return 1;
    }
    printf("T(k0=1.0): numeric %.4f, theory %.4f\n", tn[4], tt[4]);
    return 0;
}

/* Two barriers (height 1, width 1, gap 4): T(E) by transfer matrices and averaged over packets,
 * plus simulated packets at nine energies (resonance.csv). */
static int resonance(const char *dir)
{
    char path[512];
    enum { N = 391 };
    static float e[N], tp[N], t20[N], t10[N];
    for (int i = 0; i < N; i++) {
        double en = 0.02 + 0.002 * i, k = sqrt(2.0 * en);
        e[i] = (float)en;
        tp[i] = (float)double_barrier_transmission(
            k, (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0});
        t20[i] = (float)double_packet_transmission(
            (Launch){.k0 = k, .sigma = 20.0},
            (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0});
        t10[i] = (float)double_packet_transmission(
            (Launch){.k0 = k, .sigma = 10.0},
            (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0});
    }
    (void)snprintf(path, sizeof path, "%s/resonance.svg", dir);
    Series s[] = {{"plane wave", tp, "#1f77b4"},
                  {"packet sigma 20", t20, "#d62728"},
                  {"packet sigma 10", t10, "#2ca02c"}};
    if (svg_plot(
            path,
            &(Chart){"Two barriers (V = 1, width 1, gap 4): resonant tunnelling", "energy E", "T"},
            e, N, s, 3)) {
        return 1;
    }
    double e1, g1, e2, g2;
    if (double_barrier_resonance((DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0},
                                 (Span){.from = 0.01, .to = 1.0},
                                 (ResonanceOut){.energy = &e1, .fwhm = &g1}) ||
        double_barrier_resonance((DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0},
                                 (Span){.from = e1 + 3.0 * g1, .to = 1.0},
                                 (ResonanceOut){.energy = &e2, .fwhm = &g2})) {
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/resonance.csv", dir);
    FILE *csv = fopen(path, "w");
    if (!csv) {
        return 1;
    }
    (void)fprintf(csv, "E,T_plane,T_packet_sigma10,T_simulated_sigma10\n");
    double es[9] = {0.08, 0.12, e1, 0.20, 0.30, 0.45, e2, 0.70, 0.80};
    for (int i = 0; i < 9; i++) {
        double k = sqrt(2.0 * es[i]);
        (void)fprintf(
            csv, "%.6f,%.5f,%.5f,%.5f\n", es[i],
            double_barrier_transmission(k,
                                        (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0}),
            double_packet_transmission((Launch){.k0 = k, .sigma = 10.0},
                                       (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0}),
            simulate_double_transmission((Launch){.k0 = k, .sigma = 10.0},
                                         (DoubleBarrier){.height = 1.0, .width = 1.0, .gap = 4.0}));
    }
    if (fclose(csv) != 0) {
        return 1;
    }
    printf("resonances: E1 %.5f (width %.5f, lifetime %.1f), E2 %.5f (width %.5f, lifetime %.2f)\n",
           e1, g1, 1.0 / g1, e2, g2, 1.0 / g2);
    return 0;
}

/* The double slit (M3): the browser's 2D experiment run to the end in three modes; the screen at L
 * = 100 against Fraunhofer (slits.svg, slits.csv) and an animation of the wave with particles
 * landing (slits.gif). */
static int slit_density_index(const unsigned char *px)
{
    if (px[0] == 240 && px[1] == 228 && px[2] == 200) {
        return 1;
    }
    int top = px[0] > px[1] ? px[0] : px[1];
    if (px[2] > top) {
        top = px[2];
    }
    return top < 8 ? 0 : 2 + (top * 14 - 1) / 256;
}

static int slits_gif(const char *path)
{
    enum { W = 256, PANEL = 160, GW = W + PANEL, H = 256 };
    unsigned char pal[GIF_COLOURS][3] = {{8, 10, 24}, {240, 228, 200}};
    for (int c = 2; c < GIF_COLOURS; c++) {
        double f = (c - 1) / 14.0;
        pal[c][0] = (unsigned char)lround(255.0 * fmin(1.0, 1.6 * f * f));
        pal[c][1] = (unsigned char)lround(255.0 * fmin(1.0, 1.2 * f));
        pal[c][2] = (unsigned char)lround(255.0 * fmin(1.0, 0.25 + f));
    }
    static unsigned char px[GW * H];
    static double counts[H];
    Gif *g = gif_open(path, GW, H, pal, 5);
    if (!g) {
        return 1;
    }
    sl_reset(0);
    sl_seed(1);
    double top = 0.0;
    for (int m = 0; m < SL_BINS; m++) {
        top = fmax(top, 1.15 * sl_screen_theory(m));
    }
    for (int frame = 0;; frame++) {
        int done = (int)sl_value(SL_DONE),
            particles = done ? (frame - (int)(sl_value(SL_STEPS) / 15) - 1) * 200 : 0;
        if (particles < 0) {
            particles = 0;
        }
        if (frame % 3 == 0 || done) {
            sl_measure();
        }
        const unsigned char *img = sl_image();
        memset(px, 0, sizeof px);
        for (int r = 0; r < H; r++) {
            for (int c = 0; c < W; c++) {
                px[r * GW + c] =
                    (unsigned char)slit_density_index(img + (size_t)4 * ((size_t)r * W + c));
            }
        }
        for (int r = 0; r < H; r++) {
            px[r * GW + W] = 1;
        }
        /* Right panel: the screen at L = 100, y from +100 (top) to -100. Measured intensity in
         * bright bars, the Fraunhofer curve as a beige dot per row; after the run, particles
         * counted per row. */
        double scale = top;
        memset(counts, 0, sizeof counts);
        for (int n = 0; n < particles; n++) {
            int r = (int)floor((sl_value(SL_SCREEN_HALF) - sl_particle(n)) /
                               (2.0 * sl_value(SL_SCREEN_HALF)) * H);
            if (r >= 0 && r < H) {
                counts[r]++;
            }
        }
        double ctop = 1.0;
        for (int r = 0; r < H; r++) {
            ctop = fmax(ctop, counts[r]);
        }
        for (int r = 0; r < H; r++) {
            int m = (int)((double)(H - 1 - r) / H * SL_BINS);
            int bar = particles
                          ? (int)lround(counts[r] / fmax(ctop, 0.02 * particles) * (PANEL - 12))
                          : (int)lround(sl_screen(m) / scale * (PANEL - 12));
            for (int c = 0; c < bar && c < PANEL - 4; c++) {
                px[r * GW + W + 4 + c] = particles ? 11 : 15;
            }
            int t = (int)lround(sl_screen_theory(m) / scale * (PANEL - 12));
            if (done && t < PANEL - 4) {
                px[r * GW + W + 4 + t] = 1;
            }
        }
        if (gif_frame(g, px, done && particles >= 6000 ? 300 : 0)) {
            return 1;
        }
        if (done && particles >= 6000) {
            break;
        }
        if (!done) {
            sl_step(15);
        }
    }
    return gif_close(g);
}

static int slits(const char *dir)
{
    char path[512];
    static float y[SL_BINS], both[SL_BINS], both_th[SL_BINS], one[SL_BINS], one_th[SL_BINS],
        watched[SL_BINS], watched_th[SL_BINS];
    static double ideal[SL_BINS];
    float *meas[3] = {both, one, watched}, *th[3] = {both_th, one_th, watched_th};
    int modes[3] = {0, 1, 3};
    double vis[3], spacing = 0.0, exact = 0.0;
    for (int i = 0; i < 3; i++) {
        if (sl_reset(modes[i])) {
            return 1;
        }
        while (!sl_value(SL_DONE)) {
            sl_step(50);
        }
        for (int m = 0; m < SL_BINS; m++) {
            y[m] = (float)(-sl_value(SL_SCREEN_HALF) +
                           (m + 0.5) * 2.0 * sl_value(SL_SCREEN_HALF) / SL_BINS);
            meas[i][m] = (float)sl_screen(m);
            th[i][m] = (float)sl_screen_theory(m);
            if (i == 0) {
                ideal[m] = sl_screen_ideal(m);
            }
        }
        vis[i] = sl_value(SL_VISIBILITY);
        if (i == 0) {
            spacing = sl_value(SL_SPACING_MEASURED);
            exact = sl_value(SL_SPACING);
        }
    }
    (void)snprintf(path, sizeof path, "%s/slits.svg", dir);
    Series s[] = {{"two slits (2D solver)", both, "#1f77b4"},
                  {"two slits (Fraunhofer)", both_th, "#888888"},
                  {"one slit (2D solver)", one, "#d62728"},
                  {"watched (2D solver)", watched, "#2ca02c"}};
    if (svg_plot(path,
                 &(Chart){"Double slit (lambda 2.5, d 8.8, a 2.2): intensity on a screen 100 away",
                          "screen position y", "intensity (area 1)"},
                 y, SL_BINS, s, 4)) {
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/slits.csv", dir);
    FILE *csv = fopen(path, "w");
    if (!csv) {
        return 1;
    }
    (void)fprintf(csv,
                  "y,two_slits,two_slits_fraunhofer,two_slits_ideal,one_slit,one_slit_fraunhofer,"
                  "watched,watched_fraunhofer\n");
    for (int m = 0; m < SL_BINS; m++) {
        (void)fprintf(csv, "%.1f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n", y[m], both[m], both_th[m],
                      ideal[m], one[m], one_th[m], watched[m], watched_th[m]);
    }
    if (fclose(csv) != 0) {
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/slits.gif", dir);
    if (slits_gif(path)) {
        return 1;
    }
    printf("double slit: first fringe %.2f (L tan asin(lambda/d) %.2f); visibility two slits %.3f, "
           "one slit %.3f, watched %.3f\n",
           spacing, exact, vis[0], vis[1], vis[2]);
    return 0;
}

static int snapshot(void)
{
    Wave w;
    if (wave_init(&w, (Grid){.n = GRID, .x0 = -195.0, .dx = DX, .dt = 0.05})) {
        return 1;
    }
    wave_gaussian(&w, (Packet){.center = START, .sigma = SIGMA, .k0 = K0});
    wave_set_barrier(&w, 0.0, 2.0, 0.6);
    for (int k = 0; k < 1800; k++) {
        wave_step(&w);
    }
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    int ok = render_frame(&w, 0.05, buf, sizeof buf) != 0;
    if (ok) {
        (void)fputs(buf, stdout);
    }
    wave_free(&w);
    return ok ? 0 : 1;
}

static int gif_colour(char c) { return c == '=' ? 2 : 3; }

/* Scripted run: a wave packet hits the barrier and splits into reflected and transmitted parts. */
static int gif_demo(const char *path)
{
    Wave w;
    if (wave_init(&w, (Grid){.n = GRID, .x0 = -195.0, .dx = DX, .dt = 0.05})) {
        return 1;
    }
    wave_gaussian(&w, (Packet){.center = START, .sigma = SIGMA, .k0 = K0});
    wave_set_barrier(&w, 0.0, 2.0, 0.6);
    unsigned char pal[GIF_COLOURS][3] = {
        {8, 10, 24}, {235, 235, 235}, {255, 205, 60}, {90, 210, 255}};
    const int scale = 3, cw = RENDER_COLS * 6 * scale, ch = RENDER_ROWS * 9 * scale;
    static unsigned char px[RENDER_COLS * 6 * 3 * RENDER_ROWS * 9 * 3];
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    Gif *g = gif_open(path, cw, ch, pal, 6);
    if (!g) {
        return 1;
    }
    enum { STEPS = 3300, EVERY = 33 };
    for (int k = 0; k <= STEPS; k++) {
        if (k % EVERY == 0) {
            render_frame(&w, 0.05, buf, sizeof buf);
            gif_draw_text(px, cw, ch, buf, scale, gif_colour);
            if (gif_frame(g, px, k == STEPS ? 250 : 0)) {
                return 1;
            }
        }
        wave_step(&w);
    }
    double right = wave_prob_right(&w, 0.0);
    wave_free(&w);
    if (gif_close(g)) {
        return 1;
    }
    printf("probability transmitted: %.3f\n", right);
    return 0;
}

static struct termios saved;
static void restore(void)
{
    tcsetattr(STDIN_FILENO, TCSANOW, &saved);
    (void)fputs("\033[?25h", stdout);
}

static void launch(Wave *w, double left, double height)
{
    wave_gaussian(w, (Packet){.center = START, .sigma = SIGMA, .k0 = K0});
    wave_set_barrier(w, left, 2.0, height);
}

static int play(void)
{
    if (!isatty(STDIN_FILENO)) {
        (void)fputs("interactive mode needs a terminal; try --snapshot\n", stderr);
        return 1;
    }
    Wave w;
    if (wave_init(&w, (Grid){.n = GRID, .x0 = -195.0, .dx = DX, .dt = 0.05})) {
        return 1;
    }
    double left = 0.0, height = 0.6;
    launch(&w, left, height);
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);

    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    struct timespec tick = {0, 40 * 1000000L};
    int paused = 0;
    double t = 0.0;
    for (;;) {
        char c;
        int changed = 0;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'p') {
                paused = !paused;
            }
            if (c == 'a') {
                left -= 2.0;
                changed = 1;
            }
            if (c == 'd') {
                left += 2.0;
                changed = 1;
            }
            if (c == 'w') {
                height += 0.1;
                changed = 1;
            }
            if (c == 's') {
                height = fmax(0.0, height - 0.1);
                changed = 1;
            }
            if (c == ' ') {
                launch(&w, left, height);
                t = 0.0;
            }
        }
        if (changed) {
            wave_set_barrier(&w, left, 2.0, height);
        }
        if (!paused) {
            for (int k = 0; k < 8; k++) {
                wave_step(&w);
            }
            t += 8 * w.dt;
        }
        render_frame(&w, 0.05, buf, sizeof buf);
        printf("\033[H%s", buf);
        printf("t %6.1f  barrier V=%.1f at x=%.0f  right of barrier: %5.1f%%  norm %.4f   \n", t,
               height, left, 100.0 * wave_prob_right(&w, left + 2.0), wave_norm(&w));
        puts("space relaunch  a/d move barrier  w/s height  p pause  q quit    goal: let exactly "
             "half through");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

/* The harmonic oscillator (handbook S35): kick a packet in a parabolic well and watch it swing
 * with the classical particle (^) without spreading. Without a terminal it prints the packet
 * started at x = 3 a quarter period later, when it is at the bottom of the well. */
static int oscillator_view(void)
{
    Wave w;
    if (wave_init(&w, (Grid){.n = 1921, .x0 = -12.0, .dx = 0.0125, .dt = 0.002})) {
        return 1;
    }
    oscillator_set_well(&w, 1.0);
    oscillator_coherent(&w, 1.0, 3.0, 0.0);
    double xc = 3.0, pc = 0.0, t = 0.0;
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    int tty = isatty(STDIN_FILENO);
    if (tty) {
        tcgetattr(STDIN_FILENO, &saved);
        struct termios raw = saved;
        raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
        raw.c_cc[VMIN] = 0;
        raw.c_cc[VTIME] = 0;
        tcsetattr(STDIN_FILENO, TCSANOW, &raw);
        if (atexit(restore) != 0) {
            restore();
            wave_free(&w);
            return 1;
        }
        (void)fputs("\033[2J\033[?25l", stdout);
    }
    struct timespec tick = {0, 40 * 1000000L};
    for (;;) {
        char c;
        while (tty && read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                wave_free(&w);
                return 0;
            }
            if (c == 'k' || c == 'j') {
                double dp = c == 'k' ? 1.0 : -1.0;
                oscillator_kick(&w, dp);
                pc += dp;
            }
            if (c == 'r') {
                oscillator_coherent(&w, 1.0, 3.0, 0.0);
                xc = 3.0;
                pc = 0.0;
                t = 0.0;
            }
        }
        for (int k = 0; k < 10; k++) {
            wave_step(&w);
            /* the classical particle: an exact rotation in phase space */
            double ct = cos(w.dt), st = sin(w.dt), x = xc;
            xc = x * ct + pc * st;
            pc = pc * ct - x * st;
        }
        t += 10 * w.dt;
        if (!tty && t < 1.5707963) {
            continue;
        }
        render_frame(&w, 0.6, buf, sizeof buf);
        int per = (w.n + RENDER_COLS - 1) / RENDER_COLS; /* grid points per column, as render.c */
        int col = (int)lround((xc - w.x0) / (w.dx * per));
        printf("%s%s%*s^%s\n", tty ? "\033[H" : "", buf, col < 0 ? 0 : col, "",
               tty ? "\033[K" : "");
        printf("t %6.2f  <x> %6.3f  classical %6.3f  variance %.4f (ground 0.5)%s\n", t,
               wave_mean_x(&w), xc, wave_variance_x(&w), tty ? "\033[K" : "");
        if (!tty) {
            wave_free(&w);
            return 0;
        }
        puts("k / j kick right / left   r start again   q quit   (well V = x^2 / 2)\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define WELL_ROWS 16
#define WELL_COLS 60

/* One frame of the well view: the well (walls |, floor =) and its bound states as lines at
 * their energies, from the grid Hamiltonian; energies run from -depth (bottom) to 0 (top). */
static void well_frame(WellSpec well, const char *eol)
{
    Grid grid = {4001, -10.0 + 0.0025, 0.005, 0.0};
    double levels[16];
    int count = well_count(grid, well);
    if (count < 1) {
        return;
    }
    count = count > 16 ? 16 : count;
    if (well_levels(grid, well, (LevelsOut){count, levels}) != 0) {
        return;
    }
    int left = WELL_COLS / 2 - (int)lround(10.0 * well.half_width);
    int right = WELL_COLS / 2 + (int)lround(10.0 * well.half_width);
    for (int r = 0; r <= WELL_ROWS; r++) {
        double top = -well.depth * r / WELL_ROWS, bottom = -well.depth * (r + 1) / WELL_ROWS;
        int level = -1;
        for (int k = 0; k < count; k++) {
            if (levels[k] <= top && levels[k] > bottom) {
                level = k;
            }
        }
        char line[WELL_COLS + 1];
        for (int c = 0; c < WELL_COLS; c++) {
            char ch = ' ';
            if (r == 0 && (c < left || c > right)) {
                ch = '_';
            } else if (c == left || c == right) {
                ch = '|';
            } else if (r == WELL_ROWS && c > left && c < right) {
                ch = '=';
            } else if (level >= 0 && c > left && c < right) {
                ch = '-';
            }
            line[c] = ch;
        }
        line[WELL_COLS] = '\0';
        if (level >= 0) {
            printf(" %s E%d = %8.4f%s", line, level, levels[level], eol);
        } else {
            printf(" %s%s", line, eol);
        }
    }
    double z0 = well.half_width * sqrt(2.0 * well.depth);
    printf("depth %.1f  half width %.1f  z0 %.3f  bound states %d (ceil(2 z0 / pi) = %d)%s",
           well.depth, well.half_width, z0, well_count(grid, well),
           (int)ceil(2.0 * z0 / 3.14159265358979323846), eol);
}

/* The finite square well (handbook S36): change its depth and width and watch bound states
 * appear. Without a terminal it prints the well of depth 30 and half width 1 once. */
static int well_view(void)
{
    if (!isatty(STDIN_FILENO)) {
        well_frame((WellSpec){30.0, 1.0}, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    int depth = 30, width = 10; /* depth in units, half width in tenths */
    struct timespec tick = {0, 50 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'w' && depth < 80) {
                depth += 2;
            }
            if (c == 's' && depth > 2) {
                depth -= 2;
            }
            if (c == 'a' && width < 25) {
                width++;
            }
            if (c == 'z' && width > 3) {
                width--;
            }
        }
        (void)fputs("\033[H\033[J", stdout);
        well_frame((WellSpec){depth, width / 10.0}, "\033[K\n");
        puts("w/s deeper / shallower  a/z wider / narrower  q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define SWEEP_COLS 61
#define SWEEP_ROWS 13
#define SWEEP_REACH 200.0 /* uncoupled energies at the ends of the sweep, in gaps */
#define SWEEP_SHOWN 12.0  /* and at the ends of the picture */

/* One frame of the sweep view: the two energy levels through the crossing, each drawn in a
 * shade that tells how much of the system is on it at that moment (@ all, . none), then the
 * probability of having jumped beside the Landau-Zener formula. */
static void sweep_frame(ZenerSpec spec, const char *eol)
{
    const char *shade = ".:-=+*#%@";
    char grid[SWEEP_ROWS][SWEEP_COLS + 1];
    for (int r = 0; r < SWEEP_ROWS; r++) {
        memset(grid[r], ' ', SWEEP_COLS);
        grid[r][SWEEP_COLS] = '\0';
    }
    ZenerState s;
    double end = SWEEP_REACH * spec.gap / spec.rate, shown = SWEEP_SHOWN * spec.gap / spec.rate;
    double now = -end, jumped = 0.0;
    if (zener_lower(&spec, now, &s) != 0) {
        return;
    }
    for (int c = 0; c <= SWEEP_COLS; c++) {
        double to = c < SWEEP_COLS ? -shown + 2.0 * shown * c / (SWEEP_COLS - 1) : end;
        if (zener_advance(&spec, (ZenerSpan){now, to, c == 0 || c == SWEEP_COLS ? 40000 : 400},
                          &s) != 0) {
            return;
        }
        now = to;
        jumped = zener_upper(&spec, now, &s);
        if (c < SWEEP_COLS) {
            double level = hypot(0.5 * spec.rate * now, spec.gap) / spec.gap;
            int up = SWEEP_ROWS / 2 - (int)lround(level),
                down = SWEEP_ROWS / 2 + (int)lround(level);
            if (up >= 0 && down < SWEEP_ROWS) {
                grid[up][c] = shade[(int)lround(8.0 * jumped)];
                grid[down][c] = shade[(int)lround(8.0 * (1.0 - jumped))];
            }
        }
    }
    printf("energy%s", eol);
    for (int r = 0; r < SWEEP_ROWS; r++) {
        printf(" %s%s", grid[r], eol);
    }
    printf(" %-30s%31s%s", "before the crossing", "time ->  after", eol);
    printf("gap %.2f   rate %.2f   gap^2 / rate %.3f%s", spec.gap, spec.rate,
           spec.gap * spec.gap / spec.rate, eol);
    printf("jumped to the upper level: %.4f   exp(-2 pi gap^2 / rate) = %.4f%s", jumped,
           exp(-2.0 * 3.14159265358979323846 * spec.gap * spec.gap / spec.rate), eol);
}

/* The Landau-Zener transition (handbook S37): sweep a two-level system through its avoided
 * crossing, slowly or quickly. Without a terminal it prints a slow, a middling and a fast
 * sweep. */
static int sweep_view(void)
{
    if (!isatty(STDIN_FILENO)) {
        sweep_frame((ZenerSpec){1.0, 1.0}, "\n");
        sweep_frame((ZenerSpec){1.0, 8.0}, "\n");
        sweep_frame((ZenerSpec){1.0, 64.0}, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    int pace = 6, gap = 10; /* rate = 2^(pace / 2), gap in tenths */
    struct timespec tick = {0, 50 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'f' && pace < 16) {
                pace++;
            }
            if (c == 's' && pace > -4) {
                pace--;
            }
            if (c == 'w' && gap < 20) {
                gap++;
            }
            if (c == 'n' && gap > 5) {
                gap--;
            }
        }
        (void)fputs("\033[H\033[J", stdout);
        sweep_frame((ZenerSpec){gap / 10.0, pow(2.0, 0.5 * pace)}, "\033[K\n");
        puts("f/s sweep faster / slower  w/n wider / narrower gap  q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define BLOCH_COLS 80
#define BLOCH_ROWS 8
#define BLOCH_LEFT 10 /* sites shown to the left of the start; the swing goes to the right */

/* A packet 6 sites wide at rest on a chain of 400 sites, hopping 1, force in hundredths. */
static int bloch_start(BlochChain *chain, int tilt)
{
    const BlochSpec spec = {400, 1.0, tilt / 100.0};
    return bloch_init(chain, &spec, (BlochPacket){6.0, 0.0});
}

/* One frame of the tilted-chain view: the probability on 80 sites as columns, a mark where the
 * packet started, then the time in Bloch periods, the mean position beside the turning point
 * 4 hop / force, and the probability of being back in the initial state. */
static void bloch_frame(const BlochChain *chain, const char *eol)
{
    int first = chain->spec.sites / 2 - BLOCH_LEFT;
    double top = cabs(chain->start[chain->spec.sites / 2]);
    top *= top;
    for (int r = BLOCH_ROWS; r >= 1; r--) {
        char line[BLOCH_COLS + 1];
        for (int c = 0; c < BLOCH_COLS; c++) {
            double p = cabs(chain->psi[first + c]);
            line[c] = p * p >= top * (r - 0.5) / BLOCH_ROWS ? '#' : ' ';
        }
        line[BLOCH_COLS] = '\0';
        printf(" %s%s", line, eol);
    }
    char mark[BLOCH_COLS + 1];
    memset(mark, '-', BLOCH_COLS);
    mark[BLOCH_COLS] = '\0';
    mark[BLOCH_LEFT] = '^';
    printf(" %s%s", mark, eol);
    double force = chain->spec.force;
    if (force > 0.0) {
        printf("force %.2f ->   t = %.2f Bloch periods (2 pi / force = %.1f)   position %+.2f of "
               "%.1f%s",
               force, chain->time * force / (2.0 * 3.14159265358979323846),
               2.0 * 3.14159265358979323846 / force, bloch_position(chain),
               4.0 * chain->spec.hop / force, eol);
    } else {
        printf("no force   t = %.1f   position %+.2f%s", chain->time, bloch_position(chain), eol);
    }
    printf("probability of being back in the initial state: %.4f%s", bloch_return(chain), eol);
}

/* Bloch oscillations (handbook S38): tilt a chain of sites and watch the packet swing out and
 * come back. Without a terminal it prints the packet at the start, half a Bloch period in and
 * after one period, for force 0.2. */
static int bloch_view(void)
{
    static BlochChain chain;
    int tilt = 20;
    if (bloch_start(&chain, tilt) != 0) {
        return 1;
    }
    if (!isatty(STDIN_FILENO)) {
        bloch_frame(&chain, "\n");
        for (int half = 0; half < 2; half++) {
            for (int n = 0; n < 1571; n++) {
                (void)bloch_step(&chain, 0.01);
            }
            bloch_frame(&chain, "\n");
        }
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    int paused = 0;
    struct timespec tick = {0, 50 * 1000000L};
    for (;;) {
        char c;
        int again = 0;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'p') {
                paused = !paused;
            }
            if (c == 'r') {
                again = 1;
            }
            if (c == 'w' && tilt < 50) {
                tilt += 5;
                again = 1;
            }
            if (c == 's' && tilt > 10) {
                tilt -= 5;
                again = 1;
            }
        }
        if (again && bloch_start(&chain, tilt) != 0) {
            return 1;
        }
        for (int n = 0; !paused && n < 20; n++) {
            (void)bloch_step(&chain, 0.01);
        }
        (void)fputs("\033[H\033[J", stdout);
        bloch_frame(&chain, "\033[K\n");
        puts("w/s tilt more / less  r start again  p pause  q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

int main(int argc, char **argv)
{
    if (argc > 1 && strcmp(argv[1], "--headless") == 0) {
        return headless(argc > 2 ? argv[2] : ".");
    }
    if (argc > 1 && strcmp(argv[1], "--snapshot") == 0) {
        return snapshot();
    }
    if (argc > 1 && strcmp(argv[1], "--resonance") == 0) {
        return resonance(argc > 2 ? argv[2] : ".");
    }
    if (argc > 1 && strcmp(argv[1], "--slits") == 0) {
        return slits(argc > 2 ? argv[2] : ".");
    }
    if (argc > 1 && strcmp(argv[1], "--bloch") == 0) {
        return bloch_view();
    }
    if (argc > 1 && strcmp(argv[1], "--sweep") == 0) {
        return sweep_view();
    }
    if (argc > 1 && strcmp(argv[1], "--well") == 0) {
        return well_view();
    }
    if (argc > 1 && strcmp(argv[1], "--oscillator") == 0) {
        return oscillator_view();
    }
    if (argc > 1 && strcmp(argv[1], "--gif") == 0) {
        return gif_demo(argc > 2 ? argv[2] : "demo.gif");
    }
    return play();
}
