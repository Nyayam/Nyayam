/** Routes that belong to the Nyayam prototype; everything else is the research lab (#/lab, #/clock, …). */
export const isProductPath = (p) => p === '/' || p === '/ask' || p === '/understand' || p === '/constitution' || p.startsWith('/constitution/') || p.startsWith('/situations/') || p.startsWith('/rules/');
