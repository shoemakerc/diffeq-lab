# Diff Eq Lab

An interactive refresher on ordinary differential equations, for someone who has single-variable and
multivariable calculus and wants the subject back. A sibling of
[Matrix Lab](https://shoemakerc.github.io/matrix-lab/), in the same style.

Live at <https://shoemakerc.github.io/diffeq-lab/>. Every push to `main` deploys it.

## What's in it

**Learn** has twelve chapters. Each opens with a one-paragraph "short version", is built around figures you
can drag, and ends with three self-check questions whose answers are remembered.

1. What a differential equation is: families of solutions, initial conditions, checking a candidate
2. Slope fields: click to thread solutions through a field; where uniqueness fails
3. Euler's method: step size against error, improved Euler and Runge–Kutta, a stiff example
4. Separable equations: logistic growth, and a solution that blows up in finite time
5. First-order linear equations: integrating factors; cooling with a day-and-night forcing
6. Exact equations: solutions as level curves of a potential, with the gradient across them
7. Equilibria and stability: phase lines, a harvested fishery, and its bifurcation diagram
8. Second-order equations: an animated spring, and characteristic roots you drag around the complex plane
9. Forcing and resonance: a driven spring, beats, and the amplitude and phase response curves
10. Systems and the phase plane: a matrix with sliders, and the trace–determinant map
11. Nonlinear systems: predator and prey, and a pendulum with its phase portrait
12. The Laplace transform: the transform as an area, and an oscillator with a switch

**Sandbox** draws the slope field of any `y′ = f(x, y)` or the phase plane of any
`x′ = f(x, y), y′ = g(x, y)` you type, and starts a solution wherever you click.

## Layout

```
src/lib/ode.ts          Euler, improved Euler and RK4; solution curves and phase-plane orbits
src/lib/expr.ts         the sandbox's formula parser
src/lib/contour.ts      marching squares, for level curves and nullclines
src/lib/second.ts       closed-form solutions of y″ + by′ + cy = 0
src/lib/planar.ts       eigenvalues and classification of a 2×2 system
src/lib/progress.ts     which questions have been answered (localStorage)
src/lib/lib.test.ts     tests for all of the above
src/components/Plot.tsx axes, curves, slope and vector fields, draggable handles
src/components/         typeset maths (KaTeX), the quiz and worked-steps widgets, spring and pendulum
src/lessons/            one file per chapter
src/sandbox/            the sandbox
```

## Running it

```
npm install
npm run dev      # http://localhost:5191
npm test
npm run build    # static files in dist/, with relative paths so it can be served from any folder
```
