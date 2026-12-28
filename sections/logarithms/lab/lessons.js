// Theory for the five topics. Maths is LaTeX: inside text between dollar signs, in `formula` and `when` without them.
// From the LogLab page of Sanzhar and Beibarys. lab.html#notes shows them.
const t = String.raw;
const base = t`a > 0,\; a \neq 1`;

export const LESSONS = [
  {
    topic: 'definition',
    title: 'What is a logarithm?',
    lead: t`A logarithm answers one question: what power do I need? If $2^5 = 32$, then the logarithm of $32$ to the base $2$ is $5$.`,
    goals: [t`Switch between $a^c = b$ and $\log_a b = c$`, 'Evaluate logarithms without a calculator', 'Say when a logarithm is defined'],
    theory: [
      {
        heading: 'Definition',
        body: [
          t`The **logarithm** of a positive number $b$ to the base $a$ is the exponent to which $a$ must be raised to get $b$.`,
          { id: 'definition', formula: t`\log_a b = c \iff a^c = b`, when: t`${base},\; b > 0` },
          t`Read $\log_2 8 = 3$ as “the logarithm of $8$ to the base $2$ is $3$”, because $2^3 = 8$.`,
        ],
      },
      {
        heading: 'Why the conditions matter',
        body: [{
          list: [
            t`$b > 0$: a power of a positive number is always positive, so $\log_2 (-4)$ and $\log_2 0$ do not exist.`,
            t`$a \neq 1$: the number $1$ raised to any power is $1$, so $\log_1 5$ has no meaning.`,
            t`$a > 0$: powers of a negative number are not defined for every exponent, for example $(-2)^{\frac{1}{2}}$.`,
          ],
        }],
      },
      {
        heading: 'Basic logarithmic identity',
        body: [
          'Put the definition into itself and you get an identity that removes the logarithm at once.',
          { id: 'identity', formula: t`a^{\log_a b} = b`, when: t`${base},\; b > 0` },
          t`For example, $3^{\log_3 7} = 7$.`,
        ],
      },
      {
        heading: 'Values to remember',
        body: [
          { id: 'log-one', formula: t`\log_a 1 = 0`, when: base },
          { id: 'log-base', formula: t`\log_a a = 1`, when: base },
          { id: 'log-power-of-base', formula: t`\log_a a^n = n`, when: base },
        ],
      },
      {
        heading: 'Decimal and natural logarithms',
        body: [
          t`A logarithm to the base $10$ is called **decimal** and written $\lg b$. A logarithm to the base $e \approx 2.718$ is called **natural** and written $\ln b$.`,
          t`So $\lg 100 = 2$ and $\ln e^3 = 3$.`,
        ],
      },
    ],
    example: {
      problem: t`Evaluate $\log_{\frac{1}{3}} 27$.`,
      steps: [
        t`Let $\log_{\frac{1}{3}} 27 = c$. By the definition, $\left(\frac{1}{3}\right)^c = 27$.`,
        t`Write both sides as powers of $3$: $3^{-c} = 3^3$.`,
        t`The bases are equal, so the exponents are equal: $-c = 3$ and $c = -3$.`,
        t`Answer: $\log_{\frac{1}{3}} 27 = -3$.`,
      ],
    },
  },
  {
    topic: 'properties',
    title: 'Properties of logarithms',
    lead: 'Logarithms turn multiplication into addition. Engineers used this for centuries: a slide rule multiplies two numbers by adding two lengths.',
    goals: ['Use the product, quotient and power rules', 'Change the base of a logarithm', 'Simplify expressions with logarithms'],
    theory: [
      {
        heading: 'Product, quotient and power',
        body: [
          { id: 'product', formula: t`\log_a (xy) = \log_a x + \log_a y`, when: t`${base},\; x > 0,\; y > 0` },
          { id: 'quotient', formula: t`\log_a \frac{x}{y} = \log_a x - \log_a y`, when: t`${base},\; x > 0,\; y > 0` },
          { id: 'power', formula: t`\log_a x^p = p \log_a x`, when: t`${base},\; x > 0` },
        ],
      },
      {
        heading: 'Even powers need care',
        body: [
          t`If the exponent is even, $x$ may be negative, so the absolute value appears.`,
          { id: 'even-power', formula: t`\log_a x^{2k} = 2k \log_a |x|`, when: t`${base},\; x \neq 0,\; k \in \mathbb{N}` },
        ],
      },
      {
        heading: 'Changing the base',
        body: [
          { id: 'change-base', formula: t`\log_a b = \frac{\log_c b}{\log_c a}`, when: t`${base},\; b > 0,\; c > 0,\; c \neq 1` },
          { id: 'reciprocal', formula: t`\log_a b = \frac{1}{\log_b a}`, when: t`${base},\; b > 0,\; b \neq 1` },
          { id: 'power-base', formula: t`\log_{a^k} x = \frac{1}{k} \log_a x`, when: t`${base},\; x > 0,\; k \neq 0` },
        ],
      },
      {
        heading: 'Common mistakes',
        body: [{
          list: [
            t`There is no rule for a sum: $\log_a (x + y)$ is not equal to $\log_a x + \log_a y$.`,
            t`$\frac{\log_a x}{\log_a y}$ is not $\log_a \frac{x}{y}$. It is $\log_y x$.`,
            t`$(\log_a x)^2$ is not $2 \log_a x$. The square is outside the logarithm. It is also written $\log_a^2 x$.`,
          ],
        }],
      },
    ],
    example: {
      problem: t`Given $\log_2 3 = m$, express $\log_2 72$ in terms of $m$.`,
      steps: [
        t`Factor the number: $72 = 8 \cdot 9 = 2^3 \cdot 3^2$.`,
        t`Use the product rule: $\log_2 72 = \log_2 2^3 + \log_2 3^2$.`,
        t`Use the power rule: $\log_2 72 = 3 + 2\log_2 3$.`,
        t`Answer: $\log_2 72 = 3 + 2m$.`,
      ],
    },
  },
  {
    topic: 'function',
    title: 'Logarithmic function and its graph',
    lead: t`Swap the inputs and outputs of $y = a^x$ and you get $y = \log_a x$. That is why the two graphs are mirror images.`,
    goals: [t`Sketch $y = \log_a x$ and list its properties`, 'Find the domain of a logarithmic function', 'Move the graph and compare logarithms'],
    theory: [
      {
        heading: 'Definition',
        body: [
          'A **logarithmic function** is a function of the form below. It is the inverse of the exponential function with the same base.',
          { id: 'function', formula: t`y = \log_a x`, when: base },
          t`The graphs of $y = \log_a x$ and $y = a^x$ are symmetric about the line $y = x$.`,
        ],
      },
      {
        heading: 'Properties',
        body: [{
          table: {
            head: ['Property', t`$a > 1$`, t`$0 < a < 1$`],
            rows: [
              ['Domain', t`$(0,\ +\infty)$`, t`$(0,\ +\infty)$`],
              ['Range', t`$(-\infty,\ +\infty)$`, t`$(-\infty,\ +\infty)$`],
              ['Zero', t`$x = 1$`, t`$x = 1$`],
              ['Behaviour', 'Increases', 'Decreases'],
              [t`$y > 0$`, t`$x > 1$`, t`$0 < x < 1$`],
              [t`$y < 0$`, t`$0 < x < 1$`, t`$x > 1$`],
              ['Asymptote', t`$x = 0$`, t`$x = 0$`],
            ],
          },
        }],
      },
      {
        heading: 'Moving the graph',
        body: [
          { id: 'shift', formula: t`y = \log_a (x - h) + k`, when: t`${base},\; x > h` },
          t`The graph moves $h$ units to the right and $k$ units up. If $h$ or $k$ is negative, it moves left or down. The asymptote becomes $x = h$.`,
        ],
      },
      {
        heading: 'Comparing logarithms',
        body: [
          t`If $a > 1$, the larger number has the larger logarithm: $\log_2 5 < \log_2 7$.`,
          t`If $0 < a < 1$, it is the other way round: $\log_{0.5} 5 > \log_{0.5} 7$.`,
        ],
      },
    ],
    example: {
      problem: t`Find the domain of $y = \log_3 (9 - x^2)$.`,
      steps: [
        t`The expression under the logarithm must be positive: $9 - x^2 > 0$.`,
        t`Then $x^2 < 9$, so $|x| < 3$.`,
        t`This means $-3 < x < 3$.`,
        t`Answer: the domain is $(-3,\ 3)$.`,
      ],
    },
  },
  {
    topic: 'equations',
    title: 'Logarithmic equations',
    lead: 'Solve the equation, then test every root. Logarithms exist only for positive numbers, so some roots turn out to be extraneous.',
    goals: ['Solve equations by the definition and by equal bases', t`Use the substitution $t = \log_a x$`, 'Find and reject extraneous roots'],
    theory: [
      {
        heading: 'A logarithm equal to a number',
        body: [
          { id: 'equation-number', formula: t`\log_a f(x) = b \iff f(x) = a^b`, when: base },
          t`Here $f(x) > 0$ holds automatically, because $a^b > 0$.`,
        ],
      },
      {
        heading: 'Two logarithms with the same base',
        body: [
          { id: 'equation-same-base', formula: t`\log_a f(x) = \log_a g(x) \iff \begin{cases} f(x) = g(x) \\ f(x) > 0 \end{cases}`, when: base },
          t`It is enough to check one of the conditions $f(x) > 0$ or $g(x) > 0$, because the two expressions are equal.`,
        ],
      },
      {
        heading: 'Substitution',
        body: [
          t`If the equation contains $\log_a^2 x$ and $\log_a x$, let $t = \log_a x$. Solve the quadratic equation for $t$, then go back to $x$.`,
          t`For example, $\log_2^2 x - 5\log_2 x + 6 = 0$ becomes $t^2 - 5t + 6 = 0$. Then $t = 2$ or $t = 3$, so $x = 4$ or $x = 8$.`,
        ],
      },
      {
        heading: 'Extraneous roots',
        body: [
          t`When you replace $\log_a x + \log_a y$ with $\log_a (xy)$, the domain can grow: $xy$ is positive also when both numbers are negative. Always write the domain of the **original** equation first.`,
        ],
      },
    ],
    example: {
      problem: t`Solve $\log_2 (x + 1) + \log_2 (x - 1) = 3$.`,
      steps: [
        t`Domain: $x + 1 > 0$ and $x - 1 > 0$, so $x > 1$.`,
        t`Combine the logarithms: $\log_2 (x^2 - 1) = 3$.`,
        t`By the definition, $x^2 - 1 = 8$, so $x = 3$ or $x = -3$.`,
        t`The number $-3$ is not in the domain, so it is an extraneous root.`,
        t`Answer: $x = 3$.`,
      ],
    },
  },
  {
    topic: 'inequalities',
    title: 'Logarithmic inequalities',
    lead: t`Look at the base first. If it is less than $1$, the inequality sign changes direction.`,
    goals: ['Choose the direction of the sign by the base', 'Keep the domain in every step', 'Write the answer as an interval'],
    theory: [
      {
        heading: t`Base greater than $1$`,
        body: [
          'The function increases, so the sign stays the same.',
          { id: 'inequality-growing', formula: t`\log_a f(x) > \log_a g(x) \iff \begin{cases} f(x) > g(x) \\ g(x) > 0 \end{cases}`, when: t`a > 1` },
        ],
      },
      {
        heading: t`Base between $0$ and $1$`,
        body: [
          'The function decreases, so the sign changes.',
          { id: 'inequality-falling', formula: t`\log_a f(x) > \log_a g(x) \iff \begin{cases} f(x) < g(x) \\ f(x) > 0 \end{cases}`, when: t`0 < a < 1` },
        ],
      },
      {
        heading: 'A number on one side',
        body: [
          'Write the number as a logarithm with the same base, then use the rules above.',
          { id: 'number-as-log', formula: t`b = \log_a a^b`, when: base },
          t`For example, $\log_2 x < 3$ means $\log_2 x < \log_2 8$, so $0 < x < 8$.`,
        ],
      },
      {
        heading: 'Common mistakes',
        body: [{
          list: [
            t`Forgetting the domain: the answer to $\log_2 x < 3$ is $(0,\ 8)$, not $(-\infty,\ 8)$.`,
            t`Keeping the sign when the base is less than $1$.`,
            t`Closing a bracket at the edge of the domain. The number under the logarithm is never $0$.`,
          ],
        }],
      },
    ],
    example: {
      problem: t`Solve $\log_{0.5} (x - 2) \ge -2$.`,
      steps: [
        t`Write the number as a logarithm: $-2 = \log_{0.5} 0.5^{-2} = \log_{0.5} 4$.`,
        t`The base $0.5$ is less than $1$, so the sign changes: $x - 2 \le 4$.`,
        t`Add the domain: $x - 2 > 0$. Together $0 < x - 2 \le 4$.`,
        t`Answer: $(2,\ 6]$.`,
      ],
    },
  },
];
