// Shared definitions for the poll pages.
// To change a situation's title or picture, edit it here (images live in /images).
window.POLL = {
  items: [
    { key: "dishes", title: "Wash the dishes of a 20-person four-course meal", short: "Washing dishes", image: "/images/dishes.svg" },
    { key: "shock", title: "A brief but painful electric shock as part of an experiment", short: "Electric shock", image: "/images/shock.svg" },
    { key: "paint", title: "Spend the weekend painting someone's 3-bedroom apartment", short: "Painting apartment", image: "/images/paint.svg" },
  ],
  sides: {
    A: { name: "Side A", blurb: "Name your price", prob: null },
    B: { name: "Side B", blurb: "A 90% chance", prob: 90 },
    C: { name: "Side C", blurb: "A 10% chance", prob: 10 },
  },
  money(v) {
    if (!Number.isFinite(v)) return "–";
    const d = v % 1 ? 2 : 0;
    return "$" + v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  },
};
