const names =
  "January February March April May June July August September October November December".split(
    " ",
  );
export const monthName = (m: string) =>
  names[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);
export const day = (d: string) =>
  Number(d.slice(8, 10)) + " " + names[+d.slice(5, 7) - 1].slice(0, 3);
export const when = (d: string) =>
  day(d) + " " + d.slice(0, 4) + " · " + d.slice(11, 16) + " IST";
