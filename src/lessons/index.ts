import type { ComponentType } from "react";
import type { Question } from "../components/ui";
import { Autonomous, autonomousQuiz } from "./Autonomous";
import { Euler, eulerQuiz } from "./Euler";
import { Exact, exactQuiz } from "./Exact";
import { Forcing, forcingQuiz } from "./Forcing";
import { Laplace, laplaceQuiz } from "./Laplace";
import { Linear, linearQuiz } from "./Linear";
import { Nonlinear, nonlinearQuiz } from "./Nonlinear";
import { SecondOrder, secondOrderQuiz } from "./SecondOrder";
import { Separable, separableQuiz } from "./Separable";
import { SlopeFields, slopeQuiz } from "./SlopeFields";
import { Systems, systemsQuiz } from "./Systems";
import { What, whatQuiz } from "./What";

export interface Lesson {
  slug: string;
  title: string;
  dek: string;
  Body: ComponentType;
  quiz: Question[];
}

export const LESSONS: Lesson[] = [
  { slug: "what", title: "What a differential equation is", dek: "An equation whose unknown is a whole function, described by the way it changes.", Body: What, quiz: whatQuiz },
  { slug: "slope-fields", title: "Slope fields", dek: "Draw the equation before you solve it. Often the picture is the answer.", Body: SlopeFields, quiz: slopeQuiz },
  { slug: "euler", title: "Euler's method", dek: "Follow the slope a short way, look again, repeat. The idea behind every numerical solver.", Body: Euler, quiz: eulerQuiz },
  { slug: "separable", title: "Separable equations", dek: "When the x's and y's can be pulled to opposite sides, solving is two integrals.", Body: Separable, quiz: separableQuiz },
  { slug: "linear", title: "First-order linear equations", dek: "One trick, the integrating factor, solves every equation of this shape.", Body: Linear, quiz: linearQuiz },
  { slug: "exact", title: "Exact equations", dek: "Where multivariable calculus pays off: solutions as the level curves of a surface.", Body: Exact, quiz: exactQuiz },
  { slug: "stability", title: "Equilibria and stability", dek: "When the equation doesn't mention time, a single line tells you the fate of every solution.", Body: Autonomous, quiz: autonomousQuiz },
  { slug: "second-order", title: "Second-order equations", dek: "Springs, circuits and anything that oscillates. Guess an exponential, and the calculus turns into a quadratic.", Body: SecondOrder, quiz: secondOrderQuiz },
  { slug: "resonance", title: "Forcing and resonance", dek: "Push an oscillator from outside. It answers at your frequency, and how loudly depends on how close that is to its own.", Body: Forcing, quiz: forcingQuiz },
  { slug: "systems", title: "Systems and the phase plane", dek: "Two quantities that change each other, and the eigenvectors that organise their motion.", Body: Systems, quiz: systemsQuiz },
  { slug: "nonlinear", title: "Nonlinear systems", dek: "No formulas this time. Find the equilibria, zoom in until each looks linear, and stitch the picture together.", Body: Nonlinear, quiz: nonlinearQuiz },
  { slug: "laplace", title: "The Laplace transform", dek: "Trade a differential equation in t for an algebra problem in s, solve that, and trade back.", Body: Laplace, quiz: laplaceQuiz },
];
