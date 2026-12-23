const shapes={
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 clients:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 3a4 4 0 0 1 0 8 M18 14q4 1 4 6',
 orders:'M5 5h14v16H5z M9 3h6v4H9z M9 12h6 M9 16h4',
 inventory:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4.5l9 5',
 payments:'M2 5h20v14H2z M2 10h20 M6 15h4',
 reports:'M4 20V10 M12 20V3 M20 20V7',
 gift:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C1 9 6-3 12 8C23 9 18-3 12 8',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2 M11 18h2',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 plus:'M5 12h14 M12 5v14',right:'M9 6l6 6-6 6',close:'M6 6l12 12 M6 18L18 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 menu:'M3 6h18 M3 12h18 M3 18h18',
 store:'M4 11v10h16V11 M2 10l3-7h14l3 7q-3 4-7 0-3 4-6 0-4 4-7 0 M10 21v-6h4v6',
 rupee:'M6 4h12 M6 9h12 M7 4h3a5 5 0 0 1 0 10H7l8 7',
 alert:'M12 3L2 21h20L12 3z M12 10v4m0 3v.2',check:'M4 12l5 5L20 6',arrow:'M3 12h18 M15 6l6 6-6 6',
 settings:'M3 7h4m4 0h10 M3 17h10m4 0h4 M7 5h4v4H7z M13 15h4v4h-4z'
};
export const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
